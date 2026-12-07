# Nexist Hire

An internal AI-powered hiring, assessment, and onboarding platform built for Nexist — modelled on the feature set of Gappeo (Jobs, Candidates CRM with AI smart search, an MCQ/Coding/Psychometric assessment library, AI voice & video screening interviews, an internal Messenger, Onboarding flows, an Insights dashboard, and Settings/API access), built from scratch with original code, branding, and content.

It runs completely standalone with no external accounts — every AI/telephony/video feature has a "simulated" fallback so you can click through the whole product immediately. Connecting real accounts (see below) upgrades each feature to live behaviour one at a time.

## Quick start (local)

```bash
npm install
cp .env.example .env.local   # fill in AUTH_SECRET and DATABASE_URL (any Postgres 14+)
npm run db:migrate           # creates the schema from the versioned SQL in drizzle/
npm run db:seed              # loads sample company/jobs/candidates/tests
npm run dev
```

Open http://localhost:3000 and log in with the seeded admin (`support@nexist.com.au`, password in
`src/db/seed.ts`). Change seeded passwords before real use — there's no self-serve reset flow yet.

To generate `AUTH_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Hosting on Replit

The app runs on Replit with Replit's built-in Postgres database. Replit sets `DATABASE_URL`
automatically (one database for development, a separate one for the published app), so you never
set it by hand there. `.replit` holds the run/build/publish commands.

Secrets to add in Replit (Tools → Secrets): `AUTH_SECRET`, `APP_URL` (the published `*.replit.app`
URL or custom domain), and any optional integration keys from `.env.example`.

### Database changes — reviewed, never forced

Schema changes are **never** forced through. (On Railway, an automatic `drizzle-kit push --force`
on boot once wiped the `jobs`/`job_candidates` tables in production.)

1. Edit `src/db/schema.ts`.
2. `npm run db:generate` — writes a new SQL file into `drizzle/`. **Read it.** If it contains
   `DROP` or table rebuilds you didn't intend, stop. Commit it with the code change.
3. `npm run db:migrate` applies it to the **development** database.
4. **Production** is updated by Replit when you publish: the Publish pane shows the database
   changes, flags anything that could remove data, and lets you test against a copy of production
   before you approve. Never approve a flagged data-loss change without understanding it.

`db:push` has been removed on purpose.

### One-off: moving the data from Railway (SQLite) to Replit (Postgres)

`npm run db:copy-from-sqlite -- <path-to-app.db>` copies every row of the old Railway SQLite file
into an empty, freshly migrated Postgres database. It opens the SQLite file read-only, refuses to
run if any target table already has rows, does everything in one transaction, and only commits if
every table's row count matches. Add `--dry-run` to do the whole copy and roll it back.
Full cutover steps are in the pull request that introduced this.

## What's real vs simulated right now

| Area | Status |
|---|---|
| Jobs, Candidates, Pipeline, Messenger, Onboarding, Users, API Keys | **Fully working** — real database, real CRUD, no external dependency |
| Assessments (MCQ/Coding scoring, psychometric) | **Fully working** for MCQ/Likert scoring. Code questions run in a sandboxed `eval` for JavaScript only until Judge0 is connected |
| AI job description generation, resume scoring, smart candidate search, interview summarisation | **Simulated** (template/keyword-based) until `ANTHROPIC_API_KEY` is set |
| AI voice screening calls | **Simulated** (instantly "completes" with a generated transcript) until Twilio keys are set |
| AI video interviews | **Simulated** (placeholder room URL + generated transcript) until `DAILY_API_KEY` is set |
| Email invites/notifications | **Logged to the console only** until `RESEND_API_KEY` is set |
| Billing / plan limits | Not built — this is an internal tool, not something you're charging customers for. Settings → Usage shows soft usage counters you can adjust directly in the database |

Settings → Company Profile has a live "Connected Services" panel showing exactly this table, driven by which environment variables are actually set.

## External services you'd need to organise, and why

You don't need any of these to use the app today — add them incrementally as you decide each feature is worth the real cost/complexity.

### 1. Anthropic API (recommended first) — AI features
Powers: AI-generated job descriptions, resume/candidate scoring against a job, the natural-language candidate search, and scoring/summarising voice & video interview transcripts.
- Sign up at **console.anthropic.com**, create an API key, set `ANTHROPIC_API_KEY`.
- This is the single highest-leverage integration — most of the "AI" in the product routes through here (`src/lib/integrations/llm.ts`).
- Cost is pay-per-token; low volume for an internal tool.

### 2. Twilio — outbound AI voice screening calls
Powers: placing an actual phone call to a candidate and running a scripted AI interview over it.
- Sign up at **twilio.com**, buy/port a phone number, get your Account SID + Auth Token from the console.
- Set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`.
- **This is the one that needs real engineering follow-up beyond env vars**: `src/lib/integrations/voice.ts` documents the intended flow (Twilio hits a webhook that gathers speech and asks the next AI-generated question in a loop), but the actual `/api/voice/webhook` TwiML endpoint isn't wired up yet — right now setting these keys only enables *placing* the call via `scheduleCall()`. Building out the live conversational loop is a good next milestone once you're ready to invest in it.
- Costs per-minute for calls; billed by Twilio directly.

