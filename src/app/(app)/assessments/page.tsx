import Link from "next/link";
import { db } from "@/db";
import { assessments, assessmentInvites } from "@/db/schema";
import { eq, and, count } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { LinkButton } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default async function MyAssessmentsPage() {
  const user = await requireUser();

  const rows = await db.query.assessments.findMany({
    where: eq(assessments.companyId, user.companyId),
  });

  const withStats = await Promise.all(
    rows.map(async (a) => {
      const [{ value: invited }] = await db
        .select({ value: count() })
        .from(assessmentInvites)
        .where(eq(assessmentInvites.assessmentId, a.id));
      const [{ value: completed }] = await db
        .select({ value: count() })
        .from(assessmentInvites)
        .where(and(eq(assessmentInvites.assessmentId, a.id), eq(assessmentInvites.status, "completed")));
      return { ...a, invited, completed };
    }),
  );

  return (
    <>
      <PageHeader
        title="Assessments"
        action={
          <LinkButton href="/assessments/library">
            <Plus size={15} /> Create Assessment
          </LinkButton>
        }
      />
      <div className="p-8">
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase text-muted">
                <th className="px-5 py-3">Assessment Name</th>
                <th className="px-5 py-3">Candidates Invited</th>
                <th className="px-5 py-3">Completed By</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {withStats.map((a) => (
                <tr key={a.id} className="border-b border-border last:border-0 hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <Link href={`/assessments/${a.id}`} className="font-medium hover:text-brand-600">
                      {a.name}
                    </Link>
                    <p className="text-xs text-muted">{a.durationMins} Mins</p>
                  </td>
                  <td className="px-5 py-3">{a.invited}</td>
                  <td className="px-5 py-3">{a.completed}</td>
                  <td className="px-5 py-3 text-right">
                    <Link
                      href={`/assessments/${a.id}`}
                      className="rounded-md border border-border px-3 py-1 text-xs font-semibold hover:bg-gray-50"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {withStats.length === 0 && (
            <p className="py-16 text-center text-sm text-muted">
              No assessments yet — build one from the Test Library.
            </p>
          )}
        </div>
      </div>
    </>
  );
}
