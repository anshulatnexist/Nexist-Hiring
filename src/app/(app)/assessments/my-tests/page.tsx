import Link from "next/link";
import { db } from "@/db";
import { tests, questions } from "@/db/schema";
import { eq, and, count } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { LinkButton } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default async function MyTestsPage() {
  const user = await requireUser();
  const rows = await db.query.tests.findMany({
    where: and(eq(tests.companyId, user.companyId), eq(tests.isGlobal, false)),
  });
  const withCounts = await Promise.all(
    rows.map(async (t) => {
      const [{ value }] = await db.select({ value: count() }).from(questions).where(eq(questions.testId, t.id));
      return { ...t, questionCount: value };
    }),
  );

  return (
    <>
      <PageHeader
        title="My Tests"
        subtitle="Custom tests authored for Nexist"
        action={
          <LinkButton href="/assessments/my-tests/new">
            <Plus size={15} /> New Test
          </LinkButton>
        }
      />
      <div className="p-8">
        <div className="grid grid-cols-3 gap-4">
          {withCounts.map((t) => (
            <Link key={t.id} href={`/assessments/my-tests/${t.id}`} className="card block p-5 hover:border-brand-400">
              <p className="text-sm font-semibold">{t.name}</p>
              <p className="mt-1 text-xs text-muted">
                {t.type} · {t.category} · {t.level}
              </p>
              <p className="mt-3 text-xs text-muted">
                {t.questionCount} question{t.questionCount === 1 ? "" : "s"} · {t.durationMins} mins
              </p>
            </Link>
          ))}
        </div>
        {withCounts.length === 0 && (
          <p className="py-16 text-center text-sm text-muted">
            No custom tests yet — create one to author your own questions.
          </p>
        )}
      </div>
    </>
  );
}
