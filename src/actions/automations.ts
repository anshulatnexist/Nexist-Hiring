"use server";

import { db } from "@/db";
import {
  jobAutomations,
  automationRuns,
  jobCandidates,
  candidates,
  jobs,
  activityEvents,
} from "@/db/schema";
import { requireUser } from "@/lib/session";
import { eq, and, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { sendMail } from "@/lib/integrations/email";
import { inviteCandidatesToAssessmentAction } from "./assessments";
import { scheduleVoiceInterviewAction, scheduleVideoInterviewAction } from "./interviews";
import type { AutomationActionType } from "@/lib/automation-constants";

// ---------------------------------------------------------------------------
// CRUD
// ---------------------------------------------------------------------------

export async function listAutomationsForJob(jobId: string) {
  return db.query.jobAutomations.findMany({
    where: eq(jobAutomations.jobId, jobId),
    orderBy: [desc(jobAutomations.createdAt)],
  });
}

export async function createAutomationAction(input: {
  jobId: string;
  name: string;
  triggerStage: string;
  actionType: AutomationActionType;
  actionConfig: Record<string, unknown>;
}) {
  const user = await requireUser();
  const job = await db.query.jobs.findFirst({
    where: and(eq(jobs.id, input.jobId), eq(jobs.companyId, user.companyId)),
  });
  if (!job) throw new Error("Job not found");

  await db.insert(jobAutomations).values({
    jobId: input.jobId,
    name: input.name,
    triggerStage: input.triggerStage,
    actionType: input.actionType,
    actionConfig: JSON.stringify(input.actionConfig ?? {}),
  });

  revalidatePath(`/jobs/${input.jobId}/automation`);
}

export async function toggleAutomationAction(id: string, jobId: string, isActive: boolean) {
  await requireUser();
  await db
    .update(jobAutomations)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(jobAutomations.id, id));
  revalidatePath(`/jobs/${jobId}/automation`);
}

export async function deleteAutomationAction(id: string, jobId: string) {
  await requireUser();
  await db.delete(jobAutomations).where(eq(jobAutomations.id, id));
  revalidatePath(`/jobs/${jobId}/automation`);
}

export async function listAutomationRuns(jobId: string) {
  const automations = await db.query.jobAutomations.findMany({
    where: eq(jobAutomations.jobId, jobId),
  });
  if (automations.length === 0) return [];

  const rows = await db
    .select({
      id: automationRuns.id,
      status: automationRuns.status,
      detail: automationRuns.detail,
      createdAt: automationRuns.createdAt,
      automationId: automationRuns.automationId,
      automationName: jobAutomations.name,
      candidateName: candidates.name,
    })
    .from(automationRuns)
    .innerJoin(jobAutomations, eq(automationRuns.automationId, jobAutomations.id))
    .innerJoin(jobCandidates, eq(automationRuns.jobCandidateId, jobCandidates.id))
    .innerJoin(candidates, eq(jobCandidates.candidateId, candidates.id))
    .where(eq(jobAutomations.jobId, jobId))
    .orderBy(desc(automationRuns.createdAt))
    .limit(25);

  return rows;
}

// ---------------------------------------------------------------------------
// Execution — triggered by pipeline stage changes
// ---------------------------------------------------------------------------

async function executeAutomation(
  automation: typeof jobAutomations.$inferSelect,
  jobCandidateId: string,
  candidate: typeof candidates.$inferSelect,
  job: typeof jobs.$inferSelect,
): Promise<string> {
  let config: Record<string, unknown> = {};
  try {
    config = JSON.parse(automation.actionConfig || "{}");
  } catch {
    // ignore malformed config, fall through with defaults
  }

  switch (automation.actionType as AutomationActionType) {
    case "send_email": {
      const subject =
        (config.subject as string) || `Update on your application for ${job.title}`;
      const body = ((config.body as string) || "")
        .replaceAll("{{candidate_name}}", candidate.name)
        .replaceAll("{{job_title}}", job.title);
      await sendMail({ to: candidate.email, subject, body });
      return `Emailed ${candidate.name} — "${subject}"`;
    }
    case "send_assessment": {
      const assessmentId = config.assessmentId as string | undefined;
      if (!assessmentId) throw new Error("No assessment selected for this automation");
      await inviteCandidatesToAssessmentAction(assessmentId, [candidate.id]);
      return `Invited ${candidate.name} to the assessment`;
    }
    case "schedule_voice": {
      await scheduleVoiceInterviewAction(candidate.id, job.id);
      return `Scheduled a voice screening for ${candidate.name}`;
    }
    case "schedule_video": {
      await scheduleVideoInterviewAction(candidate.id, job.id);
      return `Scheduled a video interview for ${candidate.name}`;
    }
    case "move_stage": {
      const targetStage = config.targetStage as string | undefined;
      if (!targetStage) throw new Error("No target stage selected for this automation");
      // Updated directly (not via updateStageAction) so this doesn't re-trigger automations.
      await db
        .update(jobCandidates)
        .set({ stage: targetStage, updatedAt: new Date() })
        .where(eq(jobCandidates.id, jobCandidateId));
      return `Moved ${candidate.name} to ${targetStage}`;
    }
    default:
      throw new Error(`Unknown action type: ${automation.actionType}`);
  }
}

/**
 * Runs every active automation on this job whose trigger matches `stage`.
 * Called after a candidate's pipeline stage changes.
 */
export async function runAutomationsForStageChange(
  jobCandidateId: string,
  jobId: string,
  stage: string,
) {
  const user = await requireUser();

  const matches = await db.query.jobAutomations.findMany({
    where: and(
      eq(jobAutomations.jobId, jobId),
      eq(jobAutomations.triggerStage, stage),
      eq(jobAutomations.isActive, true),
    ),
  });
  if (matches.length === 0) return;

  const jc = await db.query.jobCandidates.findFirst({ where: eq(jobCandidates.id, jobCandidateId) });
  if (!jc) return;
  const candidate = await db.query.candidates.findFirst({ where: eq(candidates.id, jc.candidateId) });
  const job = await db.query.jobs.findFirst({ where: eq(jobs.id, jobId) });
  if (!candidate || !job) return;

  for (const automation of matches) {
    let status: "success" | "failed" = "success";
    let detail = "";
    try {
      detail = await executeAutomation(automation, jobCandidateId, candidate, job);
    } catch (err) {
      status = "failed";
      detail = err instanceof Error ? err.message : "Automation failed";
    }

    await db.insert(automationRuns).values({ automationId: automation.id, jobCandidateId, status, detail });
    await db
      .update(jobAutomations)
      .set({ runCount: automation.runCount + 1, lastRunAt: new Date() })
      .where(eq(jobAutomations.id, automation.id));
    await db.insert(activityEvents).values({
      companyId: user.companyId,
      type: "job",
      message: `Automation "${automation.name}" ${status === "success" ? "ran" : "failed"} for ${candidate.name}: ${detail}`,
      relatedId: jobId,
    });
  }

  revalidatePath(`/jobs/${jobId}/automation`);
  revalidatePath(`/jobs/${jobId}`);
}
