import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const FROM = process.env.EMAIL_FROM ?? "Proudly Peculiar Place <hello@proudlypeculiar.org>";

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://proudlypeculiar.org").replace(/\/$/, "");
}

export const emailConfigured = Boolean(process.env.RESEND_API_KEY);

type Mail = { to: string; subject: string; html: string; text: string; headers?: Record<string, string> };

export async function sendEmail(mail: Mail): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, ...mail }),
  });
  return res.ok;
}

function secret() {
  return process.env.UNSUBSCRIBE_SECRET ?? process.env.CRON_SECRET ?? "";
}

export function unsubscribeToken(userId: string) {
  return createHmac("sha256", secret()).update(`unsub:${userId}`).digest("base64url");
}

export function checkUnsubscribeToken(userId: string, token: string) {
  if (!secret()) return false;
  const a = Buffer.from(unsubscribeToken(userId));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function unsubscribeUrl(userId: string) {
  return `${siteUrl()}/api/unsubscribe?u=${encodeURIComponent(userId)}&t=${unsubscribeToken(userId)}`;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

type Layout = { heading: string; body: string; cta: string; href: string; footer?: string; footerLink?: { label: string; href: string } };

export function emailHtml({ heading, body, cta, href, footer, footerLink }: Layout) {
  const font = "Montserrat, Helvetica, Arial, sans-serif";
  return `<!doctype html><html><body style="margin:0;background:#F6F7FB;font-family:${font};color:#0B1026">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F6F7FB;padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#FFFFFF;border:1px solid #E4E7F0;border-radius:28px">
<tr><td style="padding:32px 28px 8px;font-weight:900;font-size:15px;letter-spacing:-0.03em">Proudly Peculiar</td></tr>
<tr><td style="padding:8px 28px 0;font-weight:900;font-size:30px;line-height:1;letter-spacing:-0.05em">${esc(heading)}</td></tr>
<tr><td style="padding:16px 28px 0;font-weight:500;font-size:15px;line-height:1.55;color:#4A5068">${esc(body)}</td></tr>
<tr><td style="padding:24px 28px 32px"><a href="${esc(href)}" style="display:inline-block;background:#3B5BFF;color:#FFFFFF;text-decoration:none;font-weight:800;font-size:15px;padding:16px 26px;border-radius:999px">${esc(cta)}</a></td></tr>
</table>
${
  footer
    ? `<p style="max-width:480px;margin:18px auto 0;font-size:12px;line-height:1.5;color:#4A5068">${esc(footer)}${
        footerLink ? ` <a href="${esc(footerLink.href)}" style="color:#4A5068">${esc(footerLink.label)}</a>` : ""
      }</p>`
    : ""
}
</td></tr></table></body></html>`;
}
