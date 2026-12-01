import "server-only";

/**
 * Sends the sign-in code by email through Resend (https://resend.com). Set RESEND_API_KEY and EMAIL_FROM.
 * EMAIL_FROM must be an address on a domain verified in Resend, for example "Starmius <orders@yourdomain.com>".
 * While developing without a provider, the code is printed to the server log instead. That never happens in production.
 */

export type EmailMode = "provider" | "dev-log" | "off";

export function emailMode(): EmailMode {
  if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM) return "provider";
  return process.env.NODE_ENV !== "production" ? "dev-log" : "off";
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

export async function sendLoginCode(to: string, code: string, name?: string): Promise<void> {
  const mode = emailMode();
  if (mode === "off") throw new Error("Email sign-in is not set up.");
  if (mode === "dev-log") {
    console.log(`[dev] Starmius sign-in code for ${to}: ${code}`);
    return;
  }

  const hello = name ? `Hello ${esc(name)},` : "Hello,";
  const html = `<!doctype html><html><body style="margin:0;background:#faf6ee;font-family:Georgia,'Times New Roman',serif;color:#1a1714">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="460" cellpadding="0" cellspacing="0" style="max-width:460px;background:#ffffff;border:1px solid #e6d9bf">
<tr><td style="background:#141210;padding:22px;text-align:center;color:#d9bd8c;letter-spacing:6px;font-size:20px">STARMIUS</td></tr>
<tr><td style="padding:32px 28px;font-size:16px;line-height:1.6">
<p style="margin:0 0 16px">${hello}</p>
<p style="margin:0 0 20px">Use this code to sign in to Starmius. It works for 10 minutes.</p>
<p style="margin:0 0 24px;text-align:center;font-size:34px;letter-spacing:10px;font-weight:bold;color:#6b4f2a">${esc(code)}</p>
<p style="margin:0;font-size:13px;color:#5a5046">If you did not ask for this code, you can ignore this email. Nobody can sign in without it.</p>
</td></tr></table></td></tr></table></body></html>`;
  const text = `${name ? `Hello ${name},` : "Hello,"}\n\nYour Starmius sign-in code is ${code}. It works for 10 minutes.\n\nIf you did not ask for this code, you can ignore this email.`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject: `${code} is your Starmius sign-in code`, html, text }),
  });
  // Never log the key or the response body: it can contain the address.
  if (!res.ok) throw new Error(`Email provider refused the message (status ${res.status}).`);
}
