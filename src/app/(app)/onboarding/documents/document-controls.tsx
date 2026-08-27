"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { requestDocumentAction, markDocumentAction } from "@/actions/onboarding";

export function RequestDocumentForm({ candidates }: { candidates: { id: string; name: string }[] }) {
  const [candidateId, setCandidateId] = useState("");
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <div className="card flex flex-wrap items-end gap-3 p-5">
      <div className="min-w-[200px] flex-1">
        <label className="mb-1 block text-xs font-medium text-muted">Candidate</label>
        <select
          value={candidateId}
          onChange={(e) => setCandidateId(e.target.value)}
          className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
        >
          <option value="">Select candidate...</option>
          {candidates.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="min-w-[200px] flex-1">
        <label className="mb-1 block text-xs font-medium text-muted">Document</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Signed offer letter"
          className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
        />
      </div>
      <button
        disabled={pending || !candidateId || !name}
        onClick={() =>
          startTransition(async () => {
            await requestDocumentAction(candidateId, name);
            setName("");
            router.refresh();
          })
        }
        className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
      >
        Request
      </button>
    </div>
  );
}

export function DocumentActions({ documentId }: { documentId: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  return (
    <div className="flex gap-2">
      <button
        disabled={pending}
        onClick={() => startTransition(async () => { await markDocumentAction(documentId, "signed"); router.refresh(); })}
        className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-600 hover:bg-emerald-100"
      >
        Mark Signed
      </button>
    </div>
  );
}
