"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Loader2 } from "lucide-react";
import { createAutomationAction } from "@/actions/automations";
import { AUTOMATION_ACTION_LABELS, type AutomationActionType } from "@/lib/automation-constants";
import { STAGES, STAGE_LABELS } from "@/lib/pipeline-constants";

const ACTION_TYPES = Object.keys(AUTOMATION_ACTION_LABELS) as AutomationActionType[];

export function AutomationModal({
  jobId,
  assessments,
}: {
  jobId: string;
  assessments: { id: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [triggerStage, setTriggerStage] = useState<string>(STAGES[0]);
  const [actionType, setActionType] = useState<AutomationActionType>("send_email");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [assessmentId, setAssessmentId] = useState(assessments[0]?.id ?? "");
  const [targetStage, setTargetStage] = useState<string>(STAGES[1]);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function reset() {
    setName("");
    setTriggerStage(STAGES[0]);
    setActionType("send_email");
    setSubject("");
    setBody("");
    setAssessmentId(assessments[0]?.id ?? "");
    setTargetStage(STAGES[1]);
  }

  function handleCreate() {
    if (!name) return;
    if (actionType === "send_assessment" && !assessmentId) return;
    if (actionType === "move_stage" && !targetStage) return;

    const actionConfig: Record<string, unknown> =
      actionType === "send_email"
        ? { subject, body }
        : actionType === "send_assessment"
          ? { assessmentId }
          : actionType === "move_stage"
            ? { targetStage }
            : {};

    startTransition(async () => {
      await createAutomationAction({ jobId, name, triggerStage, actionType, actionConfig });
      reset();
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600"
      >
        <Plus size={15} /> New Automation
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold">New Automation</h3>
              <button onClick={() => setOpen(false)} className="text-muted hover:text-foreground">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Automation name, e.g. Invite screening test"
                className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
              />

              <div>
                <label className="mb-1 block text-xs font-medium text-muted">
                  When a candidate moves to
                </label>
                <select
                  value={triggerStage}
                  onChange={(e) => setTriggerStage(e.target.value)}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  {STAGES.map((s) => (
                    <option key={s} value={s}>
                      {STAGE_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted">Then</label>
                <select
                  value={actionType}
                  onChange={(e) => setActionType(e.target.value as AutomationActionType)}
                  className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  {ACTION_TYPES.map((a) => (
                    <option key={a} value={a}>
                      {AUTOMATION_ACTION_LABELS[a]}
                    </option>
                  ))}
                </select>
              </div>

              {actionType === "send_email" && (
                <>
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Email subject"
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                  <textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    rows={3}
                    placeholder="Email body — use {{candidate_name}} and {{job_title}}"
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </>
              )}

              {actionType === "send_assessment" && (
                assessments.length === 0 ? (
                  <p className="text-xs text-muted">
                    No assessments yet — create one from Assessments first.
                  </p>
                ) : (
                  <select
                    value={assessmentId}
                    onChange={(e) => setAssessmentId(e.target.value)}
                    className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-brand-500"
                  >
                    {assessments.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                )
              )}

              {actionType === "move_stage" && (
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
              )}

              <button
                onClick={handleCreate}
                disabled={
                  pending ||
                  !name ||
                  (actionType === "send_assessment" && !assessmentId)
                }
                className="w-full rounded-lg bg-brand-500 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
              >
                {pending ? <Loader2 className="mx-auto animate-spin" size={15} /> : "Create Automation"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
