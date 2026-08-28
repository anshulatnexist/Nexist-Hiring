import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/db";
import { jobs, jobCandidates, candidates, preScreeningQuestions } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { StageSelect, AddCandidateForm } from "./pipeline-controls";
import { PreScreeningCell } from "./pre-screening-invite-button";
import { listPreScreeningInvitesForJob } from "@/actions/prescreening";
import { ensureFitScore } from "@/actions/pipeline";
import { FitScoreBadge } from "@/components/fit-score-badge";

export default async function JobCandidatesPage(props: PageProps<"/jobs/[id]">) {
  const { id } = await props.params;
  const user = await requireUser();

  const job = await db.query.jobs.findFirst({
    where: and(eq(jobs.id, id), eq(jobs.companyId, user.companyId)),
  });
  if (!job) notFound();

  const [rawPipeline, otherCandidates, preScreeningQs, preScreeningInvites] = await Promise.all([
    db
      .select({
        id: jobCandidates.id,
        stage: jobCandidates.stage,
        candidateId: candidates.id,
        name: candidates.name,
        email: candidates.email,
        designation: candidates.designation,
        fitScore: jobCandidates.fitScore,
      })
      .from(jobCandidates)
      .innerJoin(candidates, eq(jobCandidates.candidateId, candidates.id))
      .where(eq(jobCandidates.jobId, id)),
    db.query.candidates.findMany({ where: eq(candidates.companyId, user.companyId) }),
    db.query.preScreeningQuestions.findMany({ where: eq(preScreeningQuestions.jobId, id) }),
    listPreScreeningInvitesForJob(id),
  ]);

  // Lazily backfill fit scores for rows that predate this feature (or whose
  // background compute on add-to-pipeline hasn't landed yet).
  const pipeline = await Promise.all(
    rawPipeline.map(async (p) => {
      if (p.fitScore != null) return p;
      const result = await ensureFitScore(p.id);
      return { ...p, fitScore: result?.score ?? null };
    }),
  );

  const inPipelineIds = pipeline.map((p) => p.candidateId);
  const available = otherCandidates.filter((c) => !inPipelineIds.includes(c.id));

  return (
    <div className="p-8">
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
                <th className="py-2">Resume Score</th>
                <th className="py-2">Pre-Screening</th>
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
                    <FitScoreBadge score={p.fitScore} />
                  </td>
                  <td className="py-2.5">
                    <PreScreeningCell
                      jobCandidateId={p.id}
                      invite={preScreeningInvites.get(p.id)}
                      hasQuestions={preScreeningQs.length > 0}
                    />
                  </td>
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
  );
}
