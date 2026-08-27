# Nexist Hire

An internal AI-powered hiring, assessment, and onboarding platform built for Nexist — modelled on the feature set of Gappeo (Jobs, Candidates CRM with AI smart search, an MCQ/Coding/Psychometric assessment library, AI voice & video screening interviews, an internal Messenger, Onboarding flows, an Insights dashboard, and Settings/API access), built from scratch with original code, branding, and content.

It runs completely standalone with no external accounts — every AI/telephony/video feature has a "simulated" fallback so you can click through the whole product immediately. Connecting real accounts (see below) upgrades each feature to live behaviour one at a time.

## Quick start

```bash
npm install
cp .env.example .env.local   # then fill in AUTH_SECRET at minimum (see below)
npm run db:push              # creates the SQLite schema
npm run db:seed              # loads sample company/jobs/candidates/tests
npm run dev
```

Open http://localhost:3000 and log in with:

- **Email:** `support@nexist.com.au`
- **Password:** `NexistHire#2026`

(A second seeded user: `priya@nexist.com.au` / `Recruiter#2026`.) Change both passwords once you're ready to use this for real — there's no self-serve password-reset flow yet, so update them directly via Settings → Users, or re-seed.

To generate `AUTH_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Deploying to Railway

This app stores everything in a local SQLite file (`better-sqlite3`), so it needs a
host with a **persistent disk and a long-running process** — not a serverless
platform like Vercel/Netlify, which would reset the database on every request.
Railway fits well and auto-deploys from this GitHub repo.

1. **Create the project** — [railway.app/new](https://railway.app/new) → "Deploy from GitHub repo" → pick this repo.
   `railway.json` tells Railway how to build (Nixpacks) and start it (`npm run deploy`, currently
   just `next start` — see the warning below on why the schema push isn't part of this anymore).
2. **Attach a volume** — in the service's Settings → Volumes, add a volume mounted at `/data`.
   Without this the SQLite file lives on ephemeral storage and gets wiped on every redeploy.
3. **Set environment variables** — Settings → Variables, copy every key from
   [.env.example](.env.example). At minimum:
   - `AUTH_SECRET` — generate with the command in Quick start above
   - `APP_URL` — the `https://*.up.railway.app` domain Railway assigns this service (Settings → Networking → Generate Domain, do this first so you have the URL)
   - `DATABASE_PATH` — `/data/app.db` (matching the volume mount path from step 2)
   - Any of the optional integration keys you want live rather than simulated
4. **Push the schema, once** — after the first deploy boots (with empty tables, since nothing
   creates them automatically — see below), create the tables via the
   [Railway CLI](https://docs.railway.app/guides/cli), `railway link`ed to this project:
   ```bash
   railway ssh -s <service-name> -- npm run db:push
   ```
   `railway run` does **not** work for this — it executes locally with Railway's env vars
   injected, not inside the container, so `DATABASE_PATH=/data/app.db` won't resolve to
   anything on your machine. It has to be `railway ssh`, which opens a shell (or runs a command)
   *inside* the running container where the volume is actually mounted.
5. **Seed the first admin user**, same way:
   ```bash
   railway ssh -s <service-name> -- npm run db:seed
   ```
   Don't run it again on the same volume — it isn't idempotent and will error on the second run
   (unique email constraint) rather than duplicate data.

After this, every `git push` to the connected branch redeploys automatically.

### ⚠️ Making schema changes later — do this manually, never automatically

`npm run deploy` used to be `drizzle-kit push --force && next start`, so the schema
self-updated on every boot. **This caused real data loss in production**: `drizzle-kit push`
decided that adding two `NOT NULL` columns *with explicit `.default()` values* to the
already-populated `jobs` table required a destructive table-recreate, printed
`THIS ACTION WILL CAUSE DATA LOSS AND CANNOT BE REVERTED`, and `--force` sailed straight past
that warning — wiping `jobs`/`job_candidates` (and everything cascading from them) in both the
local dev DB and, since it runs on every deploy, production too, on the very next push. Both
were recovered from the surviving data (`companies`/`users`/`candidates` were untouched), but
it shouldn't have been possible to lose anything on a routine deploy in the first place.

So: **`npm run deploy` no longer touches the schema.** When `src/db/schema.ts` changes, apply it
to production as its own deliberate, reviewed step — never bundled into the automatic deploy:

```bash
railway ssh -s <service-name> -- npm run db:push
```

Run it **without** `--force`. If it reports "data-loss statements" or asks for confirmation,
stop and actually read what it's proposing before doing anything — don't reflexively force past
it. If it's genuinely just adding a column, forcing it through *shouldn't* be destructive; the
incident above shows that assumption can be wrong even for a plain defaulted column, so verify
row counts before and after regardless. A proper `drizzle-kit generate` + `drizzle-kit migrate`
versioned-migrations workflow would remove this whole class of risk (reviewable SQL files
instead of live schema-diffing against production) and is a good next improvement here — it
wasn't adopted yet only because retrofitting migration history onto already-provisioned
databases needs care and a dedicated pass, not because push-based sync is actually fine.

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
- **Database:** SQLite via `better-sqlite3` + Drizzle ORM (`src/db/schema.ts`) — swap to Postgres later by changing the Drizzle driver, the schema itself is portable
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
- No Postgres migration yet if/when you outgrow SQLite (should be a small change — Drizzle's schema is already dialect-agnostic-ish, but `src/db/index.ts` currently hardcodes the `better-sqlite3` driver).
