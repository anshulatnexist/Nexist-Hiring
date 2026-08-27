import { integrationStatus } from "./config";

/**
 * Outbound AI voice screening.
 *
 * Real flow (once TWILIO_* env vars are set):
 *   1. `scheduleCall()` uses the Twilio REST API to place an outbound call to
 *      the candidate's phone number, pointing Twilio at
 *      `/api/voice/webhook` for TwiML instructions.
 *   2. Twilio hits that webhook on connect; it uses <Gather input="speech">
 *      to capture the candidate's spoken answer, sends the transcript so far
 *      to `generateNextInterviewTurn()` (see llm.ts) to get the next
 *      question, and speaks it back with <Say> (or a TTS provider hooked up
 *      via <Play>).
 *   3. On call completion Twilio posts a status callback; the full turn
 *      history is summarised/scored via `summarizeInterviewTranscript()`.
 *
 * Mock mode (no Twilio keys): `scheduleCall()` simulates a completed call
 * immediately with a generated transcript, so the rest of the product
 * (results, dashboards) is fully demoable without a phone bill.
 */

export interface ScheduleCallInput {
  candidateName: string;
  candidatePhone: string;
  jobTitle: string;
}

export interface ScheduleCallResult {
  providerCallId: string;
  status: "scheduled" | "in_progress" | "completed";
  isMock: boolean;
}

export async function scheduleCall(
  input: ScheduleCallInput,
): Promise<ScheduleCallResult> {
  if (!integrationStatus.voice) {
    return {
      providerCallId: `mock_call_${Date.now()}`,
      status: "scheduled",
      isMock: true,
    };
  }

  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  if (accountSid?.startsWith("SK")) {
    throw new Error(
      "TWILIO_ACCOUNT_SID is set to an API Key SID (starts with SK), not the Account SID. " +
        "Get the real Account SID (starts with AC) from the Twilio Console overview page and " +
        "put it in TWILIO_ACCOUNT_SID; if you want to keep authenticating with this API key, " +
        "move its SID/Secret to separate env vars and pass the Account SID as a third " +
        "`{ accountSid }` option to the twilio() client instead.",
    );
  }

  const twilio = (await import("twilio")).default(
    accountSid,
    process.env.TWILIO_AUTH_TOKEN,
  );

  const call = await twilio.calls.create({
    to: input.candidatePhone,
    from: process.env.TWILIO_PHONE_NUMBER!,
    url: `${process.env.APP_URL}/api/voice/webhook`,
    statusCallback: `${process.env.APP_URL}/api/voice/status`,
    statusCallbackEvent: ["completed"],
  });

  return { providerCallId: call.sid, status: "scheduled", isMock: false };
}

/** Builds a mock but realistic transcript for demo/dev purposes. */
export function buildMockVoiceTranscript(jobTitle: string, candidateName: string) {
  return [
    { role: "interviewer", text: `Hi ${candidateName}, thanks for making the time today. This will be a short screening call for the ${jobTitle} role.` },
    { role: "candidate", text: "Of course, happy to be here." },
    { role: "interviewer", text: "Can you walk me through your most relevant experience for this role?" },
    { role: "candidate", text: "Sure — I've spent the last few years working on closely related problems, shipping production work and collaborating with cross-functional teams." },
    { role: "interviewer", text: "Great, thanks. What interests you about this position specifically?" },
    { role: "candidate", text: "The scope of the role and the team's mission line up well with what I want to work on next." },
    { role: "interviewer", text: "Thanks, that's everything from my side. We'll follow up with next steps soon." },
  ];
}
