"use server";

import { db } from "@/db";
import {
  jobs,
  preScreeningQuestions,
  preScreeningInvites,
  preScreeningAnswers,
  jobCandidates,
  candidates,
  activityEvents,
} from "@/db/schema";
import { requireUser } from "@/lib/session";
import { eq, and, asc, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { nanoid } from "nanoid";
import { sendMail } from "@/lib/integrations/email";
import { fireAutomationTrigger } from "./automation-graph";

export type PreScreeningQuestionType = "yes_no" | "mcq" | "numeric" | "short_answer";

// ---------------------------------------------------------------------------
// Recruiter-facing: question builder + pass score (Job Settings > Pre-Screening)
// ---------------------------------------------------------------------------

export async function listPreScreeningQuestions(jobId: string) {
  return db.query.preScreeningQuestions.findMany({
    where: eq(preScreeningQuestions.jobId, jobId),
    orderBy: [asc(preScreeningQuestions.order)],
  });
}

export async function addPreScreeningQuestionAction(input: {
  jobId: string;
  prompt: string;
  type: PreScreeningQuestionType;
  options?: string[];
  correctAnswer?: string;
  points: number;
}) {
  const user = await requireUser();
  const job = await db.query.jobs.findFirst({
    where: and(eq(jobs.id, input.jobId), eq(jobs.companyId, user.companyId)),
  });
  if (!job) throw new Error("Job not found");

  const existing = await db.query.preScreeningQuestions.findMany({
    where: eq(preScreeningQuestions.jobId, input.jobId),
  });

  await db.insert(preScreeningQuestions).values({
    jobId: input.jobId,
    prompt: input.prompt,
    type: input.type,
    options: JSON.stringify(input.options ?? []),
    correctAnswer: input.correctAnswer ? JSON.stringify(input.correctAnswer) : null,
    points: input.points,
    order: existing.length,
  });

  revalidatePath(`/jobs/${input.jobId}/settings/pre-screening`);
}

export async function updatePreScreeningQuestionAction(input: {
  id: string;
  jobId: string;
  prompt: string;
  type: PreScreeningQuestionType;
  options?: string[];
  correctAnswer?: string;
  points: number;
}) {
  await requireUser();
  await db
    .update(preScreeningQuestions)
    .set({
      prompt: input.prompt,
      type: input.type,
      options: JSON.stringify(input.options ?? []),
      correctAnswer: input.correctAnswer ? JSON.stringify(input.correctAnswer) : null,
      points: input.points,
      updatedAt: new Date(),
    })
    .where(eq(preScreeningQuestions.id, input.id));
  revalidatePath(`/jobs/${input.jobId}/settings/pre-screening`);
}

export async function deletePreScreeningQuestionAction(id: string, jobId: string) {
  await requireUser();
  await db.delete(preScreeningQuestions).where(eq(preScreeningQuestions.id, id));
  revalidatePath(`/jobs/${jobId}/settings/pre-screening`);
}

export async function setPreScreeningPassScoreAction(jobId: string, passScore: number) {
  const user = await requireUser();
  const questions = await db.query.preScreeningQuestions.findMany({
    where: eq(preScreeningQuestions.jobId, jobId),
  });
  const maxAllowed = questions.reduce((sum, q) => sum + q.points, 0);
  const clamped = Math.max(0, Math.min(passScore, maxAllowed));

  await db
    .update(jobs)
    .set({ preScreeningPassScore: clamped, updatedAt: new Date() })
    .where(and(eq(jobs.id, jobId), eq(jobs.companyId, user.companyId)));

  revalidatePath(`/jobs/${jobId}/settings/pre-screening`);
  return clamped;
}

export async function togglePreScreeningEvaluationAction(jobId: string, enabled: boolean) {
  const user = await requireUser();
  await db
    .update(jobs)
    .set({ preScreeningEvaluationEnabled: enabled, updatedAt: new Date() })
    .where(and(eq(jobs.id, jobId), eq(jobs.companyId, user.companyId)));
  revalidatePath(`/jobs/${jobId}/settings/pre-screening`);
}

// ---------------------------------------------------------------------------
// Sending an invite + candidate-facing take flow (public, token based)
// ---------------------------------------------------------------------------

export async function sendPreScreeningInviteAction(jobCandidateId: string) {
  const user = await requireUser();
  const jc = await db.query.jobCandidates.findFirst({ where: eq(jobCandidates.id, jobCandidateId) });
  if (!jc) throw new Error("Candidate not found in this pipeline");

  const existing = await db.query.preScreeningInvites.findFirst({
    where: eq(preScreeningInvites.jobCandidateId, jobCandidateId),
  });
  if (existing) throw new Error("Pre-screening already sent to this candidate");

  const [job, candidate] = await Promise.all([
    db.query.jobs.findFirst({ where: eq(jobs.id, jc.jobId) }),
    db.query.candidates.findFirst({ where: eq(candidates.id, jc.candidateId) }),
  ]);
  if (!job || !candidate) throw new Error("Job or candidate not found");

  const token = nanoid(24);
  await db.insert(preScreeningInvites).values({ jobCandidateId, token });

  await sendMail({
    to: candidate.email,
    subject: `Quick pre-screening for: ${job.title}`,
    body: `Hi ${candidate.name}, before we move forward with your application for ${job.title}, please complete this short pre-screening: ${process.env.APP_URL}/pre-screen/${token}`,
  });

  await db.insert(activityEvents).values({
    companyId: user.companyId,
    type: "job",
    message: `Pre-screening sent to ${candidate.name} for "${job.title}"`,
    relatedId: jobCandidateId,
  });

  revalidatePath(`/jobs/${jc.jobId}`);
  return token;
}

export async function getPreScreeningInviteByToken(token: string) {
  const invite = await db.query.preScreeningInvites.findFirst({
    where: eq(preScreeningInvites.token, token),
  });
  if (!invite) return null;

  const jc = await db.query.jobCandidates.findFirst({ where: eq(jobCandidates.id, invite.jobCandidateId) });
  if (!jc) return null;

  const [job, candidate, questions] = await Promise.all([
    db.query.jobs.findFirst({ where: eq(jobs.id, jc.jobId) }),
    db.query.candidates.findFirst({ where: eq(candidates.id, jc.candidateId) }),
    db.query.preScreeningQuestions.findMany({
      where: eq(preScreeningQuestions.jobId, jc.jobId),
      orderBy: [asc(preScreeningQuestions.order)],
    }),
  ]);

  return { invite, job, candidate, questions };
}

export async function submitPreScreeningAction(token: string, answers: Record<string, unknown>) {
  const invite = await db.query.preScreeningInvites.findFirst({
    where: eq(preScreeningInvites.token, token),
  });
  if (!invite) throw new Error("Invalid invite");
  if (invite.status === "completed") throw new Error("Already completed");

  const jc = await db.query.jobCandidates.findFirst({ where: eq(jobCandidates.id, invite.jobCandidateId) });
  if (!jc) throw new Error("Candidate not found");
  const job = await db.query.jobs.findFirst({ where: eq(jobs.id, jc.jobId) });
  if (!job) throw new Error("Job not found");

  const questionIds = Object.keys(answers);
  const questionRows = questionIds.length
    ? await db.query.preScreeningQuestions.findMany({
        where: inArray(preScreeningQuestions.id, questionIds),
      })
    : [];
  const qMap = new Map(questionRows.map((q) => [q.id, q]));

  let totalScore = 0;
  const maxScore = questionRows.reduce((sum, q) => sum + q.points, 0);

  for (const [questionId, answer] of Object.entries(answers)) {
    const q = qMap.get(questionId);
    if (!q) continue;

    // Only yes_no and mcq are auto-scored against a recruiter-set correct answer;
    // numeric/short_answer are captured for manual review (matches Gappeo's UX
    // where those question types show "Score: 0" in the builder).
    let pointsAwarded = 0;
    if ((q.type === "yes_no" || q.type === "mcq") && q.correctAnswer) {
      const correct = JSON.parse(q.correctAnswer);
      if (JSON.stringify(answer) === JSON.stringify(correct)) pointsAwarded = q.points;
    }
    totalScore += pointsAwarded;

    await db.insert(preScreeningAnswers).values({
      inviteId: invite.id,
      questionId,
      answer: JSON.stringify(answer),
      pointsAwarded,
    });
  }

  const passed = job.preScreeningEvaluationEnabled ? totalScore >= job.preScreeningPassScore : null;

  await db
    .update(preScreeningInvites)
    .set({ status: "completed", totalScore, maxScore, passed, completedAt: new Date() })
    .where(eq(preScreeningInvites.id, invite.id));

  const candidate = await db.query.candidates.findFirst({ where: eq(candidates.id, jc.candidateId) });
  await db.insert(activityEvents).values({
    companyId: job.companyId,
    type: "job",
    message: `${candidate?.name ?? "Candidate"} completed pre-screening for "${job.title}" (${totalScore}/${maxScore})`,
    relatedId: jc.id,
  });

  const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
  void fireAutomationTrigger(jc.jobId, jc.id, "pre_screen_completed", percentage).catch(() => {});

  revalidatePath(`/jobs/${jc.jobId}`);
  return { totalScore, maxScore, passed };
}

export async function listPreScreeningInvitesForJob(jobId: string) {
  const rows = await db
    .select({
      id: preScreeningInvites.id,
      jobCandidateId: preScreeningInvites.jobCandidateId,
      status: preScreeningInvites.status,
      totalScore: preScreeningInvites.totalScore,
      maxScore: preScreeningInvites.maxScore,
      passed: preScreeningInvites.passed,
    })
    .from(preScreeningInvites)
    .innerJoin(jobCandidates, eq(preScreeningInvites.jobCandidateId, jobCandidates.id))
    .where(eq(jobCandidates.jobId, jobId));

  return new Map(rows.map((r) => [r.jobCandidateId, r]));
}
