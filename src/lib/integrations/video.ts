import { integrationStatus } from "./config";

/**
 * AI video interview rooms.
 *
 * Real flow (once DAILY_API_KEY is set): `createRoom()` calls the Daily.co
 * REST API (POST https://api.daily.co/v1/rooms) to provision a room with
 * recording enabled, returns a join URL for the candidate, and (after the
 * call) a webhook/cron job pulls the recording, transcribes it (Deepgram or
 * Whisper) and runs `summarizeInterviewTranscript()` from llm.ts against it.
 *
 * Mock mode: returns a placeholder room URL and, once "completed", a
 * generated transcript — so scheduling/results UI works without a Daily.co
 * account.
 */

export interface CreateRoomResult {
  roomUrl: string;
  providerRoomId: string;
  isMock: boolean;
}

export async function createRoom(interviewId: string): Promise<CreateRoomResult> {
  if (!integrationStatus.video) {
    return {
      roomUrl: `https://mock-video.local/room/${interviewId}`,
      providerRoomId: `mock_room_${interviewId}`,
      isMock: true,
    };
  }

  const res = await fetch("https://api.daily.co/v1/rooms", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.DAILY_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      properties: { enable_recording: "cloud", exp: Math.floor(Date.now() / 1000) + 60 * 60 },
    }),
  });
  if (!res.ok) throw new Error(`Daily.co room creation failed: ${res.status}`);
  const data = await res.json();
  return { roomUrl: data.url, providerRoomId: data.id, isMock: false };
}

export function buildMockVideoTranscript(jobTitle: string, candidateName: string) {
  return [
    { role: "interviewer", text: `Welcome ${candidateName}. Let's talk through your background for the ${jobTitle} role.` },
    { role: "candidate", text: "Thanks for having me — excited to chat." },
    { role: "interviewer", text: "Tell me about a challenging project you led recently." },
    { role: "candidate", text: "I led a project that required coordinating several stakeholders under a tight deadline, and we delivered on time." },
    { role: "interviewer", text: "That's great context, thank you." },
  ];
}
