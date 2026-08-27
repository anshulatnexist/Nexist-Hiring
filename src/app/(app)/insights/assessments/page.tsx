import { db } from "@/db";
import { assessments, assessmentInvites } from "@/db/schema";
import { eq, and, count } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";

export default async function AssessmentInsightsPage() {
  const user = await requireUser();
  const rows = await db.query.assessments.findMany({ where: eq(assessments.companyId, user.companyId) });

  const stats = await Promise.all(
    rows.map(async (a) => {
      const [{ value: invited }] = await db
        .select({ value: count() })
        .from(assessmentInvites)
        .where(eq(assessmentInvites.assessmentId, a.id));
      const [{ value: completed }] = await db
        .select({ value: count() })
        .from(assessmentInvites)
        .where(and(eq(assessmentInvites.assessmentId, a.id), eq(assessmentInvites.status, "completed")));
      return { ...a, invited, completed, rate: invited > 0 ? Math.round((completed / invited) * 100) : 0 };
    }),
  );

  return (
    <>
      <PageHeader title="Assessment Insights" subtitle="Completion rates across your assessments" />
      <div className="space-y-3 p-8">
        {stats.map((s) => (
          <div key={s.id} className="card p-5">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-medium">{s.name}</p>
              <p className="text-xs text-muted">
                {s.completed}/{s.invited} completed
              </p>
            </div>
            <div className="progress-track h-2">
              <div className="progress-fill bg-brand-500" style={{ width: `${s.rate}%` }} />
            </div>
          </div>
        ))}
        {stats.length === 0 && <p className="py-16 text-center text-sm text-muted">No assessments yet.</p>}
      </div>
    </>
  );
}
