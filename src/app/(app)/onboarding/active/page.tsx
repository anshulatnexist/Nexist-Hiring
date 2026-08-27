import { db } from "@/db";
import { onboardingInstances, onboardingFlows, candidates } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { AdvanceButton } from "./advance-button";

export default async function ActiveOnboardingPage() {
  const user = await requireUser();
  const flows = await db.query.onboardingFlows.findMany({ where: eq(onboardingFlows.companyId, user.companyId) });
  const flowMap = new Map(flows.map((f) => [f.id, f]));

  // gather onboarding instances across all of the company's flows
  const all = flows.length
    ? (
        await Promise.all(
          flows.map((f) =>
            db
              .select({
                id: onboardingInstances.id,
                flowId: onboardingInstances.flowId,
                currentStep: onboardingInstances.currentStep,
                status: onboardingInstances.status,
                candidateName: candidates.name,
              })
              .from(onboardingInstances)
              .innerJoin(candidates, eq(onboardingInstances.candidateId, candidates.id))
              .where(eq(onboardingInstances.flowId, f.id)),
          ),
        )
      ).flat()
    : [];

  return (
    <>
      <PageHeader title="Active Onboarding" subtitle="New hires currently moving through a flow" />
      <div className="p-8">
        <div className="card divide-y divide-border">
          {all.map((i) => {
            const flow = flowMap.get(i.flowId);
            const steps: string[] = flow ? JSON.parse(flow.steps || "[]") : [];
            return (
              <div key={i.id} className="flex items-center justify-between gap-4 px-5 py-4">
                <div className="flex-1">
                  <p className="text-sm font-medium">{i.candidateName}</p>
                  <p className="text-xs text-muted">{flow?.name}</p>
                  <div className="progress-track mt-2 h-1.5 max-w-xs">
                    <div
                      className="progress-fill bg-brand-500"
                      style={{ width: `${steps.length ? Math.min(100, (i.currentStep / steps.length) * 100) : 0}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Step {Math.min(i.currentStep + 1, steps.length)} of {steps.length}:{" "}
                    {steps[Math.min(i.currentStep, steps.length - 1)]}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={i.status === "completed" ? "green" : "amber"}>{i.status}</Badge>
                  {i.status !== "completed" && <AdvanceButton instanceId={i.id} totalSteps={steps.length} />}
                </div>
              </div>
            );
          })}
          {all.length === 0 && (
            <p className="py-16 text-center text-sm text-muted">No candidates in onboarding right now.</p>
          )}
        </div>
      </div>
    </>
  );
}
