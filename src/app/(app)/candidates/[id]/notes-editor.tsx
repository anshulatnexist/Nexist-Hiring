"use client";

import { useState, useTransition } from "react";
import { updateCandidateNotesAction } from "@/actions/candidates";

export function NotesEditor({ candidateId, initialNotes }: { candidateId: string; initialNotes: string }) {
  const [notes, setNotes] = useState(initialNotes);
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(true);

  return (
    <div>
      <textarea
        value={notes}
        onChange={(e) => {
          setNotes(e.target.value);
          setSaved(false);
        }}
        rows={4}
        placeholder="Internal notes about this candidate — not visible to them."
        className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
      />
      <div className="mt-2 flex items-center gap-2">
        <button
          onClick={() =>
            startTransition(async () => {
              await updateCandidateNotesAction(candidateId, notes);
              setSaved(true);
            })
          }
          disabled={pending || saved}
          className="rounded-md border border-border px-3 py-1 text-xs font-semibold hover:bg-gray-50 disabled:opacity-60"
        >
          {pending ? "Saving..." : saved ? "Saved" : "Save notes"}
        </button>
      </div>
    </div>
  );
}
