import { authoriseAdmin } from "@/lib/admin-auth";
import { bad, readJson, text, UUID } from "@/lib/admin-input";
import { emailConfigured, sendEmail, takeEmailBudget } from "@/lib/email";
import { drainNewsletters, newsletterMail } from "@/lib/mailers";

export const maxDuration = 120;

export async function POST(request: Request) {
  const auth = await authoriseAdmin(request);
  if (auth.error) return auth.error;
  if (!emailConfigured) return bad("Email isn't set up.", 503);
  const body = await readJson(request);
  const id = text(body?.id, 40);
  if (!UUID.test(id)) return bad("Bad request.");
  const { db, admin } = auth;

  const { data: letter } = await db.from("newsletters").select("id, subject, heading, body, cta_label, cta_url, status").eq("id", id).maybeSingle();
  if (!letter) return bad("That newsletter is gone.", 404);

  if (body?.test === true) {
    if ((await takeEmailBudget(db, 1)) < 1) return bad("Today's email limit is used up. Try again tomorrow.", 429);
    const mail = newsletterMail(letter, admin.email, admin.id);
    const ok = await sendEmail({ ...mail, subject: `[Test] ${mail.subject}` });
    if (!ok) return bad("The test didn't send. Try again.", 502);
    return Response.json({ test: admin.email });
  }

  if (letter.status === "sent") return bad("That one has already gone out.", 409);
  if (letter.status === "draft") {
    const { data: queued, error } = await db.rpc("queue_newsletter", { p_id: id });
    if (error || typeof queued !== "number" || queued < 0) return bad("Couldn't start sending.", 500);
    if (queued === 0) {
      await db.from("newsletters").update({ status: "sent", finished_at: new Date().toISOString() }).eq("id", id);
      return Response.json({ queued: 0, sent: 0, failed: 0, left: 0 });
    }
  }
  const result = await drainNewsletters(db, id);
  return Response.json(result);
}
