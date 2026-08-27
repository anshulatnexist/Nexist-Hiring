"use server";

import { db } from "@/db";
import { onboardingFlows, onboardingInstances, onboardingForms, documents, candidates, activityEvents } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function createFlowAction(name: string, steps: string[]) {
  const user = await requireUser();
  await db.insert(onboardingFlows).values({
    companyId: user.companyId,
    name,
    status: "published",
    steps: JSON.stringify(steps),
  });
  revalidatePath("/onboarding/flows");
}

export async function startOnboardingAction(flowId: string, candidateId: string) {
  const user = await requireUser();
  await db.insert(onboardingInstances).values({ flowId, candidateId, status: "in_progress" });
  const candidate = await db.query.candidates.findFirst({ where: eq(candidates.id, candidateId) });
  await db.insert(activityEvents).values({
    companyId: user.companyId,
    type: "onboarding",
    message: `${candidate?.name ?? "A candidate"} started onboarding`,
  });
  revalidatePath("/onboarding/active");
}

export async function advanceOnboardingAction(instanceId: string, totalSteps: number) {
  const instance = await db.query.onboardingInstances.findFirst({ where: eq(onboardingInstances.id, instanceId) });
  if (!instance) return;
  const nextStep = instance.currentStep + 1;
  const done = nextStep >= totalSteps;
  await db
    .update(onboardingInstances)
    .set({
      currentStep: nextStep,
      status: done ? "completed" : "in_progress",
      completedAt: done ? new Date() : null,
    })
    .where(eq(onboardingInstances.id, instanceId));
  revalidatePath("/onboarding/active");
}

export async function createFormAction(name: string, fields: string[]) {
  const user = await requireUser();
  await db.insert(onboardingForms).values({ companyId: user.companyId, name, fields: JSON.stringify(fields) });
  revalidatePath("/onboarding/forms");
}

export async function requestDocumentAction(candidateId: string, name: string) {
  const user = await requireUser();
  await db.insert(documents).values({ companyId: user.companyId, candidateId, name, status: "pending" });
  revalidatePath("/onboarding/documents");
}

export async function markDocumentAction(documentId: string, status: "signed" | "rejected") {
  await requireUser();
  await db
    .update(documents)
    .set({ status, completedAt: new Date() })
    .where(eq(documents.id, documentId));
  revalidatePath("/onboarding/documents");
}
