// Production bootstrap for a fresh database: creates the Nexist company, ONE
// admin login and the global test library. No demo jobs, candidates or users.
//
// Usage (Replit Shell, against the database DATABASE_URL points at):
//   ADMIN_EMAIL=you@nexist.com.au ADMIN_NAME="Your Name" npm run db:bootstrap
//
// - Refuses to run if any company already exists, so it can never touch a
//   database that's in use.
// - The admin password is generated randomly and printed ONCE. Store it in a
//   password manager straight away; it isn't saved anywhere else.
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { db } from "./index";
import * as s from "./schema";
import { seedTestLibrary } from "./test-library";

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const name = process.env.ADMIN_NAME?.trim() || "Nexist Admin";
  if (!email || !email.includes("@")) {
    throw new Error("Set ADMIN_EMAIL to the admin's email address.");
  }

  const existing = await db.select({ id: s.companies.id }).from(s.companies).limit(1);
  if (existing.length) {
    throw new Error("This database already has a company. Bootstrap only runs on an empty database.");
  }

  const [company] = await db
    .insert(s.companies)
    .values({ name: "Nexist", slug: "nexist", plan: "internal" })
    .returning();

  // 18 random bytes -> 24 URL-safe characters.
  const password = randomBytes(18).toString("base64url");
  await db.insert(s.users).values({
    companyId: company.id,
    name,
    email,
    passwordHash: await bcrypt.hash(password, 10),
    role: "admin",
    avatarColor: "#5b63d3",
  });

  await seedTestLibrary();

  await db.insert(s.usageCounters).values([
    { companyId: company.id, metric: "activeJobs", used: 0, limit: 20 },
    { companyId: company.id, metric: "assessments", used: 0, limit: 400 },
    { companyId: company.id, metric: "prescreening", used: 0, limit: 400 },
    { companyId: company.id, metric: "resumeScoring", used: 0, limit: 800 },
    { companyId: company.id, metric: "voiceCall", used: 0, limit: 40 },
    { companyId: company.id, metric: "videoCall", used: 0, limit: 5 },
  ]);

  console.log("\nBootstrap complete.\n");
  console.log(`  Admin login: ${email}`);
  console.log(`  Password:    ${password}`);
  console.log("\n  Save this password now. It is shown only once.\n");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
