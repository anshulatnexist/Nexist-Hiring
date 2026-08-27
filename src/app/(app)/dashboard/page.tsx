import { db } from "@/db";
import { jobs, candidates, activityEvents, usageCounters } from "@/db/schema";
import { eq, and, desc, count } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { ActivityChart } from "@/components/activity-chart";
import { Briefcase, Users, BadgeCheck, Phone, Video } from "lucide-react";
import { relativeTime } from "@/lib/utils";

export default async function DashboardPage() {
  const user = await requireUser();

  const [activeJobsCount] = await db
    .select({ value: count() })
    .from(jobs)
    .where(and(eq(jobs.companyId, user.companyId), eq(jobs.status, "active")));
  const [candidatesCount] = await db.select({ value: count() }).from(candidates).where(eq(candidates.companyId, user.companyId));

  const events = await db.query.activityEvents.findMany({
    where: eq(activityEvents.companyId, user.companyId),
    orderBy: [desc(activityEvents.createdAt)],
    limit: 8,
  });

  const usage = await db.query.usageCounters.findMany({ where: eq(usageCounters.companyId, user.companyId) });

  const allEvents = await db.query.activityEvents.findMany({ where: eq(activityEvents.companyId, user.companyId) });
  const days: { day: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const label = d.toLocaleDateString("en-AU", { day: "2-digit", month: "short" });
    const dayCount = allEvents.filter((e) => {
      const ed = new Date(e.createdAt);
      return ed.toDateString() === d.toDateString();
    }).length;
    days.push({ day: label, count: dayCount });
  }

  const typeIcon: Record<string, React.ReactNode> = {
    voice: <Phone size={14} />,
    video: <Video size={14} />,
    assessment: <BadgeCheck size={14} />,
    job: <Briefcase size={14} />,
    candidate: <Users size={14} />,
  };

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Welcome back, ${user.name.split(" ")[0]}`} />
      <div className="space-y-6 p-8">
        <div className="grid grid-cols-4 gap-4">
          <StatCard icon={<Briefcase size={18} />} label="Active Jobs" value={activeJobsCount.value} />
          <StatCard icon={<Users size={18} />} label="Candidates" value={candidatesCount.value} tint="teal" />
          <StatCard icon={<BadgeCheck size={18} />} label="Assessments Run" value={events.filter((e) => e.type === "assessment").length} tint="amber" />
          <StatCard icon={<Phone size={18} />} label="AI Interviews" value={events.filter((e) => e.type === "voice" || e.type === "video").length} tint="rose" />
        </div>

        <div className="grid grid-cols-3 gap-6">
          <div className="card col-span-2 p-6">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
              Activity (last 7 days)
            </h2>
            <ActivityChart data={days} />
          </div>

          <div className="card p-6">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Plan Usage</h2>
            <div className="space-y-3">
              {usage.map((u) => (
                <div key={u.id}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="capitalize text-muted">{u.metric.replace(/([A-Z])/g, " $1")}</span>
                    <span className="font-medium">
                      {u.used}/{u.limit}
                    </span>
                  </div>
                  <div className="progress-track h-1.5">
                    <div
                      className="progress-fill bg-brand-500"
                      style={{ width: `${u.limit > 0 ? Math.min(100, (u.used / u.limit) * 100) : 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Live Feed</h2>
          <div className="divide-y divide-border">
            {events.map((e) => (
              <div key={e.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                  {typeIcon[e.type] ?? <BadgeCheck size={14} />}
                </span>
                <span className="flex-1">{e.message}</span>
                <span className="text-xs text-muted">{relativeTime(e.createdAt)}</span>
              </div>
            ))}
            {events.length === 0 && <p className="py-8 text-center text-sm text-muted">No activity yet.</p>}
          </div>
        </div>
      </div>
    </>
  );
}
