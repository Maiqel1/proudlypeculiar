import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { emailHtml, emailText, sendBatch, sendEmail, siteUrl, takeEmailBudget, unsubscribeHeaders, unsubscribeUrl, type Mail } from "./email";
import { newsletterLayout } from "./email-html";
import { FEATURES, launchState, type FeatureId } from "./launch";

const WAIT_MS = 550;
const BATCH = 100;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export type SendResult = { sent: number; failed: number; left: number };

export async function sendLaunchEmails(db: SupabaseClient, id: FeatureId, now = Date.now()): Promise<SendResult> {
  const f = FEATURES[id];
  if (!launchState(f, now).open) return { sent: 0, failed: 0, left: 0 };
  const { data } = await db.from("waitlist").select("email").eq("feature", id).is("notified_at", null).order("created_at").limit(500);
  const rows = (data ?? []) as { email: string }[];
  const granted = await takeEmailBudget(db, rows.length);
  const result: SendResult = { sent: 0, failed: 0, left: rows.length };
  const layout = {
    heading: `${f.name} is open.`,
    body: `${f.teaser} You asked us to tell you, so here we are.`,
    cta: `Open ${f.name}`,
    href: `${siteUrl()}${f.href}`,
    footer: "You got this once because you tapped Notify me. We won't email about it again.",
  };
  for (const row of rows.slice(0, granted)) {
    const ok = await sendEmail({ to: row.email, subject: `${f.name} is open`, text: emailText(layout), html: emailHtml(layout) });
    if (ok) {
      result.sent++;
      result.left--;
      await db.from("waitlist").update({ notified_at: new Date().toISOString() }).eq("email", row.email).eq("feature", id);
    } else result.failed++;
    await wait(WAIT_MS);
  }
  return result;
}

export async function sendDueReminders(db: SupabaseClient): Promise<SendResult> {
  const { data } = await db.rpc("due_reminders");
  const rows = (data ?? []) as { user_id: string; email: string }[];
  const granted = await takeEmailBudget(db, rows.length);
  const result: SendResult = { sent: 0, failed: 0, left: rows.length };
  for (const row of rows.slice(0, granted)) {
    const off = unsubscribeUrl(row.user_id);
    const layout = {
      heading: "Anything good happen this week?",
      body: "It's been a week since your last note in the jar. One small good thing is enough.",
      cta: "Write a note",
      href: `${siteUrl()}/jar?write=1`,
      footer: "You're getting this because you turned on the weekly nudge.",
      footerLink: { label: "Turn it off", href: off },
    };
    const ok = await sendEmail({ to: row.email, subject: layout.heading, text: emailText(layout), html: emailHtml(layout), headers: unsubscribeHeaders(off) });
    if (ok) {
      result.sent++;
      result.left--;
      await db.from("profiles").update({ last_reminded_at: new Date().toISOString() }).eq("id", row.user_id);
    } else result.failed++;
    await wait(WAIT_MS);
  }
  return result;
}

type Newsletter = { id: string; subject: string; heading: string; body: string; cta_label: string; cta_url: string };
type Pending = { user_id: string; email: string };

export function newsletterMail(n: Newsletter, to: string, userId: string): Mail {
  const off = unsubscribeUrl(userId, "news");
  const layout = newsletterLayout({ subject: n.subject, heading: n.heading, body: n.body, ctaLabel: n.cta_label, ctaUrl: n.cta_url }, off);
  return { to, subject: n.subject, html: emailHtml(layout), text: emailText(layout), headers: unsubscribeHeaders(off) };
}

export async function drainNewsletters(db: SupabaseClient, onlyId?: string): Promise<SendResult> {
  let query = db.from("newsletters").select("id, subject, heading, body, cta_label, cta_url").eq("status", "sending").order("queued_at");
  if (onlyId) query = query.eq("id", onlyId);
  const { data: letters } = await query;
  const total: SendResult = { sent: 0, failed: 0, left: 0 };

  for (const n of (letters ?? []) as Newsletter[]) {
    const { data: pending } = await db
      .from("newsletter_sends")
      .select("user_id, email")
      .eq("newsletter_id", n.id)
      .is("sent_at", null)
      .is("failed_at", null)
      .limit(1000);
    const rows = (pending ?? []) as Pending[];
    const granted = await takeEmailBudget(db, rows.length);
    const now = () => new Date().toISOString();

    for (let i = 0; i < granted; i += BATCH) {
      const chunk = rows.slice(i, Math.min(i + BATCH, granted));
      if (await sendBatch(chunk.map((r) => newsletterMail(n, r.email, r.user_id)))) {
        await db.from("newsletter_sends").update({ sent_at: now() }).eq("newsletter_id", n.id).in("user_id", chunk.map((r) => r.user_id));
        total.sent += chunk.length;
        continue;
      }
      for (const r of chunk) {
        const ok = await sendEmail(newsletterMail(n, r.email, r.user_id));
        await db.from("newsletter_sends").update(ok ? { sent_at: now() } : { failed_at: now() }).eq("newsletter_id", n.id).eq("user_id", r.user_id);
        if (ok) total.sent++;
        else total.failed++;
        await wait(WAIT_MS);
      }
    }

    const left = Math.max(0, rows.length - granted);
    total.left += left;
    if (left === 0) await db.from("newsletters").update({ status: "sent", finished_at: now(), updated_at: now() }).eq("id", n.id);
  }
  return total;
}
