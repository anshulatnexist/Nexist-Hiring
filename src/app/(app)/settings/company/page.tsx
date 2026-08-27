import { db } from "@/db";
import { companies } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { CompanyForm } from "./company-form";
import { IntegrationStatusPanel } from "@/components/integration-status-panel";

export default async function CompanyProfilePage() {
  const user = await requireUser();
  const company = await db.query.companies.findFirst({ where: eq(companies.id, user.companyId) });
  if (!company) return null;

  return (
    <>
      <PageHeader title="Company Profile" />
      <div className="space-y-6 p-8">
        <CompanyForm name={company.name} slug={company.slug} />
        <IntegrationStatusPanel />
      </div>
    </>
  );
}
