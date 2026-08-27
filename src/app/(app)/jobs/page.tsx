import { Briefcase, TrendingUp, Users, UserCheck } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { requireUser } from "@/lib/session";
import { listJobsWithStats } from "@/actions/jobs";
import { formatDate, isWithinDays } from "@/lib/utils";
import Link from "next/link";

export default async function JobsPage(props: PageProps<"/jobs">) {
  const user = await requireUser();
  const searchParams = await props.searchParams;
  const tab = (searchParams.tab as string) ?? "active";

  const allJobs = await listJobsWithStats(user.companyId);
  const active = allJobs.filter((j) => j.status === "active");
  const draft = allJobs.filter((j) => j.status === "draft");
  const closed = allJobs.filter((j) => j.status === "closed");

  const shown = tab === "draft" ? draft : tab === "closed" ? closed : active;

  const newThisWeek = allJobs.filter((j) => isWithinDays(j.createdAt, 7)).length;
  const totalCandidates = allJobs.reduce((sum, j) => sum + j.candidateCount, 0);

  return (
    <>
      <PageHeader
        title="Jobs"
        action={
          <LinkButton href="/jobs/new">
            <Briefcase size={15} /> Create Job
          </LinkButton>
        }
      />
      <div className="p-8">
        <div className="mb-6 grid grid-cols-4 gap-4">
          <StatCard icon={<Briefcase size={18} />} label="Total Active Jobs" value={active.length} />
          <StatCard icon={<TrendingUp size={18} />} label="New This Week" value={newThisWeek} tint="teal" />
          <StatCard icon={<Users size={18} />} label="Total Candidates" value={totalCandidates} tint="amber" />
          <StatCard icon={<UserCheck size={18} />} label="Hired This Month" value={0} tint="rose" />
        </div>

        <div className="card">
          <div className="flex gap-6 border-b border-border px-5">
            {[
              { key: "active", label: "Active", count: active.length },
              { key: "draft", label: "Draft", count: draft.length },
              { key: "closed", label: "Closed", count: closed.length },
            ].map((t) => (
              <Link
                key={t.key}
                href={`/jobs?tab=${t.key}`}
                className={
                  "border-b-2 px-1 py-3 text-sm font-medium " +
                  (tab === t.key || (tab === "active" && t.key === "active")
                    ? "border-brand-500 text-brand-600"
                    : "border-transparent text-muted hover:text-foreground")
                }
              >
                {t.label} {t.count > 0 && <span className="ml-1 text-xs">{t.count}</span>}
              </Link>
            ))}
          </div>

          {shown.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-20 text-center">
              <Briefcase size={28} className="text-muted" />
              <p className="text-sm font-medium text-foreground">No {tab} jobs yet</p>
              <p className="text-sm text-muted">Create a job to start building your pipeline.</p>
              <LinkButton href="/jobs/new" className="mt-2">
                Create Job
              </LinkButton>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs font-medium uppercase tracking-wide text-muted">
                  <th className="px-5 py-3">Job Title</th>
                  <th className="px-5 py-3">Days Added</th>
                  <th className="px-5 py-3">Candidates</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((job) => (
                  <tr key={job.id} className="border-b border-border last:border-0 hover:bg-gray-50">
                    <td className="px-5 py-3">
                      <Link href={`/jobs/${job.id}`} className="font-medium text-foreground hover:text-brand-600">
                        {job.title}
                      </Link>
                      <p className="text-xs text-muted">{job.department ?? "General"}</p>
                    </td>
                    <td className="px-5 py-3 text-muted">{formatDate(job.createdAt)}</td>
                    <td className="px-5 py-3">
                      <Badge tone="brand">{job.candidateCount}</Badge>
                    </td>
                    <td className="px-5 py-3">
                      <Badge tone={job.status === "active" ? "green" : job.status === "draft" ? "amber" : "gray"}>
                        {job.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
