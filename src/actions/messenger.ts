"use server";

import { db } from "@/db";
import { conversations, messages, candidates } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { eq, and, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { sendMail } from "@/lib/integrations/email";

export async function getOrCreateCandidateConversation(candidateId: string) {
  const user = await requireUser();
  let convo = await db.query.conversations.findFirst({
    where: and(eq(conversations.companyId, user.companyId), eq(conversations.candidateId, candidateId)),
  });
  if (!convo) {
    const candidate = await db.query.candidates.findFirst({ where: eq(candidates.id, candidateId) });
    [convo] = await db
      .insert(conversations)
      .values({
        companyId: user.companyId,
        type: "candidate",
        candidateId,
        title: candidate?.name ?? "Candidate",
      })
      .returning();
  }
  return convo;
}

export async function listConversations(companyId: string, type: "candidate" | "team") {
  return db.query.conversations.findMany({
    where: and(eq(conversations.companyId, companyId), eq(conversations.type, type)),
    orderBy: [desc(conversations.lastMessageAt)],
  });
}

export async function listMessages(conversationId: string) {
  return db.query.messages.findMany({
    where: eq(messages.conversationId, conversationId),
    orderBy: [messages.createdAt],
  });
}

export async function sendMessageAction(conversationId: string, body: string) {
  const user = await requireUser();
  await db.insert(messages).values({ conversationId, senderType: "user", senderId: user.id, body });
  await db.update(conversations).set({ lastMessageAt: new Date() }).where(eq(conversations.id, conversationId));

  const convo = await db.query.conversations.findFirst({ where: eq(conversations.id, conversationId) });
  if (convo?.type === "candidate" && convo.candidateId) {
    const candidate = await db.query.candidates.findFirst({ where: eq(candidates.id, convo.candidateId) });
    if (candidate) {
      await sendMail({ to: candidate.email, subject: "New message from Nexist Hire", body });
    }
  }

  revalidatePath("/messenger");
}
