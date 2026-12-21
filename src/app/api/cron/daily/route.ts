import { emailConfigured, emailHtml, sendEmail, siteUrl, unsubscribeUrl } from "@/lib/email";
import { FEATURES, launchState, type FeatureId } from "@/lib/launch";
import { adminClient } from "@/lib/supabase/admin";

const DAILY_LIMIT = 80;
const WAIT_MS = 550;
const LAUNCHES: FeatureId[] = ["dates", "cover-story"];

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const db = adminClient();
  if (!db || !emailConfigured) return Response.json({ skipped: "not configured" }, { status: 503 });

  let budget = DAILY_LIMIT;
  const result = { launch: 0, reminders: 0, failed: 0 };
  const now = Date.now();

  for (const id of LAUNCHES) {
    const f = FEATURES[id];
    if (!launchState(f, now).open || budget <= 0) continue;
    const { data } = await db.from("waitlist").select("email").eq("feature", id).is("notified_at", null).limit(budget);
    for (const row of data ?? []) {
      const ok = await sendEmail({
        to: row.email as string,
        subject: `${f.name} is open`,
        text: `${f.teaser}\n\nIt's open now: ${siteUrl()}${f.href}`,
        html: emailHtml({
          heading: `${f.name} is open.`,
          body: `${f.teaser} You asked us to tell you, so here we are.`,
          cta: `Open ${f.name}`,
          href: `${siteUrl()}${f.href}`,
          footer: "You got this once because you tapped Notify me. We won't email about it again.",
        }),
      });
      budget--;
      if (ok) {
        result.launch++;
        await db.from("waitlist").update({ notified_at: new Date().toISOString() }).eq("email", row.email).eq("feature", id);
      } else result.failed++;
      await wait(WAIT_MS);
    }
  }

  if (budget > 0) {
    const { data } = await db.rpc("due_reminders");
    for (const row of ((data ?? []) as { user_id: string; email: string }[]).slice(0, budget)) {
      const off = unsubscribeUrl(row.user_id);
      const ok = await sendEmail({
        to: row.email,
        subject: "Anything good happen this week?",
        text: `It's been a week since your last note. One small good thing is enough.\n\nWrite a note: ${siteUrl()}/jar?write=1\n\nTurn these emails off: ${off}`,
        html: emailHtml({
          heading: "Anything good happen this week?",
          body: "It's been a week since your last note in the jar. One small good thing is enough.",
          cta: "Write a note",
          href: `${siteUrl()}/jar?write=1`,
          footer: "You're getting this because you turned on the weekly nudge.",
          footerLink: { label: "Turn it off", href: off },
        }),
        headers: { "List-Unsubscribe": `<${off}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      });
      if (ok) {
        result.reminders++;
        await db.from("profiles").update({ last_reminded_at: new Date().toISOString() }).eq("id", row.user_id);
      } else result.failed++;
      await wait(WAIT_MS);
    }
  }

  return Response.json(result);
}
