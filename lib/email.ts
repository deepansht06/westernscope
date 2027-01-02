import "server-only";

/** Waits before retrying a send that hit Resend's per-second limit. */
const RETRY_DELAYS_MS = [700, 1500];

/**
 * Every email WesternScope sends goes through here, so there is one sender to
 * set up: RESEND_API_KEY. Supabase's own mailer is not used; it has separate
 * SMTP settings in the dashboard.
 */
async function send(message: {
  to: string;
  subject: string;
  html?: string;
  text?: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY is not set");

  const request = {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      // westernscope.com is verified in Resend (DNS in Cloudflare).
      from: "WesternScope <noreply@westernscope.com>",
      ...message,
      to: [message.to],
    }),
  };

  for (let attempt = 0; ; attempt++) {
    const res = await fetch("https://api.resend.com/emails", request);
    if (res.ok) return;
    const body = await res.text();
    // A burst of signups can pass the per-second limit, which clears almost
    // at once. Resend also answers 429 when the daily or monthly quota is
    // used up; retrying can't fix that.
    const burst = res.status === 429 && body.includes("rate_limit_exceeded");
    if (!burst || attempt >= RETRY_DELAYS_MS.length) {
      throw new Error(`Resend send failed (${res.status}): ${body}`);
    }
    const jitter = Math.random() * 500;
    await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt] + jitter));
  }
}

/** A signup, login or password reset code. */
export async function sendCodeEmail(opts: {
  to: string;
  code: string;
  subject: string;
  intro: string;
  footer: string;
}): Promise<void> {
  await send({
    to: opts.to,
    subject: opts.subject,
    html: `
        <div style="font-family:Arial,Helvetica,sans-serif;max-width:440px;margin:0 auto;padding:24px">
          <p style="font-size:18px;font-weight:700;color:#4f2683;margin:0 0 16px">WesternScope</p>
          <p style="font-size:15px;color:#27272a;margin:0 0 8px">${opts.intro}</p>
          <p style="font-size:34px;font-weight:800;letter-spacing:6px;color:#4f2683;margin:8px 0 16px">${opts.code}</p>
          <p style="font-size:13px;color:#71717a;margin:0">${opts.footer}</p>
        </div>`,
  });
}

/**
 * A notice to the site's own inbox. Plain text only, because it quotes what
 * visitors wrote and must never render it as HTML.
 */
export async function sendAdminEmail(opts: {
  to: string;
  subject: string;
  text: string;
}): Promise<void> {
  await send(opts);
}
