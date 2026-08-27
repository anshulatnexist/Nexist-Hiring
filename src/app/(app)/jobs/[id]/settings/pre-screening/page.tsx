import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { db } from "@/db";
import { jobs } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { listPreScreeningQuestions } from "@/actions/prescreening";
import { PreScreeningBuilder } from "./pre-screening-builder";

export default async function PreScreeningSettingsPage(props: PageProps<"/jobs/[id]/settings/pre-screening">) {
  const { id } = await props.params;
  const user = await requireUser();

  const job = await db.query.jobs.findFirst({
    where: and(eq(jobs.id, id), eq(jobs.companyId, user.companyId)),
  });
  if (!job) notFound();

  const questions = await listPreScreeningQuestions(id);

  return (
    <div className="p-8">
      <Link
        href={`/jobs/${id}/settings`}
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground"
      >
        <ChevronLeft size={16} /> Job Settings
      </Link>
      <div className="card p-6">
        <PreScreeningBuilder
          jobId={id}
          questions={questions.map((q) => ({
            ...q,
            options: JSON.parse(q.options || "[]"),
            correctAnswer: q.correctAnswer ? JSON.parse(q.correctAnswer) : null,
          }))}
          passScore={job.preScreeningPassScore}
          evaluationEnabled={job.preScreeningEvaluationEnabled}
        />
      </div>
    </div>
  );
}
