"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { STAGES, STAGE_LABELS } from "@/lib/pipeline-constants";
import { ACTION_MAP, NO_CONFIG_ACTIONS, type ActionKind } from "@/lib/automation-graph-constants";

export function NodeConfigModal({
  kind,
  initialConfig,
  onSave,
  onClose,
}: {
  kind: ActionKind;
  initialConfig: Record<string, unknown>;
  onSave: (config: Record<string, unknown>) => void;
  onClose: () => void;
}) {
  const def = ACTION_MAP[kind];
  const [subject, setSubject] = useState((initialConfig.subject as string) ?? "");
  const [body, setBody] = useState((initialConfig.body as string) ?? "");
  const [targetStage, setTargetStage] = useState((initialConfig.targetStage as string) ?? STAGES[0]);

  const noConfig = NO_CONFIG_ACTIONS.includes(kind);

  function handleSave() {
    if (kind === "send_email") {
      onSave({ subject, body });
    } else if (kind === "update_hiring_status") {
      onSave({ targetStage });
    } else {
      onSave({});
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold">Configure: {def?.label ?? kind}</h3>
          <button onClick={onClose} className="text-muted hover:text-foreground">
            <X size={18} />
          </button>
        </div>

        {noConfig && (
          <p className="text-sm text-muted">No additional configuration required for this action.</p>
        )}

        {kind === "send_email" && (
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">Subject</label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Enter email subject..."
                className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted">Body</label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={4}
                placeholder="Enter email body... e.g. Hi {{candidate_name}}, ..."
                className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>
          </div>
        )}

        {kind === "update_hiring_status" && (
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">Hiring Status</label>
            <select
              value={targetStage}
              onChange={(e) => setTargetStage(e.target.value)}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
            >
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {STAGE_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="mt-5 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-border py-2 text-sm font-semibold hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 rounded-lg bg-brand-500 py-2 text-sm font-semibold text-white hover:bg-brand-600"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
