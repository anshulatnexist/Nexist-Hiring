import { db } from "@/db";
import { assessmentAnswers, assessmentInvites } from "@/db/schema";
import { eq } from "drizzle-orm";

export function scoreMcqAnswer(
  question: { type: string; correctAnswer: string | null; points: number },
  answer: unknown,
): { isCorrect: boolean | null; pointsAwarded: number } {
  if (question.type === "likert") {
    // Psychometric items have no right/wrong answer — full credit for answering.
    return { isCorrect: null, pointsAwarded: question.points };
  }
  if (!question.correctAnswer) return { isCorrect: null, pointsAwarded: 0 };

  const correct = JSON.parse(question.correctAnswer);
  const isCorrect =
    question.type === "multiple"
      ? Array.isArray(answer) &&
        Array.isArray(correct) &&
        answer.length === correct.length &&
        answer.every((a) => correct.includes(a))
      : answer === correct;

  return { isCorrect, pointsAwarded: isCorrect ? question.points : 0 };
}

/** Recomputes and persists the aggregate score for an assessment invite. */
export async function finalizeInviteScore(inviteId: string) {
  const answers = await db.query.assessmentAnswers.findMany({
    where: eq(assessmentAnswers.inviteId, inviteId),
  });
  const qIds = answers.map((a) => a.questionId);
  const allQuestions = qIds.length
    ? await db.query.questions.findMany()
    : [];
  const qMap = new Map(allQuestions.map((q) => [q.id, q]));

  const totalScore = answers.reduce((sum, a) => sum + a.pointsAwarded, 0);
  const maxScore = answers.reduce((sum, a) => {
    const q = qMap.get(a.questionId);
    return sum + (q?.points ?? 0);
  }, 0);
  const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;

  await db
    .update(assessmentInvites)
    .set({
      totalScore,
      maxScore,
      percentage,
      status: "completed",
      completedAt: new Date(),
    })
    .where(eq(assessmentInvites.id, inviteId));

  return { totalScore, maxScore, percentage };
}
