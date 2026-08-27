import Anthropic from "@anthropic-ai/sdk";
import { integrationStatus } from "./config";

let client: Anthropic | null = null;
function getClient() {
  if (!integrationStatus.llm) return null;
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return client;
}

const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-5";

async function complete(prompt: string, system?: string): Promise<string> {
  const anthropic = getClient();
  if (!anthropic) {
    throw new Error("LLM_NOT_CONFIGURED");
  }
  const res = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 1500,
    system,
    messages: [{ role: "user", content: prompt }],
  });
  const block = res.content[0];
  return block?.type === "text" ? block.text : "";
}

// ---------------------------------------------------------------------------
// Job description generation
// ---------------------------------------------------------------------------

export async function generateJobDescription(prompt: string): Promise<{
  title: string;
  description: string;
  mocked: boolean;
}> {
  if (!integrationStatus.llm) {
    return {
      title: prompt.length > 60 ? prompt.slice(0, 57) + "..." : prompt || "New Role",
      description:
        `## About the role\n\nWe are hiring based on this brief: "${prompt}".\n\n` +
        `## Responsibilities\n- Own key deliverables for this function\n- Collaborate cross-functionally\n- Report on progress against goals\n\n` +
        `## Requirements\n- Relevant experience for the role described above\n- Strong communication skills\n\n` +
        `_This is a placeholder description generated in mock mode because ANTHROPIC_API_KEY is not set. ` +
        `Add it in Settings > API Keys (or your .env file) to generate real AI-written job descriptions._`,
      mocked: true,
    };
  }
  const text = await complete(
    `Write a complete, well-structured job description for this hiring brief: "${prompt}". ` +
      `Return it as: first line = just the job title, then a blank line, then the full description in markdown ` +
      `with About/Responsibilities/Requirements sections.`,
    "You are an expert technical recruiter writing clear, inclusive job descriptions.",
  );
  const [firstLine, ...rest] = text.split("\n");
  return {
    title: firstLine.replace(/^#+\s*/, "").trim() || prompt,
    description: rest.join("\n").trim() || text,
    mocked: false,
  };
}

// ---------------------------------------------------------------------------
// Resume / candidate scoring
// ---------------------------------------------------------------------------

export async function scoreCandidateAgainstJob(
  candidateSummary: string,
  jobDescription: string,
): Promise<{ score: number; summary: string; mocked: boolean }> {
  if (!integrationStatus.llm) {
    // Deterministic pseudo-score so the UI has something stable to show in mock mode.
    const seed = [...candidateSummary].reduce((a, c) => a + c.charCodeAt(0), 0);
    const score = 55 + (seed % 40);
    return {
      score,
      summary:
        "Mock score (no ANTHROPIC_API_KEY configured). Add a key in Settings > API Keys to get real AI-generated fit summaries.",
      mocked: true,
    };
  }
  const text = await complete(
    `Job description:\n${jobDescription}\n\nCandidate:\n${candidateSummary}\n\n` +
      `Score this candidate's fit for the role from 0-100 and give a 2-sentence justification. ` +
      `Respond as JSON: {"score": number, "summary": string}`,
    "You are an expert technical recruiter. Respond with ONLY valid JSON, no markdown fences.",
  );
  try {
    const parsed = JSON.parse(text);
    return { score: parsed.score, summary: parsed.summary, mocked: false };
  } catch {
    return { score: 70, summary: text.slice(0, 300), mocked: false };
  }
}

// ---------------------------------------------------------------------------
// Natural-language candidate search -> structured filter
// ---------------------------------------------------------------------------

export async function parseSmartSearchQuery(query: string): Promise<{
  skills: string[];
  minCount: number | null;
  mocked: boolean;
}> {
  if (!integrationStatus.llm) {
    // Very small heuristic fallback: pull out capitalized/known-looking tokens.
    const numberMatch = query.match(/\b(\d+)\b/);
    const skillWords = query
      .replace(/\b(i need|candidates?|with|skill|skills|and|the|a|an)\b/gi, "")
      .split(/[,\s]+/)
      .map((w) => w.trim())
      .filter((w) => w.length > 1);
    return {
      skills: skillWords.slice(0, 5),
      minCount: numberMatch ? Number(numberMatch[1]) : null,
      mocked: true,
    };
  }
  const text = await complete(
    `Parse this recruiter search into JSON: "${query}". ` +
      `Respond as ONLY JSON: {"skills": string[], "minCount": number|null}`,
    "You extract structured search filters from natural language recruiting queries. Respond with ONLY valid JSON.",
  );
  try {
    const parsed = JSON.parse(text);
    return { skills: parsed.skills ?? [], minCount: parsed.minCount ?? null, mocked: false };
  } catch {
    return { skills: [query], minCount: null, mocked: false };
  }
}

// ---------------------------------------------------------------------------
// Interview transcript summarisation / scoring (shared by voice + video)
// ---------------------------------------------------------------------------

export async function summarizeInterviewTranscript(
  transcript: { role: string; text: string }[],
): Promise<{ score: number; summary: string; mocked: boolean }> {
  if (!integrationStatus.llm) {
    return {
      score: 72,
      summary:
        "Mock interview summary (no ANTHROPIC_API_KEY configured). Real transcripts will be scored and summarised by Claude once a key is added.",
      mocked: true,
    };
  }
  const transcriptText = transcript.map((t) => `${t.role}: ${t.text}`).join("\n");
  const text = await complete(
    `Here is an interview transcript:\n\n${transcriptText}\n\n` +
      `Score the candidate's performance 0-100 and summarise strengths/concerns in 3 sentences. ` +
      `Respond as ONLY JSON: {"score": number, "summary": string}`,
    "You are an expert interviewer evaluating a candidate transcript objectively and fairly.",
  );
  try {
    const parsed = JSON.parse(text);
    return { score: parsed.score, summary: parsed.summary, mocked: false };
  } catch {
    return { score: 70, summary: text.slice(0, 400), mocked: false };
  }
}

/** Generates the next spoken question for a live AI voice/video interview turn. */
export async function generateNextInterviewTurn(
  jobTitle: string,
  history: { role: "interviewer" | "candidate"; text: string }[],
): Promise<{ text: string; mocked: boolean }> {
  if (!integrationStatus.llm) {
    const fallbackQuestions = [
      "Can you walk me through your most relevant experience for this role?",
      "Tell me about a challenging problem you solved recently and how you approached it.",
      "What interests you about this position specifically?",
      "Do you have any questions for us before we wrap up?",
    ];
    const idx = Math.min(
      history.filter((h) => h.role === "interviewer").length,
      fallbackQuestions.length - 1,
    );
    return { text: fallbackQuestions[idx], mocked: true };
  }
  const historyText = history.map((h) => `${h.role}: ${h.text}`).join("\n");
  const text = await complete(
    `You are conducting a phone/video screening interview for the role of "${jobTitle}".\n` +
      `Conversation so far:\n${historyText}\n\n` +
      `Ask ONE natural next interview question (or a brief closing remark if enough has been covered). ` +
      `Reply with just the spoken line, nothing else.`,
    "You are a warm, professional AI recruiter conducting a first-round screening call.",
  );
  return { text: text.trim(), mocked: false };
}
