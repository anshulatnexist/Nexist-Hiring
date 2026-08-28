"use server";

import { db } from "@/db";
import { voiceInterviews, videoInterviews, candidates, jobs, jobCandidates, activityEvents } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { eq, and, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import {
  scheduleCall,
  buildMockVoiceTranscript,
} from "@/lib/integrations/voice";
import { createRoom, buildMockVideoTranscript } from "@/lib/integrations/video";
import { summarizeInterviewTranscript } from "@/lib/integrations/llm";
import { fireAutomationTrigger } from "./automation-graph";

/** Voice/video calls are candidate-scoped with an optional jobId — resolve the
 * pipeline row so a completed call can fire that job's automation graph. */
async function findJobCandidateId(candidateId: string, jobId: string | null | undefined) {
  if (!jobId) return null;
  const jc = await db.query.jobCandidates.findFirst({
    where: and(eq(jobCandidates.candidateId, candidateId), eq(jobCandidates.jobId, jobId)),
  });
  return jc?.id ?? null;
}

export async function scheduleVoiceInterviewAction(candidateId: string, jobId?: string) {
  const user = await requireUser();
  const candidate = await db.query.candidates.findFirst({ where: eq(candidates.id, candidateId) });
  if (!candidate) throw new Error("Candidate not found");
  const job = jobId ? await db.query.jobs.findFirst({ where: eq(jobs.id, jobId) }) : null;

  const call = await scheduleCall({
    candidateName: candidate.name,
    candidatePhone: candidate.phone ?? "",
    jobTitle: job?.title ?? "the role",
  });

  const [row] = await db
    .insert(voiceInterviews)
    .values({
      companyId: user.companyId,
      jobId: jobId || null,
      candidateId,
      status: call.isMock ? "completed" : "scheduled",
      phoneNumber: candidate.phone,
      scheduledAt: new Date(),
      providerCallId: call.providerCallId,
      isMock: call.isMock,
    })
    .returning();

  if (call.isMock) {
    const transcript = buildMockVoiceTranscript(job?.title ?? "the role", candidate.name);
    const { score, summary } = await summarizeInterviewTranscript(transcript);
    await db
      .update(voiceInterviews)
      .set({
        transcript: JSON.stringify(transcript),
        aiScore: score,
        aiSummary: summary,
        durationSec: 180,
      })
      .where(eq(voiceInterviews.id, row.id));

    const jcId = await findJobCandidateId(candidateId, jobId);
    if (jcId && jobId) {
      void fireAutomationTrigger(jobId, jcId, "voice_call_completed", score).catch(() => {});
    }
  }

  await db.insert(activityEvents).values({
    companyId: user.companyId,
    type: "voice",
    message: `Voice call ${call.isMock ? "completed" : "scheduled"} for ${candidate.name}${job ? ` for job ${job.title}` : ""}`,
    relatedId: row.id,
  });

  revalidatePath("/insights/voice");
  return row;
}

export async function scheduleVideoInterviewAction(candidateId: string, jobId?: string) {
  const user = await requireUser();
  const candidate = await db.query.candidates.findFirst({ where: eq(candidates.id, candidateId) });
  if (!candidate) throw new Error("Candidate not found");
  const job = jobId ? await db.query.jobs.findFirst({ where: eq(jobs.id, jobId) }) : null;

  const [row] = await db
    .insert(videoInterviews)
    .values({ companyId: user.companyId, jobId: jobId || null, candidateId, status: "scheduled", scheduledAt: new Date() })
    .returning();

  const room = await createRoom(row.id);

  const updates: Partial<typeof videoInterviews.$inferInsert> = {
    roomUrl: room.roomUrl,
    providerRoomId: room.providerRoomId,
    isMock: room.isMock,
  };

  if (room.isMock) {
    const transcript = buildMockVideoTranscript(job?.title ?? "the role", candidate.name);
    const { score, summary } = await summarizeInterviewTranscript(transcript);
    Object.assign(updates, {
      status: "completed",
      transcript: JSON.stringify(transcript),
      aiScore: score,
      aiSummary: summary,
    });
  }

  await db.update(videoInterviews).set(updates).where(eq(videoInterviews.id, row.id));

  if (room.isMock && updates.aiScore != null) {
    const jcId = await findJobCandidateId(candidateId, jobId);
    if (jcId && jobId) {
      void fireAutomationTrigger(jobId, jcId, "video_call_completed", updates.aiScore).catch(() => {});
    }
  }

  await db.insert(activityEvents).values({
    companyId: user.companyId,
    type: "video",
    message: `Video interview ${room.isMock ? "completed" : "scheduled"} for ${candidate.name}${job ? ` for job ${job.title}` : ""}`,
    relatedId: row.id,
  });

  revalidatePath("/insights/video");
  return row;
}

export async function listVoiceInterviews(companyId: string) {
  return db
    .select({
      id: voiceInterviews.id,
      status: voiceInterviews.status,
      scheduledAt: voiceInterviews.scheduledAt,
      aiScore: voiceInterviews.aiScore,
      aiSummary: voiceInterviews.aiSummary,
      isMock: voiceInterviews.isMock,
      candidateName: candidates.name,
      candidateId: candidates.id,
      jobTitle: jobs.title,
    })
    .from(voiceInterviews)
    .innerJoin(candidates, eq(voiceInterviews.candidateId, candidates.id))
    .leftJoin(jobs, eq(voiceInterviews.jobId, jobs.id))
    .where(eq(voiceInterviews.companyId, companyId))
    .orderBy(desc(voiceInterviews.createdAt));
}

export async function listVideoInterviews(companyId: string) {
  return db
    .select({
      id: videoInterviews.id,
      status: videoInterviews.status,
      scheduledAt: videoInterviews.scheduledAt,
      aiScore: videoInterviews.aiScore,
      aiSummary: videoInterviews.aiSummary,
      roomUrl: videoInterviews.roomUrl,
      isMock: videoInterviews.isMock,
      candidateName: candidates.name,
      candidateId: candidates.id,
      jobTitle: jobs.title,
    })
    .from(videoInterviews)
    .innerJoin(candidates, eq(videoInterviews.candidateId, candidates.id))
    .leftJoin(jobs, eq(videoInterviews.jobId, jobs.id))
    .where(eq(videoInterviews.companyId, companyId))
    .orderBy(desc(videoInterviews.createdAt));
}
