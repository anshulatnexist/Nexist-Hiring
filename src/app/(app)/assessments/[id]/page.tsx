import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/db";
import { assessments, assessmentTests, tests, assessmentInvites, candidates } from "@/db/schema";
import { eq, and, inArray } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { InviteForm } from "./invite-form";

export default async function AssessmentDetailPage(props: PageProps<"/assessments/[id]">) {
  const { id } = await props.params;
  const user = await requireUser();

  const assessment = await db.query.assessments.findFirst({
    where: and(eq(assessments.id, id), eq(assessments.companyId, user.companyId)),
  });
  if (!assessment) notFound();

  const links = await db.query.assessmentTests.findMany({ where: eq(assessmentTests.assessmentId, id) });
  const selectedTests = await db.query.tests.findMany({
    where: inArray(tests.id, links.map((l) => l.testId)),
  });

  const invites = await db
    .select({
      id: assessmentInvites.id,
      status: assessmentInvites.status,
      percentage: assessmentInvites.percentage,
      completedAt: assessmentInvites.completedAt,
      candidateId: candidates.id,
      name: candidates.name,
      email: candidates.email,
    })
    .from(assessmentInvites)
    .innerJoin(candidates, eq(assessmentInvites.candidateId, candidates.id))
    .where(eq(assessmentInvites.assessmentId, id));

  const invitedIds = invites.map((i) => i.candidateId);
  const allCandidates = await db.query.candidates.findMany({ where: eq(candidates.companyId, user.companyId) });
  const notInvited = allCandidates.filter((c) => !invitedIds.includes(c.id));

  return (
    <>
      <PageHeader title={assessment.name} subtitle={`${assessment.durationMins} minutes total`} />
      <div className="grid grid-cols-3 gap-6 p-8">
        <div className="col-span-2 space-y-6">
          <div className="card p-6">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
              Candidates ({invites.length})
            </h2>
            {invites.length === 0 ? (
              <p className="text-sm text-muted">No candidates invited yet.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase text-muted">
                    <th className="py-2">Candidate</th>
                    <th className="py-2">Status</th>
                    <th className="py-2">Score</th>
                    <th className="py-2">Completed</th>
                  </tr>
                </thead>
                <tbody>
                  {invites.map((inv) => (
                    <tr key={inv.id} className="border-b border-border last:border-0">
                      <td className="py-2.5">
                        <Link href={`/candidates/${inv.candidateId}`} className="font-medium hover:text-brand-600">
                          {inv.name}
                        </Link>
                        <p className="text-xs text-muted">{inv.email}</p>
                      </td>
                      <td className="py-2.5">
                        <Badge tone={inv.status === "completed" ? "green" : inv.status === "started" ? "amber" : "gray"}>
                          {inv.status}
                        </Badge>
                      </td>
                      <td className="py-2.5">
                        {inv.percentage != null ? `${Math.round(inv.percentage)}%` : "—"}
                      </td>
                      <td className="py-2.5 text-muted">{inv.completedAt ? formatDate(inv.completedAt) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="card p-6">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Invite Candidates</h2>
            <InviteForm assessmentId={assessment.id} candidates={notInvited} />
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Selected Tests</h2>
            <ul className="space-y-2">
              {selectedTests.map((t) => (
                <li key={t.id} className="rounded-lg border border-border px-3 py-2">
                  <p className="text-sm font-medium">{t.name}</p>
                  <p className="text-xs text-muted">
                    {t.level} · {t.durationMins} mins
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
