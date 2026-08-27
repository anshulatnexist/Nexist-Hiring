"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { advanceOnboardingAction } from "@/actions/onboarding";

export function AdvanceButton({ instanceId, totalSteps }: { instanceId: string; totalSteps: number }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  return (
    <button
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await advanceOnboardingAction(instanceId, totalSteps);
          router.refresh();
        })
      }
      className="rounded-md border border-border px-3 py-1 text-xs font-semibold hover:bg-gray-50 disabled:opacity-60"
    >
      Mark step done
    </button>
  );
}
