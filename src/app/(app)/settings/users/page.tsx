import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { UserClient } from "./user-client";

export default async function UsersPage() {
  const user = await requireUser();
  const rows = await db.query.users.findMany({ where: eq(users.companyId, user.companyId) });

  return (
    <>
      <PageHeader title="Users" subtitle="Everyone with access to this workspace" />
      <div className="p-8">
        <UserClient users={rows} />
      </div>
    </>
  );
}
