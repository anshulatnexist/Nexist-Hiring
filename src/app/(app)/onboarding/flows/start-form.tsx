"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { startOnboardingAction } from "@/actions/onboarding";

export function StartOnboardingForm({
  flowId,
  candidates,
}: {
  flowId: string;
  candidates: { id: string; name: string }[];
}) {
  const [candidateId, setCandidateId] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <div className="mt-3 flex gap-2">
      <select
        value={candidateId}
        onChange={(e) => setCandidateId(e.target.value)}
        className="flex-1 rounded-lg border border-border px-2 py-1.5 text-xs outline-none focus:border-brand-500"
      >
        <option value="">Start for candidate...</option>
        {candidates.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <button
        disabled={pending || !candidateId}
        onClick={() =>
          startTransition(async () => {
            await startOnboardingAction(flowId, candidateId);
            setCandidateId("");
            router.refresh();
          })
        }
        className="rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-600 hover:bg-brand-100 disabled:opacity-60"
      >
        Start
      </button>
    </div>
  );
}
