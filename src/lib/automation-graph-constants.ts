export type TriggerKind =
  | "candidate_created"
  | "pre_screen_completed"
  | "voice_call_completed"
  | "candidate_assessment_completed"
  | "video_call_completed";

export type ActionKind =
  | "assign_voice_call"
  | "assign_video_call"
  | "assign_pre_screening_stage"
  | "assign_assessment_stage"
  | "candidate_shortlisted"
  | "candidate_hired"
  | "candidate_rejected"
  | "candidate_on_hold"
  | "send_email"
  | "update_hiring_status";

export type NodeKind = TriggerKind | ActionKind;
export type NodeType = "trigger" | "action";
export type ConditionOperator = "gte" | "lte" | "gt" | "lt" | "eq";

export interface TriggerDef {
  kind: TriggerKind;
  label: string;
  description: string;
  /** What the score on outgoing edges is measured against, for display only. */
  scoreLabel: string;
}

export interface ActionDef {
  kind: ActionKind;
  label: string;
  description: string;
}

export const TRIGGERS: TriggerDef[] = [
  {
    kind: "candidate_created",
    label: "Candidate created",
    description: "When this happens",
    scoreLabel: "resume_fit_score",
  },
  {
    kind: "pre_screen_completed",
    label: "Pre screen completed",
    description: "When this happens",
    scoreLabel: "pre_screening_score",
  },
  {
    kind: "voice_call_completed",
    label: "Voice call completed",
    description: "When this happens",
    scoreLabel: "voice_call_score",
  },
  {
    kind: "candidate_assessment_completed",
    label: "Candidate assessment completed",
    description: "When this happens",
    scoreLabel: "assessment_score",
  },
  {
    kind: "video_call_completed",
    label: "Video call completed",
    description: "When this happens",
    scoreLabel: "video_call_score",
  },
];

export const ACTIONS: ActionDef[] = [
  { kind: "assign_voice_call", label: "Assign voice call", description: "Do this" },
  { kind: "assign_video_call", label: "Assign video call", description: "Do this" },
  { kind: "assign_pre_screening_stage", label: "Assign pre screening stage", description: "Do this" },
  { kind: "assign_assessment_stage", label: "Assign assessment stage", description: "Do this" },
  { kind: "candidate_shortlisted", label: "Candidate shortlisted", description: "Do this" },
  { kind: "candidate_hired", label: "Candidate hired", description: "Do this" },
  { kind: "candidate_rejected", label: "Candidate rejected", description: "Do this" },
  { kind: "candidate_on_hold", label: "Candidate on hold", description: "Do this" },
  { kind: "send_email", label: "Send email", description: "Do this" },
  { kind: "update_hiring_status", label: "Update Hiring Status", description: "Do this" },
];

export const TRIGGER_MAP: Record<TriggerKind, TriggerDef> = Object.fromEntries(
  TRIGGERS.map((t) => [t.kind, t]),
) as Record<TriggerKind, TriggerDef>;

export const ACTION_MAP: Record<ActionKind, ActionDef> = Object.fromEntries(
  ACTIONS.map((a) => [a.kind, a]),
) as Record<ActionKind, ActionDef>;

export const OPERATOR_LABELS: Record<ConditionOperator, string> = {
  gte: "≥ at least",
  lte: "≤ at most",
  gt: "> greater than",
  lt: "< less than",
  eq: "= equals",
};

export const OPERATOR_SYMBOLS: Record<ConditionOperator, string> = {
  gte: "≥",
  lte: "≤",
  gt: ">",
  lt: "<",
  eq: "=",
};

/** Actions whose target stage is fixed by the action kind itself. */
export const ACTION_FIXED_STAGE: Partial<Record<ActionKind, string>> = {
  candidate_shortlisted: "shortlisted",
  candidate_hired: "hired",
  candidate_rejected: "rejected",
  candidate_on_hold: "on_hold",
};

/** Action kinds that need no configuration modal at all. */
export const NO_CONFIG_ACTIONS: ActionKind[] = [
  "assign_voice_call",
  "assign_video_call",
  "assign_pre_screening_stage",
  "assign_assessment_stage",
  "candidate_shortlisted",
  "candidate_hired",
  "candidate_rejected",
  "candidate_on_hold",
];

export function evaluateCondition(score: number, operator: ConditionOperator, value: number): boolean {
  switch (operator) {
    case "gte":
      return score >= value;
    case "lte":
      return score <= value;
    case "gt":
      return score > value;
    case "lt":
      return score < value;
    case "eq":
      return score === value;
    default:
      return false;
  }
}

// ---------------------------------------------------------------------------
// Client-side graph shapes (positions + configs), independent of the DB row
// shape so the canvas component doesn't need to know about drizzle types.
// ---------------------------------------------------------------------------

