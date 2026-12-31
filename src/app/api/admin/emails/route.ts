import { authoriseAdmin } from "@/lib/admin-auth";
import { bad, EMAIL, readJson, text } from "@/lib/admin-input";
import { dailyEmailLimit, emailConfigured, emailsSentToday } from "@/lib/email";
import { FEATURES, launchState, type FeatureId } from "@/lib/launch";
import { sendLaunchEmails } from "@/lib/mailers";

const LAUNCHES: FeatureId[] = ["dates", "cover-story"];
const NO_STORE = { "cache-control": "no-store" };

export const maxDuration = 120;

type WaitRow = { email: string; feature: string; created_at: string; notified_at: string | null };
type LetterRow = Record<string, unknown> & { id: string };
type SendRow = { newsletter_id: string; sent_at: string | null; failed_at: string | null };

export async function GET(request: Request) {
  const auth = await authoriseAdmin(request);
  if (auth.error) return auth.error;
  const { db } = auth;
  const now = Date.now();

  const [waitlist, letters, sends, audience, reminders, today] = await Promise.all([
    db.from("waitlist").select("email, feature, created_at, notified_at").order("created_at", { ascending: false }).limit(2000),
    db.from("newsletters").select("id, subject, heading, body, cta_label, cta_url, status, created_by, created_at, updated_at, queued_at, finished_at").order("created_at", { ascending: false }).limit(50),
    db.from("newsletter_sends").select("newsletter_id, sent_at, failed_at").limit(20000),
    db.rpc("newsletter_audience"),
    db.from("profiles").select("id", { count: "exact", head: true }).eq("reminder_email", true),
    emailsSentToday(db),
  ]);
  if (waitlist.error || letters.error) return bad("Couldn't load the email lists.", 500);

  const counts = new Map<string, { sent: number; failed: number; pending: number }>();
  for (const s of (sends.data ?? []) as SendRow[]) {
    const c = counts.get(s.newsletter_id) ?? { sent: 0, failed: 0, pending: 0 };
    if (s.sent_at) c.sent++;
    else if (s.failed_at) c.failed++;
    else c.pending++;
    counts.set(s.newsletter_id, c);
  }

  const rows = (waitlist.data ?? []) as WaitRow[];
  return Response.json(
    {
      configured: emailConfigured,
      today: { sent: today, limit: dailyEmailLimit() },
      audience: Array.isArray(audience.data) ? audience.data.length : 0,
      reminders: reminders.count ?? 0,
      features: LAUNCHES.map((id) => {
        const f = FEATURES[id];
        return {
          id,
          name: f.name,
          open: launchState(f, now).open,
          opensPhrase: f.opensPhrase,
          people: rows.filter((r) => r.feature === id).map((r) => ({ email: r.email, joined: r.created_at, notified: r.notified_at })),
        };
      }),
      newsletters: ((letters.data ?? []) as LetterRow[]).map((n) => ({ ...n, ...(counts.get(n.id) ?? { sent: 0, failed: 0, pending: 0 }) })),
    },
    { headers: NO_STORE },
  );
}

export async function POST(request: Request) {
  const auth = await authoriseAdmin(request);
  if (auth.error) return auth.error;
  const body = await readJson(request);
  const feature = text(body?.feature, 20) as FeatureId;
  if (!LAUNCHES.includes(feature)) return bad("Unknown tool.");
  if (!launchState(FEATURES[feature], Date.now()).open) return bad(`${FEATURES[feature].name} isn't open yet, so there's nothing to announce.`);
  if (!emailConfigured) return bad("Email isn't set up.", 503);
  return Response.json(await sendLaunchEmails(auth.db, feature));
}

export async function DELETE(request: Request) {
  const auth = await authoriseAdmin(request);
  if (auth.error) return auth.error;
  const body = await readJson(request);
  const email = text(body?.email, 254).toLowerCase();
  const feature = text(body?.feature, 20) as FeatureId;
  if (!EMAIL.test(email) || !LAUNCHES.includes(feature)) return bad("Bad request.");
  const { error } = await auth.db.from("waitlist").delete().eq("email", email).eq("feature", feature);
  if (error) return bad("Couldn't remove that.", 500);
  return Response.json({ ok: true });
}
