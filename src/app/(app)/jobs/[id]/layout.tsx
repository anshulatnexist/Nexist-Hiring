import { notFound } from "next/navigation";
import { db } from "@/db";
import { jobs } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { JobTabs } from "./job-tabs";

export default async function JobLayout({ children, params }: LayoutProps<"/jobs/[id]">) {
  const { id } = await params;
  const user = await requireUser();

  const job = await db.query.jobs.findFirst({
    where: and(eq(jobs.id, id), eq(jobs.companyId, user.companyId)),
  });
  if (!job) notFound();

  return (
    <>
      <PageHeader
        title={job.title}
        subtitle={`${job.department ?? "General"} · ${job.location ?? "Remote"} · ${job.jobType}`}
        action={
          <div className="flex gap-2">
            <Badge tone={job.status === "active" ? "green" : job.status === "draft" ? "amber" : "gray"}>
              {job.status}
            </Badge>
            <LinkButton href={`/assessments?jobId=${job.id}`} variant="secondary">
              Create Assessment
            </LinkButton>
          </div>
        }
      />
      <JobTabs jobId={job.id} />
      {children}
    </>
  );
}
