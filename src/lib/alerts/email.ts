/**
 * Operational alert emails (server-only), sent through Resend's HTTP API
 * (https://resend.com/docs/api-reference/emails/send-email). No SDK: one fetch.
 *
 * Off unless RESEND_API_KEY is set, so local development and previews send
 * nothing. Never throws: an alert that fails to send must not break the
 * request that triggered it.
 *
 *   RESEND_API_KEY     Resend API key (server-only; never NEXT_PUBLIC_).
 *   ALERT_EMAIL_TO     Recipient; defaults to support@rhinotrek.in.
 *   ALERT_EMAIL_FROM   Sender on a domain verified in Resend, e.g.
 *                      "Rhinotrek alerts <alerts@rhinotrek.in>".
 */
const DEFAULT_TO = "support@rhinotrek.in";
const DEFAULT_FROM = "Rhinotrek alerts <alerts@rhinotrek.in>";

export async function sendAlertEmail(subject: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) {
    console.warn(`[alert] RESEND_API_KEY not set; not emailed: ${subject}`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.ALERT_EMAIL_FROM?.trim() || DEFAULT_FROM,
        to: [process.env.ALERT_EMAIL_TO?.trim() || DEFAULT_TO],
        subject,
        text,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error(`[alert] Resend returned ${res.status} for: ${subject}`);
    return res.ok;
  } catch (err) {
    console.error(`[alert] could not send: ${subject}`, err);
    return false;
  }
}
