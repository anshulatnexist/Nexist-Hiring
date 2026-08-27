import { db } from "@/db";
import { onboardingFlows, candidates } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { FlowModal } from "./flow-modal";
import { StartOnboardingForm } from "./start-form";

export default async function OnboardingFlowsPage() {
  const user = await requireUser();
  const flows = await db.query.onboardingFlows.findMany({ where: eq(onboardingFlows.companyId, user.companyId) });
  const allCandidates = await db.query.candidates.findMany({ where: eq(candidates.companyId, user.companyId) });

  return (
    <>
      <PageHeader title="Onboarding Flows" subtitle="Create and manage structured onboarding workflows for new hires" action={<FlowModal />} />
      <div className="grid grid-cols-2 gap-4 p-8">
        {flows.map((f) => {
          const steps: string[] = JSON.parse(f.steps || "[]");
          return (
            <div key={f.id} className="card p-5">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-semibold">{f.name}</p>
                <Badge tone="green">{f.status}</Badge>
              </div>
              <ol className="space-y-1 text-xs text-muted">
                {steps.map((s, i) => (
                  <li key={s}>
                    {i + 1}. {s}
                  </li>
                ))}
              </ol>
              <StartOnboardingForm flowId={f.id} candidates={allCandidates} />
            </div>
          );
        })}
        {flows.length === 0 && (
          <p className="col-span-2 py-16 text-center text-sm text-muted">
            No flows yet. Create your first onboarding flow to get started.
          </p>
        )}
      </div>
    </>
  );
}
