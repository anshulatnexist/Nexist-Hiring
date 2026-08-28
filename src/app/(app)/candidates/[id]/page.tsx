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
import { formatDate, relativeTime, initials } from "@/lib/utils";
import { ensureFitScore } from "@/actions/pipeline";
import { listCandidateActivity } from "@/actions/candidates";
import { FitScoreBadge } from "@/components/fit-score-badge";
import { NotesEditor } from "./notes-editor";

export default async function CandidateProfilePage(props: PageProps<"/candidates/[id]">) {
  const { id } = await props.params;
  const user = await requireUser();

  const candidate = await db.query.candidates.findFirst({
    where: and(eq(candidates.id, id), eq(candidates.companyId, user.companyId)),
  });
  if (!candidate) notFound();

  const rawPipeline = await db
    .select({
      jcId: jobCandidates.id,
      jobTitle: jobs.title,
      jobId: jobs.id,
      stage: jobCandidates.stage,
      fitScore: jobCandidates.fitScore,
      fitSummary: jobCandidates.fitSummary,
    })
    .from(jobCandidates)
    .innerJoin(jobs, eq(jobCandidates.jobId, jobs.id))
    .where(eq(jobCandidates.candidateId, id));

  const [pipeline, activity] = await Promise.all([
    Promise.all(
      rawPipeline.map(async (p) => {
        if (p.fitScore != null) return p;
        const result = await ensureFitScore(p.jcId);
        return { ...p, fitScore: result?.score ?? null, fitSummary: result?.summary ?? null };
      }),
    ),
    listCandidateActivity(id),
  ]);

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

          <div className="card p-5">
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">Notes</h3>
            <NotesEditor candidateId={candidate.id} initialNotes={candidate.notes ?? ""} />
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
              <ul className="space-y-3">
                {pipeline.map((p) => (
                  <li key={p.jobId} className="rounded-lg border border-border px-3 py-2.5">
                    <div className="flex items-center justify-between">
                      <Link href={`/jobs/${p.jobId}`} className="text-sm font-medium hover:text-brand-600">
                        {p.jobTitle}
                      </Link>
                      <div className="flex items-center gap-3">
                        <FitScoreBadge score={p.fitScore} size={26} />
                        <Badge tone="brand">{p.stage}</Badge>
                      </div>
                    </div>
                    {p.fitSummary && <p className="mt-1.5 text-xs text-muted">{p.fitSummary}</p>}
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

          <div className="card p-6">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Activity</h3>
            {activity.length === 0 ? (
              <p className="text-sm text-muted">No activity recorded yet.</p>
            ) : (
              <ul className="space-y-3">
                {activity.map((event) => (
                  <li key={event.id} className="flex items-start gap-3 text-sm">
                    <div className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                    <div className="flex-1">
                      <p className="text-foreground">{event.message}</p>
                      <p className="text-xs text-muted" title={formatDate(event.createdAt)}>
                        {relativeTime(event.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
