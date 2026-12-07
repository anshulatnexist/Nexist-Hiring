import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// Postgres connection. On Replit, DATABASE_URL is provided automatically by
// the app's built-in database (separate values for development and the
// published app). Locally, point it at any Postgres instance.
//
// The pool is created lazily-safe: pg doesn't open a connection until the
// first query, so importing this module during `next build` is harmless even
// when no database is reachable at build time.
const globalForDb = globalThis as unknown as { __nexistPool?: Pool };

const pool =
  globalForDb.__nexistPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.DATABASE_POOL_MAX ?? 10),
  });

// Reuse one pool across hot reloads in development.
if (process.env.NODE_ENV !== "production") globalForDb.__nexistPool = pool;

export const db = drizzle(pool, { schema });
export type DB = typeof db;
