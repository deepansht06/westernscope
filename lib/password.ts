/**
 * Password rules. Keep in step with Supabase → Authentication → Sign In /
 * Providers → Email: "Password requirements" (lowercase, uppercase, digits
 * and symbols). Shared by the server actions and the live checklist in forms.
 */
export const PASSWORD_RULES = [
  { label: "8+ characters", test: (p: string) => p.length >= 8 },
  { label: "Lowercase letter", test: (p: string) => /[a-z]/.test(p) },
  { label: "Uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { label: "Number", test: (p: string) => /\d/.test(p) },
  { label: "Symbol", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
] as const;

/** First unmet rule as an error message, or null if the password passes. */
export function passwordProblem(password: string): string | null {
  const missing = PASSWORD_RULES.filter((r) => !r.test(password));
  if (missing.length === 0) return null;
  return `Password needs: ${missing.map((r) => r.label.toLowerCase()).join(", ")}.`;
}
