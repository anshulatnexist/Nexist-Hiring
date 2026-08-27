import { notFound } from "next/navigation";
import { db } from "@/db";
import { tests, questions } from "@/db/schema";
import { eq, and, asc } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { AddQuestionForm } from "./add-question-form";

export default async function TestDetailPage(props: PageProps<"/assessments/my-tests/[id]">) {
  const { id } = await props.params;
  const user = await requireUser();

  const test = await db.query.tests.findFirst({
    where: and(eq(tests.id, id), eq(tests.companyId, user.companyId)),
  });
  if (!test) notFound();

  const qs = await db.query.questions.findMany({
    where: eq(questions.testId, id),
    orderBy: [asc(questions.order)],
  });

  return (
    <>
      <PageHeader title={test.name} subtitle={`${test.type} · ${test.category} · ${test.level}`} />
      <div className="mx-auto max-w-2xl space-y-6 p-8">
        <div className="card p-6">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
            Questions ({qs.length})
          </h2>
          <div className="space-y-3">
            {qs.map((q, i) => (
              <div key={q.id} className="rounded-lg border border-border px-4 py-3">
                <p className="text-sm font-medium">
                  {i + 1}. {q.prompt}
                </p>
                <ul className="mt-1 space-y-0.5 text-xs text-muted">
                  {(JSON.parse(q.options || "[]") as string[]).map((o) => (
                    <li key={o}>• {o}</li>
                  ))}
                </ul>
              </div>
            ))}
            {qs.length === 0 && <p className="text-sm text-muted">No questions yet — add the first one below.</p>}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Add Question</h2>
          <AddQuestionForm testId={test.id} testType={test.type} />
        </div>
      </div>
    </>
  );
}