export interface GraphNode {
  id: string;
  nodeType: NodeType;
  kind: NodeKind;
  x: number;
  y: number;
  config: Record<string, unknown>;
}

export interface GraphEdge {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  conditionField: string | null;
  conditionOperator: ConditionOperator | null;
  conditionValue: number | null;
}

// ---------------------------------------------------------------------------
// Default template — the standard "screen -> voice -> assess -> video ->
// shortlist" funnel, replicated from Gappeo's own example job. Every trigger
// branches on score: >=40% advances to the next stage, <=20% rejects.
// Template node ids below are local labels only, remapped to real ids by
// applyDefaultAutomationGraph() when actually inserted for a job.
// ---------------------------------------------------------------------------

interface TemplateNode {
  id: string;
  nodeType: NodeType;
  kind: NodeKind;
  x: number;
  y: number;
}
interface TemplateEdge {
  source: string;
  target: string;
  conditionOperator: ConditionOperator | null;
  conditionValue: number | null;
}

const STEP_Y = 130;
const REJECT_X_OFFSET = 260;

function stage(index: number, mainKind: TriggerKind, actionKind: ActionKind) {
  const x = 500 - index * 60;
  const yTrigger = index * 2 * STEP_Y;
  return {
    trigger: { id: `trigger-${index}`, nodeType: "trigger" as NodeType, kind: mainKind, x, y: yTrigger },
    action: { id: `action-${index}`, nodeType: "action" as NodeType, kind: actionKind, x, y: yTrigger + STEP_Y },
    reject: {
      id: `reject-${index}`,
      nodeType: "action" as NodeType,
      kind: "candidate_rejected" as ActionKind,
      x: x + REJECT_X_OFFSET,
      y: yTrigger + STEP_Y,
    },
  };
}

const s0 = stage(0, "candidate_created", "assign_pre_screening_stage");
const s1 = stage(1, "pre_screen_completed", "assign_voice_call");
const s2 = stage(2, "voice_call_completed", "assign_assessment_stage");
const s3 = stage(3, "candidate_assessment_completed", "assign_video_call");
const finalTrigger: TemplateNode = {
  id: "trigger-4",
  nodeType: "trigger",
  kind: "video_call_completed",
  x: 500 - 4 * 60,
  y: 4 * 2 * STEP_Y,
};
const finalAction: TemplateNode = {
  id: "action-4",
  nodeType: "action",
  kind: "candidate_shortlisted",
  x: finalTrigger.x,
  y: finalTrigger.y + STEP_Y,
};
const finalReject: TemplateNode = {
  id: "reject-4",
  nodeType: "action",
  kind: "candidate_rejected",
  x: finalTrigger.x + REJECT_X_OFFSET,
  y: finalTrigger.y + STEP_Y,
};

export const DEFAULT_GRAPH_TEMPLATE: { nodes: TemplateNode[]; edges: TemplateEdge[] } = {
  nodes: [
    s0.trigger, s0.action, s0.reject,
    s1.trigger, s1.action, s1.reject,
    s2.trigger, s2.action, s2.reject,
    s3.trigger, s3.action, s3.reject,
    finalTrigger, finalAction, finalReject,
  ],
  edges: [
    { source: s0.trigger.id, target: s0.action.id, conditionOperator: "gte", conditionValue: 40 },
    { source: s0.trigger.id, target: s0.reject.id, conditionOperator: "lte", conditionValue: 20 },
    { source: s0.action.id, target: s1.trigger.id, conditionOperator: null, conditionValue: null },

    { source: s1.trigger.id, target: s1.action.id, conditionOperator: "gte", conditionValue: 40 },
    { source: s1.trigger.id, target: s1.reject.id, conditionOperator: "lte", conditionValue: 20 },
    { source: s1.action.id, target: s2.trigger.id, conditionOperator: null, conditionValue: null },

    { source: s2.trigger.id, target: s2.action.id, conditionOperator: "gte", conditionValue: 40 },
    { source: s2.trigger.id, target: s2.reject.id, conditionOperator: "lte", conditionValue: 20 },
    { source: s2.action.id, target: s3.trigger.id, conditionOperator: null, conditionValue: null },

    { source: s3.trigger.id, target: s3.action.id, conditionOperator: "gte", conditionValue: 40 },
    { source: s3.trigger.id, target: s3.reject.id, conditionOperator: "lte", conditionValue: 20 },
    { source: s3.action.id, target: finalTrigger.id, conditionOperator: null, conditionValue: null },

    { source: finalTrigger.id, target: finalAction.id, conditionOperator: "gte", conditionValue: 40 },
    { source: finalTrigger.id, target: finalReject.id, conditionOperator: "lte", conditionValue: 20 },
  ],
};
