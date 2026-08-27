"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { toggleAutomationAction, deleteAutomationAction } from "@/actions/automations";
import { cn } from "@/lib/utils";

export function AutomationToggle({
  id,
  jobId,
  isActive,
}: {
  id: string;
  jobId: string;
  isActive: boolean;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isActive}
      disabled={pending}
      onClick={() => startTransition(() => toggleAutomationAction(id, jobId, !isActive))}
      className={cn(
        "relative h-5 w-9 shrink-0 rounded-full transition disabled:opacity-60",
        isActive ? "bg-brand-500" : "bg-gray-200",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform",
          isActive ? "translate-x-[18px]" : "translate-x-0.5",
        )}
      />
    </button>
  );
}

export function DeleteAutomationButton({ id, jobId }: { id: string; jobId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (confirm("Delete this automation? This can't be undone.")) {
          startTransition(() => deleteAutomationAction(id, jobId));
        }
      }}
      className="text-muted transition hover:text-accent-rose disabled:opacity-60"
      title="Delete automation"
    >
      <Trash2 size={15} />
    </button>
  );
}