### 3. Daily.co — AI video interviews
Powers: creating a real video room with cloud recording for a candidate interview.
- Sign up at **dashboard.daily.co**, grab an API key from Developers.
- Set `DAILY_API_KEY`.
- Once a call is recorded, you'd still want a transcription step (Deepgram, or Whisper via the Anthropic/OpenAI ecosystem) before the AI summary step can run against real audio — currently that pipeline is stubbed with a mock transcript.

### 4. Judge0 — live code execution for coding tests
Powers: actually running candidate-submitted code (currently only a JS-only mock sandbox exists).
- Either self-host Judge0 (open source, see github.com/judge0/judge0) or use the hosted version on RapidAPI.
- Set `JUDGE0_API_URL` (+ `JUDGE0_API_KEY` if using the hosted version).
- Supports ~40 languages out of the box — `src/lib/integrations/codeexec.ts` already has the language-ID mapping for the common ones.

### 5. Resend — transactional email
Powers: candidate assessment invites and messenger notification emails.
- Sign up at **resend.com**, verify a sending domain (e.g. `mail.nexist.com.au`), get an API key.
- Set `RESEND_API_KEY` and `EMAIL_FROM`.
- Without this, invite links/messages are just logged to the server console — fine for local testing, not for real candidates.

### Suggested order to connect them
1. **Anthropic** — unlocks the most visible "AI" behaviour for the least setup effort.
2. **Resend** — needed as soon as you invite a real candidate to an assessment.
3. **Judge0** — only if you'll actually run technical coding assessments.
4. **Twilio** and **Daily.co** — the two most expensive/complex pieces (real phone/video infra); worth doing last, and only once you've decided the AI screening-call and video-interview features are worth building out fully (see the Twilio caveat above).

## Architecture

- **Framework:** Next.js 16 (App Router, Server Actions, Turbopack)
- **Database:** Postgres via `pg` + Drizzle ORM (`src/db/schema.ts`), versioned SQL migrations in `drizzle/`
- **Auth:** Auth.js (NextAuth v5), credentials provider, bcrypt password hashing, JWT sessions
- **Styling:** Tailwind CSS v4
- **Charts:** Recharts
- **Integration adapters:** `src/lib/integrations/*` — every external service is isolated behind a small adapter with a real implementation + a mock fallback, so the rest of the app never needs to know whether a given feature is "live" or "simulated"

### Project layout

```
src/
  app/
    login/                    Public login page
    take/[token]/             Public candidate-facing test-taking page (no auth)
    (app)/                    Authenticated app shell (sidebar + all modules)
      jobs/ candidates/ assessments/ messenger/ onboarding/ insights/ settings/ dashboard/
  actions/                    Server Actions (mutations), one file per module
  components/                 Shared UI (sidebar, buttons, badges, charts)
  db/
    schema.ts                 Full Drizzle schema (every table in the product)
    seed.ts                   Sample data — run with `npm run db:seed`
  lib/
    integrations/             External-service adapters (see table above)
    scoring.ts                Assessment scoring engine
    session.ts                Auth session helper
```

## Notes on content originality

The seeded assessment library (MCQ questions, coding-language catalogue, psychometric instruments) is **originally written for this project**, not copied from any third-party platform. Two things worth knowing if you extend it:

- **MBTI** is a trademarked instrument — the psychometric library intentionally uses an original "Work Style Preferences" test instead, plus a Big Five personality test (Big Five/OCEAN is an open, public-domain trait model).
- The seeded MCQ/coding catalogue is a small representative set (a handful of fully-authored tests plus a broader list of category placeholders) rather than a 1,000+ question bank — building out a large proprietary question bank is a content project in its own right, separate from the app itself.

## Known gaps / good next milestones

- Twilio webhook (`/api/voice/webhook`) for the live conversational voice-call loop isn't implemented yet (see above).
- No password-reset flow — reset via Settings → Users or by re-running the seed script.
- Coding-question auto-grading beyond JS mock mode requires Judge0.
