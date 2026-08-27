import { notFound } from "next/navigation";
import Link from "next/link";
import { Pencil } from "lucide-react";
import { db } from "@/db";
import { jobs, preScreeningQuestions } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { requireUser } from "@/lib/session";

export default async function JobSettingsPage(props: PageProps<"/jobs/[id]/settings">) {
  const { id } = await props.params;
  const user = await requireUser();

  const job = await db.query.jobs.findFirst({
    where: and(eq(jobs.id, id), eq(jobs.companyId, user.companyId)),
  });
  if (!job) notFound();

  const questions = await db.query.preScreeningQuestions.findMany({
    where: eq(preScreeningQuestions.jobId, id),
  });

  const cards = [
    {
      href: `/jobs/${id}/settings/pre-screening`,
      title: "Pre-Screening",
      lines: [
        `${questions.length} question${questions.length === 1 ? "" : "s"}`,
        `Passing score: ${job.preScreeningEvaluationEnabled ? job.preScreeningPassScore : "N/A"}`,
      ],
    },
    // Telephonic Screening, Candidate Settings, Video Interview Settings, and
    // Job Variants live here in Gappeo — future additions slot in as more
    // cards in this same grid.
  ];

  return (
    <div className="grid grid-cols-1 gap-4 p-8 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card) => (
        <Link
          key={card.href}
          href={card.href}
          className="card group relative p-5 transition hover:border-brand-300"
        >
          <h3 className="mb-2 text-sm font-semibold text-foreground">{card.title}</h3>
          {card.lines.map((line) => (
            <p key={line} className="text-xs text-muted">
              {line}
            </p>
          ))}
          <Pencil
            size={15}
            className="absolute bottom-4 right-4 text-muted transition group-hover:text-brand-600"
          />
        </Link>
      ))}
    </div>
  );
}
