"use server";

import { db } from "@/db";
import { jobCandidates, candidates, jobs } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { scoreCandidateAgainstJob } from "@/lib/integrations/llm";
import { fireAutomationTrigger } from "./automation-graph";

export async function addCandidateToJobAction(jobId: string, candidateId: string) {
  const user = await requireUser();
  const candidate = await db.query.candidates.findFirst({
    where: and(eq(candidates.id, candidateId), eq(candidates.companyId, user.companyId)),
  });
  if (!candidate) throw new Error("Candidate not found");

  const existing = await db.query.jobCandidates.findFirst({
    where: and(eq(jobCandidates.jobId, jobId), eq(jobCandidates.candidateId, candidateId)),
  });
  let jobCandidateId = existing?.id;
  if (!existing) {
    const [row] = await db
      .insert(jobCandidates)
      .values({ jobId, candidateId, stage: "applied" })
      .returning();
    jobCandidateId = row.id;
  }
  revalidatePath(`/jobs/${jobId}`);

  // Fire-and-forget: compute the AI fit score in the background so adding a
  // candidate doesn't block on an LLM call, then fire the "candidate created"
  // automation trigger with that score. Safe to ignore failures here — the
  // pipeline table falls back to lazy compute-on-view (ensureFitScore).
  if (jobCandidateId) {
    const id = jobCandidateId;
    void ensureFitScore(id)
      .then((result) => {
        if (result) return fireAutomationTrigger(jobId, id, "candidate_created", result.score);
      })
      .catch(() => {});
  }
}

/**
 * Computes and caches a candidate's AI fit score against the job they're
 * attached to, if not already cached. Safe to call repeatedly — a no-op once
 * a score exists. Used both eagerly (on add-to-pipeline) and lazily (when a
 * pre-existing row without a score is first rendered).
 */
export async function ensureFitScore(jobCandidateId: string) {
  const jc = await db.query.jobCandidates.findFirst({ where: eq(jobCandidates.id, jobCandidateId) });
  if (!jc) return null;
  if (jc.fitScore != null) return { score: jc.fitScore, summary: jc.fitSummary };

  const [candidate, job] = await Promise.all([
    db.query.candidates.findFirst({ where: eq(candidates.id, jc.candidateId) }),
    db.query.jobs.findFirst({ where: eq(jobs.id, jc.jobId) }),
  ]);
  if (!candidate || !job) return null;

  const skills: string[] = JSON.parse(candidate.skills || "[]");
  const candidateSummary = `${candidate.name}, ${candidate.designation ?? "Candidate"}. Skills: ${skills.join(", ") || "none listed"}.`;
  const { score, summary } = await scoreCandidateAgainstJob(candidateSummary, job.description ?? "");

  await db
    .update(jobCandidates)
    .set({ fitScore: score, fitSummary: summary })
    .where(eq(jobCandidates.id, jobCandidateId));

  return { score, summary };
}

export async function updateStageAction(jobCandidateId: string, jobId: string, stage: string) {
  await requireUser();
  await db
    .update(jobCandidates)
    .set({ stage, updatedAt: new Date() })
    .where(eq(jobCandidates.id, jobCandidateId));
  revalidatePath(`/jobs/${jobId}`);
}
