/** Why someone is reporting a review. Shared by the form and the server. */
export const REPORT_REASONS = [
  { value: "hateful", label: "Hateful or abusive" },
  { value: "personal", label: "Attacks or shares private info about someone" },
  { value: "false", label: "False or misleading" },
  { value: "spam", label: "Spam or not about the course" },
  { value: "other", label: "Something else" },
] as const;

export const MAX_REPORT_DETAILS = 500;

export function reportReasonLabel(value: unknown): string | null {
  return REPORT_REASONS.find((r) => r.value === value)?.label ?? null;
}
