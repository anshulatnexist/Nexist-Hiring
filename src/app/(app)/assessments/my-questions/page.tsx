import Link from "next/link";
import { db } from "@/db";
import { tests, questions } from "@/db/schema";
import { eq, and, inArray } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";

export default async function MyQuestionsPage() {
  const user = await requireUser();
  const myTests = await db.query.tests.findMany({
    where: and(eq(tests.companyId, user.companyId), eq(tests.isGlobal, false)),
  });
  const testMap = new Map(myTests.map((t) => [t.id, t]));

  const qs = myTests.length
    ? await db.query.questions.findMany({
        where: inArray(
          questions.testId,
          myTests.map((t) => t.id),
        ),
      })
    : [];

  return (
    <>
      <PageHeader title="My Questions" subtitle="All questions authored across your custom tests" />
      <div className="p-8">
        <div className="card divide-y divide-border">
          {qs.map((q) => {
            const test = testMap.get(q.testId);
            return (
              <div key={q.id} className="flex items-start justify-between gap-4 px-5 py-3">
                <div>
                  <p className="text-sm font-medium">{q.prompt}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    From{" "}
                    <Link href={`/assessments/my-tests/${q.testId}`} className="hover:text-brand-600">
                      {test?.name}
                    </Link>
                  </p>
                </div>
                <Badge tone="brand">{q.points} pt{q.points === 1 ? "" : "s"}</Badge>
              </div>
            );
          })}
          {qs.length === 0 && (
            <p className="py-16 text-center text-sm text-muted">
              No custom questions yet — add some from My Tests.
            </p>
          )}
        </div>
      </div>
    </>
  );
}
