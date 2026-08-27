"use client";

import { useTransition } from "react";
import { updateStageAction, addCandidateToJobAction } from "@/actions/pipeline";
import { STAGES, STAGE_LABELS } from "@/lib/pipeline-constants";

export function StageSelect({
  jobCandidateId,
  jobId,
  stage,
}: {
  jobCandidateId: string;
  jobId: string;
  stage: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <select
      defaultValue={stage}
      disabled={pending}
      onChange={(e) =>
        startTransition(() => updateStageAction(jobCandidateId, jobId, e.target.value))
      }
      className="rounded-md border border-border bg-white px-2 py-1 text-xs font-medium outline-none focus:border-brand-500"
    >
      {STAGES.map((s) => (
        <option key={s} value={s}>
          {STAGE_LABELS[s]}
        </option>
      ))}
    </select>
  );
}

export function AddCandidateForm({
  jobId,
  candidates,
}: {
  jobId: string;
  candidates: { id: string; name: string; email: string }[];
}) {
  const [pending, startTransition] = useTransition();
  if (candidates.length === 0) return null;
  return (
    <form
      className="flex items-center gap-2"
      action={(formData) => {
        const candidateId = String(formData.get("candidateId"));
        if (!candidateId) return;
        startTransition(() => addCandidateToJobAction(jobId, candidateId));
      }}
    >
      <select
        name="candidateId"
        defaultValue=""
        className="rounded-lg border border-border px-3 py-1.5 text-sm outline-none focus:border-brand-500"
      >
        <option value="" disabled>
          Add candidate to pipeline...
        </option>
        {candidates.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name} — {c.email}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-brand-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
      >
        Add
      </button>
    </form>
  );
}
