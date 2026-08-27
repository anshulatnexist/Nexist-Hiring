import { db } from "@/db";
import { usageCounters, companies } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { formatDate } from "@/lib/utils";

const METRIC_LABELS: Record<string, string> = {
  activeJobs: "Active Jobs",
  assessments: "AI Assessments",
  prescreening: "AI Prescreening",
  resumeScoring: "AI Resume Scoring",
  voiceCall: "AI Voice Calls",
  videoCall: "AI Video Interviews",
};

export default async function UsagePage() {
  const user = await requireUser();
  const company = await db.query.companies.findFirst({ where: eq(companies.id, user.companyId) });
  const usage = await db.query.usageCounters.findMany({ where: eq(usageCounters.companyId, user.companyId) });

  return (
    <>
      <PageHeader title="Usage and Plan" subtitle={`Plan: ${company?.plan ?? "internal"} (internal Nexist workspace — no billing)`} />
      <div className="p-8">
        <div className="card p-6">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted">Feature Usage</h2>
          <div className="grid grid-cols-2 gap-4">
            {usage.map((u) => (
              <div key={u.id}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{METRIC_LABELS[u.metric] ?? u.metric}</span>
                  <span className="font-medium">
                    {u.used} / {u.limit}
                  </span>
                </div>
                <div className="progress-track h-2">
                  <div
                    className="progress-fill bg-brand-500"
                    style={{ width: `${u.limit > 0 ? Math.min(100, (u.used / u.limit) * 100) : 0}%` }}
                  />
                </div>
                {u.periodEnd && <p className="mt-1 text-xs text-muted">Resets {formatDate(u.periodEnd)}</p>}
              </div>
            ))}
          </div>
        </div>
        <p className="mt-4 text-xs text-muted">
          Since this is an internal tool for Nexist rather than a product you&apos;re selling, there&apos;s no
          billing wired up — these limits are just soft guardrails you can adjust directly in the database
          (usage_counters table) as your usage grows.
        </p>
      </div>
    </>
  );
}
