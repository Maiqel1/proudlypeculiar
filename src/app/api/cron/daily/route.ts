import { emailConfigured } from "@/lib/email";
import { type FeatureId } from "@/lib/launch";
import { drainNewsletters, sendDueReminders, sendLaunchEmails } from "@/lib/mailers";
import { adminClient } from "@/lib/supabase/admin";

const LAUNCHES: FeatureId[] = ["dates", "cover-story"];

export const maxDuration = 120;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const db = adminClient();
  if (!db || !emailConfigured) return Response.json({ skipped: "not configured" }, { status: 503 });

  const result = { launch: 0, reminders: 0, newsletters: 0, failed: 0 };
  for (const id of LAUNCHES) {
    const r = await sendLaunchEmails(db, id);
    result.launch += r.sent;
    result.failed += r.failed;
  }
  const reminders = await sendDueReminders(db);
  result.reminders = reminders.sent;
  result.failed += reminders.failed;
  const news = await drainNewsletters(db);
  result.newsletters = news.sent;
  result.failed += news.failed;

  return Response.json(result);
}
