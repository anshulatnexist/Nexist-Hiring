import { notFound } from "next/navigation";
import { Zap, Mail, BadgeCheck, Phone, Video, ArrowRightLeft } from "lucide-react";
import { db } from "@/db";
import { jobs, assessments } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { Badge } from "@/components/ui/badge";
import { relativeTime, formatDate } from "@/lib/utils";
import { STAGE_LABELS } from "@/lib/pipeline-constants";
import { listAutomationsForJob, listAutomationRuns } from "@/actions/automations";
import { AUTOMATION_ACTION_LABELS } from "@/lib/automation-constants";
import { AutomationModal } from "./automation-modal";
import { AutomationToggle, DeleteAutomationButton } from "./automation-controls";

const ACTION_ICONS: Record<string, React.ElementType> = {
  send_email: Mail,
  send_assessment: BadgeCheck,
  schedule_voice: Phone,
  schedule_video: Video,
  move_stage: ArrowRightLeft,
};

function describeAction(actionType: string, configJson: string, assessmentNames: Map<string, string>) {
  let config: Record<string, unknown> = {};
  try {
    config = JSON.parse(configJson || "{}");
  } catch {
    // ignore malformed config
  }
  switch (actionType) {
    case "send_email":
      return `Send email "${(config.subject as string) || "(no subject)"}"`;
    case "send_assessment":
      return `Invite to "${assessmentNames.get(config.assessmentId as string) ?? "assessment"}"`;
    case "schedule_voice":
      return "Schedule an AI voice screening call";
    case "schedule_video":
      return "Schedule an AI video interview";
    case "move_stage":
      return `Move candidate to ${STAGE_LABELS[config.targetStage as string] ?? config.targetStage}`;
    default:
      return AUTOMATION_ACTION_LABELS[actionType as keyof typeof AUTOMATION_ACTION_LABELS] ?? actionType;
  }
}

export default async function JobAutomationPage(props: PageProps<"/jobs/[id]">) {
  const { id } = await props.params;
  const user = await requireUser();

  const job = await db.query.jobs.findFirst({
    where: and(eq(jobs.id, id), eq(jobs.companyId, user.companyId)),
  });
  if (!job) notFound();

  const [rules, runs, jobAssessments] = await Promise.all([
    listAutomationsForJob(id),
    listAutomationRuns(id),
    db.query.assessments.findMany({ where: eq(assessments.companyId, user.companyId) }),
  ]);

  const assessmentNames = new Map(jobAssessments.map((a) => [a.id, a.name]));

  return (
    <div className="space-y-6 p-8">
      <div className="card p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
              Automation Rules ({rules.length})
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Automatically act on candidates as they move through this job&apos;s pipeline.
            </p>
          </div>
          <AutomationModal
            jobId={id}
            assessments={jobAssessments.map((a) => ({ id: a.id, name: a.name }))}
          />
        </div>

        {rules.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
            <Zap size={28} className="text-muted" />
            <p className="text-sm font-medium text-foreground">No automations yet</p>
            <p className="text-sm text-muted">
              Create a rule to trigger emails, assessments, or interviews as candidates change stage.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {rules.map((rule) => {
              const Icon = ACTION_ICONS[rule.actionType] ?? Zap;
              return (
                <div
                  key={rule.id}
                  className="flex items-start justify-between gap-4 rounded-xl border border-border p-4"
                >
                  <div className="flex gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <Icon size={16} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{rule.name}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        When candidate reaches{" "}
                        <span className="font-medium text-foreground">
                          {STAGE_LABELS[rule.triggerStage] ?? rule.triggerStage}
                        </span>{" "}
                        → {describeAction(rule.actionType, rule.actionConfig, assessmentNames)}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        Ran {rule.runCount} time{rule.runCount === 1 ? "" : "s"}
                        {rule.lastRunAt ? ` · last ${relativeTime(rule.lastRunAt)}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <Badge tone={rule.isActive ? "green" : "gray"}>{rule.isActive ? "Active" : "Paused"}</Badge>
                    <AutomationToggle id={rule.id} jobId={id} isActive={rule.isActive} />
                    <DeleteAutomationButton id={rule.id} jobId={id} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="card p-6">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Recent Activity</h2>
        {runs.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">No automations have run yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase text-muted">
                <th className="py-2">Automation</th>
                <th className="py-2">Candidate</th>
                <th className="py-2">Status</th>
                <th className="py-2">Detail</th>
                <th className="py-2">When</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((run) => (
                <tr key={run.id} className="border-b border-border last:border-0">
                  <td className="py-2.5 font-medium">{run.automationName}</td>
                  <td className="py-2.5 text-muted">{run.candidateName}</td>
                  <td className="py-2.5">
                    <Badge tone={run.status === "success" ? "green" : "rose"}>
                      {run.status === "success" ? "Success" : "Failed"}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-muted">{run.detail ?? "—"}</td>
                  <td className="py-2.5 text-muted" title={formatDate(run.createdAt)}>
                    {relativeTime(run.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
