import { notFound } from "next/navigation";
import { db } from "@/db";
import { jobs } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { LinkButton } from "@/components/ui/button";

export default async function JobDetailsPage(props: PageProps<"/jobs/[id]/details">) {
  const { id } = await props.params;
  const user = await requireUser();

  const job = await db.query.jobs.findFirst({
    where: and(eq(jobs.id, id), eq(jobs.companyId, user.companyId)),
  });
  if (!job) notFound();

  return (
    <div className="grid grid-cols-3 gap-6 p-8">
      <div className="col-span-2 space-y-6">
        <div className="card p-6">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
            Job Description
          </h2>
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
            {job.description}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="card p-5">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Details</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Created</dt>
              <dd>{formatDate(job.createdAt)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Type</dt>
              <dd>{job.jobType}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Department</dt>
              <dd>{job.department ?? "—"}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Location</dt>
              <dd>{job.location ?? "—"}</dd>
            </div>
          </dl>
        </div>
        <div className="card space-y-2 p-5">
          <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-muted">
            Quick Actions
          </h2>
          <LinkButton href={`/insights/voice?jobId=${job.id}`} variant="secondary" className="w-full">
            Schedule Voice Screening
          </LinkButton>
          <LinkButton href={`/insights/video?jobId=${job.id}`} variant="secondary" className="w-full">
            Schedule Video Interview
          </LinkButton>
        </div>
      </div>
    </div>
  );
}
