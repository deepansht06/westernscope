import { PASSWORD_RULES } from "@/lib/password";

/** Live checklist under a new-password field; each rule ticks as it's met. */
export function PasswordRules({ password }: { password: string }) {
  return (
    <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
      {PASSWORD_RULES.map((r) => {
        const ok = r.test(password);
        return (
          <li
            key={r.label}
            className={`flex items-center gap-1.5 ${ok ? "text-emerald-700" : "text-zinc-500"}`}
          >
            <span aria-hidden className="w-3 text-center font-bold">
              {ok ? "✓" : "•"}
            </span>
            <span>
              {r.label}
              <span className="sr-only">{ok ? " (done)" : " (needed)"}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
