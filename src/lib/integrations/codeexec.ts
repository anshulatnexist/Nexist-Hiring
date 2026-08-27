import { integrationStatus } from "./config";

/**
 * Live code execution for coding tests.
 *
 * Real flow (once JUDGE0_API_URL is set, e.g. a self-hosted Judge0 instance
 * or the RapidAPI-hosted Judge0 CE): POST the source + stdin to
 * `${JUDGE0_API_URL}/submissions?wait=true` with the right `language_id`,
 * and read back stdout/stderr/status.
 *
 * Mock mode: a tiny in-process evaluator that only understands plain
 * console.log-based JavaScript snippets, purely so the "Run" button in the
 * coding test UI has something to show. Anything else returns a message
 * explaining that a real sandbox is needed for that language.
 */

export interface RunCodeInput {
  language: string;
  source: string;
  stdin?: string;
}

export interface RunCodeResult {
  stdout: string;
  stderr: string;
  isMock: boolean;
}

const LANGUAGE_IDS: Record<string, number> = {
  javascript: 63,
  typescript: 74,
  python: 71,
  python2: 70,
  java: 62,
  "c++": 54,
  c: 50,
  "c#": 51,
  go: 60,
  ruby: 72,
  php: 68,
  rust: 73,
  kotlin: 78,
  swift: 83,
};

export async function runCode(input: RunCodeInput): Promise<RunCodeResult> {
  if (!integrationStatus.codeExec) {
    if (input.language.toLowerCase() === "javascript") {
      try {
        const logs: string[] = [];
        const sandboxConsole = { log: (...args: unknown[]) => logs.push(args.map(String).join(" ")) };
        const fn = new Function("console", input.source);
        fn(sandboxConsole);
        return { stdout: logs.join("\n"), stderr: "", isMock: true };
      } catch (err) {
        return { stdout: "", stderr: String(err), isMock: true };
      }
    }
    return {
      stdout: "",
      stderr:
        `No code-execution sandbox configured for "${input.language}". ` +
        `Set JUDGE0_API_URL (+ JUDGE0_API_KEY) in Settings > API Keys to enable real execution across ~40 languages.`,
      isMock: true,
    };
  }

  const languageId = LANGUAGE_IDS[input.language.toLowerCase()];
  const res = await fetch(`${process.env.JUDGE0_API_URL}/submissions?wait=true`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.JUDGE0_API_KEY
        ? { "X-RapidAPI-Key": process.env.JUDGE0_API_KEY }
        : {}),
    },
    body: JSON.stringify({
      source_code: input.source,
      language_id: languageId,
      stdin: input.stdin ?? "",
    }),
  });
  const data = await res.json();
  return { stdout: data.stdout ?? "", stderr: data.stderr ?? data.compile_output ?? "", isMock: false };
}

export const supportedLanguages = Object.keys(LANGUAGE_IDS);
