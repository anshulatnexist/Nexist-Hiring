import { db } from "@/db";
import { candidates, jobs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { ScheduleInterviewForm } from "@/components/schedule-interview-form";
import { listVoiceInterviews } from "@/actions/interviews";
import { integrationStatus } from "@/lib/integrations/config";
import { relativeTime } from "@/lib/utils";
import Link from "next/link";

export default async function VoiceInterviewPage() {
  const user = await requireUser();
  const [allCandidates, allJobs, calls] = await Promise.all([
    db.query.candidates.findMany({ where: eq(candidates.companyId, user.companyId) }),
    db.query.jobs.findMany({ where: eq(jobs.companyId, user.companyId) }),
    listVoiceInterviews(user.companyId),
  ]);

  return (
    <>
      <PageHeader title="AI Voice Interviews" subtitle="Outbound automated screening calls" />
      <div className="space-y-6 p-8">
        {!integrationStatus.voice && (
          <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-700">
            No telephony provider connected — calls below are simulated. Add TWILIO_ACCOUNT_SID /
            TWILIO_AUTH_TOKEN / TWILIO_PHONE_NUMBER in Settings &gt; API Keys to place real calls.
          </p>
        )}
        <ScheduleInterviewForm kind="voice" candidates={allCandidates} jobs={allJobs} />

        <div className="card divide-y divide-border">
          {calls.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <Link href={`/candidates/${c.candidateId}`} className="text-sm font-medium hover:text-brand-600">
                  {c.candidateName}
                </Link>
                <p className="text-xs text-muted">
                  {c.jobTitle ?? "No job linked"} · {relativeTime(c.scheduledAt)}
                  {c.isMock && " · simulated"}
                </p>
                {c.aiSummary && <p className="mt-1 max-w-lg text-xs text-muted">{c.aiSummary}</p>}
              </div>
              <div className="flex items-center gap-3">
                {c.aiScore != null && <Badge tone="brand">Score {Math.round(c.aiScore)}</Badge>}
                <Badge tone={c.status === "completed" ? "green" : c.status === "scheduled" ? "amber" : "gray"}>
                  {c.status}
                </Badge>
              </div>
            </div>
          ))}
          {calls.length === 0 && <p className="py-16 text-center text-sm text-muted">No voice calls yet.</p>}
        </div>
      </div>
    </>
  );
}
