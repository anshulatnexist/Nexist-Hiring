#!/usr/bin/env node
// Copy every row from the old SQLite database (Railway's /data/app.db) into
// the new Postgres database, in one transaction, then verify row counts.
//
// Usage:
//   DATABASE_URL=postgres://... npm run db:copy-from-sqlite -- ./app.db
//
// Safety rules this script enforces:
//   - The SQLite file is opened read-only; it is never modified.
//   - The Postgres schema must already exist (run `npm run db:migrate` first).
//   - Every target table must be EMPTY, otherwise it refuses to run. It never
//     deletes, truncates or overwrites anything.
//   - Everything happens in a single transaction: if any table fails, or any
//     row count doesn't match afterwards, nothing is committed.
//
// Requires Node 22.5+ (uses the built-in node:sqlite, no native modules).

import { DatabaseSync } from "node:sqlite";
import pg from "pg";
import fs from "node:fs";

const sqlitePath = process.argv[2];
const dryRun = process.argv.includes("--dry-run");

if (!sqlitePath || !fs.existsSync(sqlitePath)) {
  console.error("Usage: npm run db:copy-from-sqlite -- <path-to-app.db> [--dry-run]");
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const lite = new DatabaseSync(sqlitePath, { readOnly: true });
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

const q = (name) => `"${name.replace(/"/g, '""')}"`;

// --- Discover tables & columns on both sides --------------------------------
const liteTables = new Set(
  lite
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '__drizzle%'",
    )
    .all()
    .map((r) => r.name),
);

const { rows: pgCols } = await client.query(`
  SELECT table_name, column_name, data_type
  FROM information_schema.columns
  WHERE table_schema = 'public'
  ORDER BY table_name, ordinal_position`);

const pgTables = new Map(); // table -> [{name, type}]
for (const c of pgCols) {
  if (!pgTables.has(c.table_name)) pgTables.set(c.table_name, []);
  pgTables.get(c.table_name).push({ name: c.column_name, type: c.data_type });
}
if (pgTables.size === 0) {
  console.error("Postgres has no tables. Run `npm run db:migrate` first.");
  process.exit(1);
}

// --- Order tables so parents load before children (foreign keys) ------------
const { rows: fks } = await client.query(`
  SELECT tc.table_name AS child, ccu.table_name AS parent
  FROM information_schema.table_constraints tc
  JOIN information_schema.constraint_column_usage ccu
    ON tc.constraint_name = ccu.constraint_name AND tc.table_schema = ccu.table_schema
  WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'`);

const deps = new Map([...pgTables.keys()].map((t) => [t, new Set()]));
for (const { child, parent } of fks) if (child !== parent) deps.get(child)?.add(parent);
const order = [];
const seen = new Set();
const visit = (t, stack = new Set()) => {
  if (seen.has(t)) return;
  if (stack.has(t)) throw new Error(`Foreign-key cycle involving ${t}`);
  stack.add(t);
  for (const p of deps.get(t) ?? []) visit(p, stack);
  stack.delete(t);
  seen.add(t);
  order.push(t);
};
[...pgTables.keys()].sort().forEach((t) => visit(t));

// --- Refuse to touch a non-empty target --------------------------------------
const nonEmpty = [];
for (const t of order) {
  const { rows } = await client.query(`SELECT count(*)::int AS n FROM ${q(t)}`);
  if (rows[0].n > 0) nonEmpty.push(`${t} (${rows[0].n})`);
}
if (nonEmpty.length) {
  console.error(
    "Refusing to copy: these Postgres tables already contain rows:\n  " +
      nonEmpty.join("\n  ") +
      "\nThis script only loads into an empty, freshly migrated database.",
  );
  process.exit(1);
}

// --- Value conversion: SQLite storage -> Postgres types ----------------------
function convert(value, type) {
  if (value === null || value === undefined) return null;
  if (type.startsWith("timestamp")) {
    // Drizzle's sqlite `mode: "timestamp"` stores whole seconds.
    // Treat very large numbers as milliseconds, just in case.
    const n = Number(value);
    return new Date(n > 1e11 ? n : n * 1000);
  }
  if (type === "boolean") return Number(value) !== 0;
  if (typeof value === "bigint") return value.toString();
  return value;
}

// --- Copy --------------------------------------------------------------------
const report = [];
const BATCH = 200;
try {
  await client.query("BEGIN");
  for (const table of order) {
    if (!liteTables.has(table)) {
      report.push({ table, source: 0, copied: 0, note: "not in SQLite (new table)" });
      continue;
    }
    const liteColNames = new Set(
      lite.prepare(`PRAGMA table_info(${q(table)})`).all().map((c) => c.name),
    );
    const cols = pgTables.get(table).filter((c) => liteColNames.has(c.name));
    const skipped = [...liteColNames].filter((n) => !pgTables.get(table).some((c) => c.name === n));
    const rows = lite.prepare(`SELECT ${cols.map((c) => q(c.name)).join(", ")} FROM ${q(table)}`).all();

    for (let i = 0; i < rows.length; i += BATCH) {
      const chunk = rows.slice(i, i + BATCH);
      const params = [];
      const tuples = chunk.map((row) => {
        const ph = cols.map((c) => {
          params.push(convert(row[c.name], c.type));
          return `$${params.length}`;
        });
        return `(${ph.join(", ")})`;
      });
      await client.query(
        `INSERT INTO ${q(table)} (${cols.map((c) => q(c.name)).join(", ")}) VALUES ${tuples.join(", ")}`,
        params,
      );
    }

    const { rows: cnt } = await client.query(`SELECT count(*)::int AS n FROM ${q(table)}`);
    report.push({
      table,
      source: rows.length,
      copied: cnt[0].n,
      note: skipped.length ? `ignored old columns: ${skipped.join(", ")}` : "",
    });
  }

  const extraLite = [...liteTables].filter((t) => !pgTables.has(t));
  for (const t of extraLite) {
    const n = lite.prepare(`SELECT count(*) AS n FROM ${q(t)}`).get().n;
    report.push({ table: t, source: Number(n), copied: 0, note: "NOT in Postgres schema — not copied" });
  }

  console.table(report);

  const mismatched = report.filter((r) => pgTables.has(r.table) && r.source !== r.copied);
  const droppedData = report.filter((r) => !pgTables.has(r.table) && r.source > 0);
  if (mismatched.length || droppedData.length) {
    throw new Error(
      "Row counts don't match (or SQLite has data in tables Postgres doesn't): " +
        [...mismatched, ...droppedData].map((r) => r.table).join(", "),
    );
  }

  if (dryRun) {
    await client.query("ROLLBACK");
    console.log("\nDry run OK — every row copied and counted, then rolled back. Nothing was saved.");
  } else {
    await client.query("COMMIT");
    const total = report.reduce((s, r) => s + r.copied, 0);
    console.log(`\nDone. ${total} rows copied across ${report.length} tables and committed.`);
  }
} catch (err) {
  await client.query("ROLLBACK").catch(() => {});
  console.error("\nCopy FAILED — rolled back, Postgres is unchanged.\n", err.message);
  process.exitCode = 1;
} finally {
  await client.end();
  lite.close();
}
