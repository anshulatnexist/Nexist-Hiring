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
