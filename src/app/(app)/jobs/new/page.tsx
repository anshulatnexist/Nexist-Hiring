import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/session";
import { integrationStatus } from "@/lib/integrations/config";
import { JobForm } from "./job-form";

export default async function NewJobPage() {
  await requireUser();
  return (
    <>
      <PageHeader title="Create Job" subtitle="Add job details" />
      <div className="p-8">
        <JobForm llmConfigured={integrationStatus.llm} />
      </div>
    </>
  );
}
