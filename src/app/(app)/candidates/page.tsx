import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/session";
import { db } from "@/db";
import { candidates } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { formatDate } from "@/lib/utils";
import { AddCandidateModal } from "./add-candidate-modal";
import { SmartSearch } from "./smart-search";
import { integrationStatus } from "@/lib/integrations/config";

export default async function CandidatesPage(props: PageProps<"/candidates">) {
  const user = await requireUser();
  const searchParams = await props.searchParams;
  const tab = (searchParams.tab as string) ?? "all";

  const all = await db.query.candidates.findMany({
    where: eq(candidates.companyId, user.companyId),
    orderBy: [desc(candidates.createdAt)],
  });

  return (
    <>
      <PageHeader title="Candidates" action={<AddCandidateModal />} />
      <div className="border-b border-border bg-surface px-8">
        <div className="flex gap-6">
          {[
            { key: "smart", label: "Smart Search" },
            { key: "all", label: "All Candidates" },
          ].map((t) => (
            <Link
              key={t.key}
              href={`/candidates?tab=${t.key}`}
              className={
                "border-b-2 px-1 py-3 text-sm font-medium " +
                (tab === t.key
                  ? "border-brand-500 text-brand-600"
                  : "border-transparent text-muted hover:text-foreground")
              }
            >
              {t.label}
            </Link>
          ))}
        </div>
      </div>

      {tab === "smart" ? (
        <SmartSearch llmConfigured={integrationStatus.llm} />
      ) : (
        <div className="p-8">
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted">
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Designation</th>
                  <th className="px-5 py-3">Added On</th>
                  <th className="px-5 py-3">Skills</th>
                </tr>
              </thead>
              <tbody>
                {all.map((c) => {
                  const skills: string[] = JSON.parse(c.skills || "[]");
                  return (
                    <tr key={c.id} className="border-b border-border last:border-0 hover:bg-gray-50">
                      <td className="px-5 py-3">
                        <Link href={`/candidates/${c.id}`} className="font-medium hover:text-brand-600">
                          {c.name}
                        </Link>
                        <p className="text-xs text-muted">{c.phone ?? ""}</p>
                      </td>
                      <td className="px-5 py-3 text-muted">{c.email}</td>
                      <td className="px-5 py-3 text-muted">{c.designation ?? "N/A"}</td>
                      <td className="px-5 py-3 text-muted">{formatDate(c.createdAt)}</td>
                      <td className="px-5 py-3">
                        <div className="flex flex-wrap gap-1">
                          {skills.slice(0, 3).map((s) => (
                            <span key={s} className="rounded-full bg-brand-50 px-2 py-0.5 text-xs text-brand-600">
                              {s}
                            </span>
                          ))}
                          {skills.length > 3 && (
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-muted">
                              +{skills.length - 3} more
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {all.length === 0 && (
              <p className="py-16 text-center text-sm text-muted">
                No candidates yet — add one manually or import a CSV.
              </p>
            )}
          </div>
          <p className="mt-3 text-xs text-muted">Showing {all.length} candidates</p>
        </div>
      )}
    </>
  );
}
