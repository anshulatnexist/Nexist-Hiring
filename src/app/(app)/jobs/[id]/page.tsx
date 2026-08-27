import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/db";
import { jobs, jobCandidates, candidates } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { StageSelect, AddCandidateForm } from "./pipeline-controls";
import { LinkButton } from "@/components/ui/button";

export default async function JobDetailPage(props: PageProps<"/jobs/[id]">) {
  const { id } = await props.params;
  const user = await requireUser();

  const job = await db.query.jobs.findFirst({
    where: and(eq(jobs.id, id), eq(jobs.companyId, user.companyId)),
  });
  if (!job) notFound();

  const pipeline = await db
    .select({
      id: jobCandidates.id,
      stage: jobCandidates.stage,
      candidateId: candidates.id,
      name: candidates.name,
      email: candidates.email,
      designation: candidates.designation,
    })
    .from(jobCandidates)
    .innerJoin(candidates, eq(jobCandidates.candidateId, candidates.id))
    .where(eq(jobCandidates.jobId, id));

  const inPipelineIds = pipeline.map((p) => p.candidateId);
  const otherCandidates = await db.query.candidates.findMany({
    where: eq(candidates.companyId, user.companyId),
  });
  const available = otherCandidates.filter((c) => !inPipelineIds.includes(c.id));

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

          <div className="card p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
                Pipeline ({pipeline.length})
              </h2>
              <AddCandidateForm jobId={job.id} candidates={available} />
            </div>
            {pipeline.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">No candidates in the pipeline yet.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase text-muted">
                    <th className="py-2">Candidate</th>
                    <th className="py-2">Designation</th>
                    <th className="py-2">Stage</th>
                  </tr>
                </thead>
                <tbody>
                  {pipeline.map((p) => (
                    <tr key={p.id} className="border-b border-border last:border-0">
                      <td className="py-2.5">
                        <Link href={`/candidates/${p.candidateId}`} className="font-medium hover:text-brand-600">
                          {p.name}
                        </Link>
                        <p className="text-xs text-muted">{p.email}</p>
                      </td>
                      <td className="py-2.5 text-muted">{p.designation ?? "—"}</td>
                      <td className="py-2.5">
                        <StageSelect jobCandidateId={p.id} jobId={job.id} stage={p.stage} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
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

