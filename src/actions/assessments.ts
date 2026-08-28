"use server";

import { db } from "@/db";
import {
  tests,
  questions,
  assessments,
  assessmentTests,
  assessmentInvites,
  assessmentAnswers,
  activityEvents,
  candidates,
  jobCandidates,
} from "@/db/schema";
import { requireUser } from "@/lib/session";
import { eq, and, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { nanoid } from "nanoid";
import { sendMail } from "@/lib/integrations/email";
import { runCode } from "@/lib/integrations/codeexec";
import { finalizeInviteScore, scoreMcqAnswer } from "@/lib/scoring";
import { fireAutomationTrigger } from "./automation-graph";

// ---------------------------------------------------------------------------
// Custom tests / questions ("My Tests" / "My Questions")
// ---------------------------------------------------------------------------

export async function createCustomTestAction(input: {
  name: string;
  type: "mcq" | "coding" | "psychometric";
  category: string;
  level: string;
  language?: string;
  durationMins: number;
}) {
  const user = await requireUser();
  const [test] = await db
    .insert(tests)
    .values({ companyId: user.companyId, isGlobal: false, ...input })
    .returning();
  revalidatePath("/assessments/my-tests");
  redirect(`/assessments/my-tests/${test.id}`);
}

export async function addQuestionAction(input: {
  testId: string;
  prompt: string;
  type: "single" | "multiple" | "code" | "likert";
  options: string[];
  correctAnswer?: string[] | string;
  points: number;
}) {
  await requireUser();
  await db.insert(questions).values({
    testId: input.testId,
    prompt: input.prompt,
    type: input.type,
    options: JSON.stringify(input.options),
    correctAnswer: input.correctAnswer ? JSON.stringify(input.correctAnswer) : null,
    points: input.points,
  });
  revalidatePath(`/assessments/my-tests/${input.testId}`);
}

// ---------------------------------------------------------------------------
// Assessments (My Assessments)
// ---------------------------------------------------------------------------

export async function createAssessmentAction(input: {
  name: string;
  testIds: string[];
  jobId?: string;
}) {
  const user = await requireUser();
  const selectedTests = await db.query.tests.findMany({
    where: inArray(tests.id, input.testIds),
  });
  const durationMins = selectedTests.reduce((sum, t) => sum + t.durationMins, 0);

  const [assessment] = await db
    .insert(assessments)
    .values({
      companyId: user.companyId,
      jobId: input.jobId || null,
      name: input.name,
      durationMins,
      createdById: user.id,
    })
    .returning();

  await db.insert(assessmentTests).values(
    input.testIds.map((testId) => ({ assessmentId: assessment.id, testId })),
  );

  await db.insert(activityEvents).values({
    companyId: user.companyId,
    type: "assessment",
    message: `Assessment "${assessment.name}" was created`,
    relatedId: assessment.id,
  });

  revalidatePath("/assessments");
  redirect(`/assessments/${assessment.id}`);
}

export async function inviteCandidatesToAssessmentAction(
  assessmentId: string,
  candidateIds: string[],
) {
  const user = await requireUser();
  const assessment = await db.query.assessments.findFirst({
    where: and(eq(assessments.id, assessmentId), eq(assessments.companyId, user.companyId)),
  });
  if (!assessment) throw new Error("Assessment not found");

  for (const candidateId of candidateIds) {
    const candidate = await db.query.candidates.findFirst({ where: eq(candidates.id, candidateId) });
    if (!candidate) continue;

    const existing = await db.query.assessmentInvites.findFirst({
      where: and(
        eq(assessmentInvites.assessmentId, assessmentId),
        eq(assessmentInvites.candidateId, candidateId),
      ),
    });
    if (existing) continue;

    const token = nanoid(24);
    await db.insert(assessmentInvites).values({ assessmentId, candidateId, token });

    await sendMail({
      to: candidate.email,
      subject: `You're invited to complete: ${assessment.name}`,
      body: `Hi ${candidate.name}, please complete your assessment here: ${process.env.APP_URL}/take/${token}`,
    });
  }

  await db.insert(activityEvents).values({
    companyId: user.companyId,
    type: "assessment",
    message: `${candidateIds.length} candidate(s) invited to "${assessment.name}"`,
    relatedId: assessmentId,
  });

  revalidatePath(`/assessments/${assessmentId}`);
}

// ---------------------------------------------------------------------------
// Candidate-facing test taking (public, token based — no auth)
// ---------------------------------------------------------------------------

export async function getInviteByToken(token: string) {
  const invite = await db.query.assessmentInvites.findFirst({
    where: eq(assessmentInvites.token, token),
  });
  if (!invite) return null;

  const assessment = await db.query.assessments.findFirst({
    where: eq(assessments.id, invite.assessmentId),
  });
  const candidate = await db.query.candidates.findFirst({
    where: eq(candidates.id, invite.candidateId),
  });
  const links = await db.query.assessmentTests.findMany({
    where: eq(assessmentTests.assessmentId, invite.assessmentId),
  });
  const testList = await db.query.tests.findMany({
    where: inArray(
      tests.id,
      links.map((l) => l.testId),
    ),
  });
  const allQuestions = await db.query.questions.findMany({
    where: inArray(
      questions.testId,
      testList.map((t) => t.id),
    ),
  });

  return { invite, assessment, candidate, tests: testList, questions: allQuestions };
}

export async function startAssessmentAction(token: string) {
  const invite = await db.query.assessmentInvites.findFirst({
    where: eq(assessmentInvites.token, token),
  });
  if (!invite) return;
  if (invite.status === "invited") {
    await db
      .update(assessmentInvites)
      .set({ status: "started", startedAt: new Date() })
      .where(eq(assessmentInvites.id, invite.id));
  }
}

export async function submitAssessmentAction(
  token: string,
  answers: Record<string, unknown>,
) {
  const invite = await db.query.assessmentInvites.findFirst({
    where: eq(assessmentInvites.token, token),
  });
  if (!invite) throw new Error("Invalid invite");

  const questionIds = Object.keys(answers);
  const questionRows = questionIds.length
    ? await db.query.questions.findMany({ where: inArray(questions.id, questionIds) })
    : [];
  const qMap = new Map(questionRows.map((q) => [q.id, q]));

  for (const [questionId, answer] of Object.entries(answers)) {
    const q = qMap.get(questionId);
    if (!q) continue;
    const { isCorrect, pointsAwarded } = scoreMcqAnswer(q, answer);
    await db.insert(assessmentAnswers).values({
      inviteId: invite.id,
      questionId,
      answer: JSON.stringify(answer),
      isCorrect,
      pointsAwarded,
    });
  }

  const result = await finalizeInviteScore(invite.id);

  const assessment = await db.query.assessments.findFirst({
    where: eq(assessments.id, invite.assessmentId),
  });
  if (assessment) {
    await db.insert(activityEvents).values({
      companyId: assessment.companyId,
      type: "assessment",
      message: `Assessment completed (${Math.round(result.percentage)}%)`,
      relatedId: invite.id,
    });

    if (assessment.jobId) {
      const jc = await db.query.jobCandidates.findFirst({
        where: and(eq(jobCandidates.candidateId, invite.candidateId), eq(jobCandidates.jobId, assessment.jobId)),
      });
      if (jc) {
        void fireAutomationTrigger(assessment.jobId, jc.id, "candidate_assessment_completed", result.percentage).catch(
          () => {},
        );
      }
    }
  }

  return result;
}

export async function runCodeAction(language: string, source: string, stdin?: string) {
  return runCode({ language, source, stdin });
}
