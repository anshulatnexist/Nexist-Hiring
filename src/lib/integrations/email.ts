import { integrationStatus } from "./config";

export interface SendMailInput {
  to: string;
  subject: string;
  body: string;
}

/**
 * Real flow (once RESEND_API_KEY is set): sends via the Resend API.
 * Mock mode: just logs, so invite/notification flows still "work" in dev.
 */
export async function sendMail(input: SendMailInput): Promise<{ isMock: boolean }> {
  if (!integrationStatus.email) {
    console.log(`[mock email] to=${input.to} subject="${input.subject}"`);
    return { isMock: true };
  }

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "hiring@nexist.com.au",
      to: input.to,
      subject: input.subject,
      html: input.body,
    }),
  });
  return { isMock: false };
}
