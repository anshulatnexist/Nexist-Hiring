export type AutomationActionType =
  | "send_email"
  | "send_assessment"
  | "schedule_voice"
  | "schedule_video"
  | "move_stage";

export const AUTOMATION_ACTION_LABELS: Record<AutomationActionType, string> = {
  send_email: "Send an email",
  send_assessment: "Send assessment invite",
  schedule_voice: "Schedule voice screening",
  schedule_video: "Schedule video interview",
  move_stage: "Move to another stage",
};
