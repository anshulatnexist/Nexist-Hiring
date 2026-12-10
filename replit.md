# Nexist Hire

Nexist Hire is a hiring workspace for managing jobs, candidates, assessments, interviews, automations, and onboarding.

## Project rules

- Keep this as the existing Next.js 16 app. Before changing Next.js-specific code, read the relevant documentation under `node_modules/next/dist/docs/` as described in `AGENTS.md`.
- Node.js 22 or newer (see `engines` in package.json). Use npm, not pnpm.
- For database changes, edit `src/db/schema.ts`, run `npm run db:generate`, review the generated SQL under `drizzle/`, then run `npm run db:migrate` against the development database. Never use `drizzle-kit push`; a forced push once wiped production data.
- Production setup uses `npm run db:bootstrap` to create one admin account without demo data. `npm run db:seed` is for development only and must never run against production.
- Follow the go-live steps in `docs/REPLIT_CUTOVER.md`.
