"use server";

import { db } from "@/db";
import { jobCandidates, candidates } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { runAutomationsForStageChange } from "./automations";

export async function addCandidateToJobAction(jobId: string, candidateId: string) {
  const user = await requireUser();
  const candidate = await db.query.candidates.findFirst({
    where: and(eq(candidates.id, candidateId), eq(candidates.companyId, user.companyId)),
  });
  if (!candidate) throw new Error("Candidate not found");

  const existing = await db.query.jobCandidates.findFirst({
    where: and(eq(jobCandidates.jobId, jobId), eq(jobCandidates.candidateId, candidateId)),
  });
  if (!existing) {
    await db.insert(jobCandidates).values({ jobId, candidateId, stage: "applied" });
  }
  revalidatePath(`/jobs/${jobId}`);
}

export async function updateStageAction(jobCandidateId: string, jobId: string, stage: string) {
  await requireUser();
  await db
    .update(jobCandidates)
    .set({ stage, updatedAt: new Date() })
    .where(eq(jobCandidates.id, jobCandidateId));
  revalidatePath(`/jobs/${jobId}`);

  await runAutomationsForStageChange(jobCandidateId, jobId, stage);
}
