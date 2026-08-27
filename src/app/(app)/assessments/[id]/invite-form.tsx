"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { inviteCandidatesToAssessmentAction } from "@/actions/assessments";

export function InviteForm({
  assessmentId,
  candidates,
}: {
  assessmentId: string;
  candidates: { id: string; name: string; email: string }[];
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleInvite() {
    if (selected.size === 0) return;
    startTransition(async () => {
      await inviteCandidatesToAssessmentAction(assessmentId, [...selected]);
      setSelected(new Set());
      router.refresh();
    });
  }

  if (candidates.length === 0) {
    return <p className="text-sm text-muted">All candidates have already been invited.</p>;
  }

  return (
    <div>
      <div className="mb-3 max-h-52 space-y-1 overflow-y-auto rounded-lg border border-border p-2">
        {candidates.map((c) => (
          <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-gray-50">
            <input
              type="checkbox"
              checked={selected.has(c.id)}
              onChange={() => toggle(c.id)}
              className="h-4 w-4 accent-[var(--brand-500)]"
            />
            <span className="font-medium">{c.name}</span>
            <span className="text-xs text-muted">{c.email}</span>
          </label>
        ))}
      </div>
      <button
        onClick={handleInvite}
        disabled={pending || selected.size === 0}
        className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
      >
        {pending ? "Inviting..." : `Invite ${selected.size || ""} Candidate${selected.size === 1 ? "" : "s"}`}
      </button>
    </div>
  );
}
