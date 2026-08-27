import { db } from "@/db";
import { apiKeys } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { ApiKeyClient } from "./api-key-client";

export default async function ApiKeysPage() {
  const user = await requireUser();
  const keys = await db.query.apiKeys.findMany({
    where: eq(apiKeys.companyId, user.companyId),
    orderBy: [desc(apiKeys.createdAt)],
  });

  return (
    <>
      <PageHeader title="API Keys" subtitle="Keys for the Nexist Hire public API" />
      <div className="p-8">
        <ApiKeyClient keys={keys} />
      </div>
    </>
  );
}
