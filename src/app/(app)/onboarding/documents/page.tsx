import { db } from "@/db";
import { documents, candidates } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { RequestDocumentForm, DocumentActions } from "./document-controls";

export default async function DocumentCenterPage() {
  const user = await requireUser();
  const allCandidates = await db.query.candidates.findMany({ where: eq(candidates.companyId, user.companyId) });

  const docs = await db
    .select({
      id: documents.id,
      name: documents.name,
      status: documents.status,
      requestedAt: documents.requestedAt,
      candidateName: candidates.name,
    })
    .from(documents)
    .innerJoin(candidates, eq(documents.candidateId, candidates.id))
    .where(eq(documents.companyId, user.companyId));

  return (
    <>
      <PageHeader title="Document Center" subtitle="Request and track onboarding documents" />
      <div className="space-y-6 p-8">
        <RequestDocumentForm candidates={allCandidates} />
        <div className="card divide-y divide-border">
          {docs.map((d) => (
            <div key={d.id} className="flex items-center justify-between gap-4 px-5 py-3">
              <div>
                <p className="text-sm font-medium">{d.name}</p>
                <p className="text-xs text-muted">
                  {d.candidateName} · requested {formatDate(d.requestedAt)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Badge tone={d.status === "signed" ? "green" : d.status === "rejected" ? "rose" : "amber"}>
                  {d.status}
                </Badge>
                {d.status === "pending" && <DocumentActions documentId={d.id} />}
              </div>
            </div>
          ))}
          {docs.length === 0 && <p className="py-16 text-center text-sm text-muted">No documents requested yet.</p>}
        </div>
      </div>
    </>
  );
}
