import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

export { emailHtml, emailText } from "./email-html";

const FROM = process.env.EMAIL_FROM ?? "Proudly Peculiar Place <hello@proudlypeculiar.org>";

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://proudlypeculiar.org").replace(/\/$/, "");
}

export const emailConfigured = Boolean(process.env.RESEND_API_KEY);

export type Mail = { to: string; subject: string; html: string; text: string; headers?: Record<string, string>; reply_to?: string };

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

export async function sendBatch(mails: Mail[]): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key || mails.length === 0) return false;
  const res = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(mails.map((m) => ({ from: FROM, ...m }))),
  });
  return res.ok;
}

export function dailyEmailLimit() {
  const n = Number(process.env.EMAIL_DAILY_LIMIT);
  return Number.isInteger(n) && n > 0 ? n : 60;
}

export async function takeEmailBudget(db: SupabaseClient, want: number): Promise<number> {
  if (want <= 0) return 0;
  const { data, error } = await db.rpc("take_email_budget", { p_want: want, p_limit: dailyEmailLimit() });
  return error || typeof data !== "number" ? 0 : data;
}

export async function emailsSentToday(db: SupabaseClient): Promise<number> {
  const { data } = await db.rpc("emails_sent_today");
  return typeof data === "number" ? data : 0;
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

export function unsubscribeUrl(userId: string, kind: "reminders" | "news" = "reminders") {
  const base = `${siteUrl()}/api/unsubscribe?u=${encodeURIComponent(userId)}&t=${unsubscribeToken(userId)}`;
  return kind === "news" ? `${base}&k=news` : base;
}

export function unsubscribeHeaders(url: string) {
  return { "List-Unsubscribe": `<${url}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" };
}
