export const STAGES = [
  "applied",
  "shortlisted",
  "screening",
  "interview",
  "offer",
  "hired",
  "rejected",
  "on_hold",
] as const;

export const STAGE_LABELS: Record<string, string> = {
  applied: "Applied",
  shortlisted: "Shortlisted",
  screening: "Screening",
  interview: "Interview",
  offer: "Offer",
  hired: "Hired",
  rejected: "Rejected",
  on_hold: "On Hold",
};
