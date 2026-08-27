import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/db";
import {
  candidates,
  jobCandidates,
  jobs,
  assessmentInvites,
  assessments,
  voiceInterviews,
  videoInterviews,
} from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { formatDate, initials } from "@/lib/utils";

export default async function CandidateProfilePage(props: PageProps<"/candidates/[id]">) {
  const { id } = await props.params;
  const user = await requireUser();

  const candidate = await db.query.candidates.findFirst({
    where: and(eq(candidates.id, id), eq(candidates.companyId, user.companyId)),
  });
  if (!candidate) notFound();

  const pipeline = await db
    .select({ jobTitle: jobs.title, jobId: jobs.id, stage: jobCandidates.stage })
    .from(jobCandidates)
    .innerJoin(jobs, eq(jobCandidates.jobId, jobs.id))
    .where(eq(jobCandidates.candidateId, id));

  const invites = await db
    .select({
      id: assessmentInvites.id,
      status: assessmentInvites.status,
      percentage: assessmentInvites.percentage,
      assessmentName: assessments.name,
      completedAt: assessmentInvites.completedAt,
    })
    .from(assessmentInvites)
    .innerJoin(assessments, eq(assessmentInvites.assessmentId, assessments.id))
    .where(eq(assessmentInvites.candidateId, id));

  const voiceCalls = await db.query.voiceInterviews.findMany({
    where: eq(voiceInterviews.candidateId, id),
  });
  const videoCalls = await db.query.videoInterviews.findMany({
    where: eq(videoInterviews.candidateId, id),
  });

  const skills: string[] = JSON.parse(candidate.skills || "[]");

  return (
    <>
      <PageHeader title={candidate.name} subtitle={candidate.designation ?? "Candidate"} />
      <div className="grid grid-cols-3 gap-6 p-8">
        <div className="space-y-6">
          <div className="card p-5 text-center">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-brand-500 text-lg font-bold text-white">
              {initials(candidate.name)}
            </div>
            <h2 className="text-base font-semibold">{candidate.name}</h2>
            <p className="text-sm text-muted">{candidate.email}</p>
            <p className="text-sm text-muted">{candidate.phone ?? "No phone on file"}</p>
            <Link
              href={`/messenger?candidateId=${candidate.id}`}
              className="mt-3 inline-block rounded-lg bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-600 hover:bg-brand-100"
            >
              Message candidate
            </Link>
          </div>

          <div className="card p-5">
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">Skills</h3>
            <div className="flex flex-wrap gap-1.5">
              {skills.length ? (
                skills.map((s) => (
                  <span key={s} className="rounded-full bg-brand-50 px-2.5 py-1 text-xs text-brand-600">
                    {s}
                  </span>
                ))
              ) : (
                <p className="text-sm text-muted">No skills recorded</p>
              )}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">Source</h3>
            <p className="text-sm capitalize">{candidate.source}</p>
            <p className="mt-1 text-xs text-muted">Added {formatDate(candidate.createdAt)}</p>
          </div>
        </div>

        <div className="col-span-2 space-y-6">
          <div className="card p-6">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
              Job Pipeline
            </h3>
            {pipeline.length === 0 ? (
              <p className="text-sm text-muted">Not attached to any job yet.</p>
            ) : (
              <ul className="space-y-2">
                {pipeline.map((p) => (
                  <li key={p.jobId} className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                    <Link href={`/jobs/${p.jobId}`} className="text-sm font-medium hover:text-brand-600">
                      {p.jobTitle}
                    </Link>
                    <Badge tone="brand">{p.stage}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card p-6">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
              Assessment Results
            </h3>
            {invites.length === 0 ? (
              <p className="text-sm text-muted">No assessments taken yet.</p>
            ) : (
              <ul className="space-y-2">
                {invites.map((inv) => (
                  <li key={inv.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                    <div>
                      <p className="text-sm font-medium">{inv.assessmentName}</p>
                      <p className="text-xs text-muted">{inv.status}</p>
                    </div>
                    {inv.percentage != null && (
                      <Badge tone={inv.percentage >= 60 ? "green" : "amber"}>
                        {Math.round(inv.percentage)}%
                      </Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card p-6">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
              AI Interviews
            </h3>
            <div className="space-y-2">
              {[...voiceCalls.map((v) => ({ ...v, kind: "Voice" as const })), ...videoCalls.map((v) => ({ ...v, kind: "Video" as const }))].map(
                (interview) => (
                  <div key={interview.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                    <div>
                      <p className="text-sm font-medium">{interview.kind} Interview</p>
                      <p className="text-xs text-muted">{interview.status}</p>
                    </div>
                    {interview.aiScore != null && <Badge tone="brand">Score {Math.round(interview.aiScore)}</Badge>}
                  </div>
                ),
              )}
              {voiceCalls.length === 0 && videoCalls.length === 0 && (
                <p className="text-sm text-muted">No AI interviews scheduled yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
