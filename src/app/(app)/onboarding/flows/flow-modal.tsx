"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { createFlowAction } from "@/actions/onboarding";

export function FlowModal() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [steps, setSteps] = useState("Welcome email, Sign offer letter, Submit ID documents, IT setup, Meet the team");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function handleCreate() {
    if (!name) return;
    startTransition(async () => {
      await createFlowAction(name, steps.split(",").map((s) => s.trim()).filter(Boolean));
      setOpen(false);
      setName("");
      router.refresh();
    });
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
      >
        <Plus size={15} /> New Flow
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold">New Onboarding Flow</h3>
              <button onClick={() => setOpen(false)} className="text-muted hover:text-foreground">
                <X size={18} />
              </button>
            </div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Flow name, e.g. Standard New Hire"
              className="mb-3 w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
            <label className="mb-1 block text-xs font-medium text-muted">Steps (comma separated)</label>
            <textarea
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              rows={3}
              className="mb-4 w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
            <button
              onClick={handleCreate}
              disabled={pending || !name}
              className="w-full rounded-lg bg-brand-500 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
            >
              {pending ? "Creating..." : "Create Flow"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
