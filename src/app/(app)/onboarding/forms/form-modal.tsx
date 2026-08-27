"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { createFormAction } from "@/actions/onboarding";

export function FormModal() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [fields, setFields] = useState("Full legal name, Bank account details, Emergency contact, Start date");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
      >
        <Plus size={15} /> New Form
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold">New Form</h3>
              <button onClick={() => setOpen(false)} className="text-muted hover:text-foreground">
                <X size={18} />
              </button>
            </div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Form name"
              className="mb-3 w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
            <label className="mb-1 block text-xs font-medium text-muted">Fields (comma separated)</label>
            <textarea
              value={fields}
              onChange={(e) => setFields(e.target.value)}
              rows={3}
              className="mb-4 w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
            <button
              disabled={pending || !name}
              onClick={() =>
                startTransition(async () => {
                  await createFormAction(name, fields.split(",").map((f) => f.trim()).filter(Boolean));
                  setOpen(false);
                  setName("");
                  router.refresh();
                })
              }
              className="w-full rounded-lg bg-brand-500 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
            >
              {pending ? "Creating..." : "Create Form"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
