// Central place that reports which external integrations are configured.
// Every adapter in this folder checks the relevant env var and falls back to
// a clearly-labelled "mock mode" when it's missing, so the whole app is
// click-through-able before you've wired up any real accounts.

export const integrationStatus = {
  llm: Boolean(process.env.ANTHROPIC_API_KEY),
  voice: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN),
  video: Boolean(process.env.DAILY_API_KEY),
  codeExec: Boolean(process.env.JUDGE0_API_URL),
  email: Boolean(process.env.RESEND_API_KEY),
  speech: Boolean(process.env.DEEPGRAM_API_KEY),
} as const;

export type IntegrationKey = keyof typeof integrationStatus;

export const integrationLabels: Record<
  IntegrationKey,
  { name: string; envVars: string[]; docsHint: string }
> = {
  llm: {
    name: "AI / LLM (job descriptions, resume scoring, smart search, interview scoring)",
    envVars: ["ANTHROPIC_API_KEY"],
    docsHint: "console.anthropic.com -> API Keys",
  },
  voice: {
    name: "Outbound AI voice screening calls",
    envVars: ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_PHONE_NUMBER"],
    docsHint: "console.twilio.com -> Account -> API keys & tokens",
  },
  video: {
    name: "AI video interview rooms + recording",
    envVars: ["DAILY_API_KEY"],
    docsHint: "dashboard.daily.co -> Developers",
  },
  codeExec: {
    name: "Live code-execution sandbox for coding tests",
    envVars: ["JUDGE0_API_URL", "JUDGE0_API_KEY"],
    docsHint: "rapidapi.com/judge0-official/api/judge0-ce (or self-hosted Judge0)",
  },
  email: {
    name: "Transactional email (candidate invites, notifications)",
    envVars: ["RESEND_API_KEY"],
    docsHint: "resend.com -> API Keys",
  },
  speech: {
    name: "Speech-to-text for voice interview transcripts",
    envVars: ["DEEPGRAM_API_KEY"],
    docsHint: "console.deepgram.com -> API Keys",
  },
};
