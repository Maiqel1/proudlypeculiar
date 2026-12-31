import { authoriseAdmin } from "@/lib/admin-auth";
import { bad, readJson, text, UUID } from "@/lib/admin-input";
import { emailConfigured, emailHtml, emailText, sendEmail, takeEmailBudget } from "@/lib/email";

const STATUSES = new Set(["new", "replied", "done"]);

export async function GET(request: Request) {
  const auth = await authoriseAdmin(request);
  if (auth.error) return auth.error;
  const { data, error } = await auth.db
    .from("help_requests")
    .select("id, email, message, page, device, user_id, status, created_at, updated_at, help_replies(id, body, sent_by, created_at)")
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) return bad("Couldn't load the inbox.", 500);
  return Response.json({ requests: data ?? [] }, { headers: { "cache-control": "no-store" } });
}

export async function PATCH(request: Request) {
  const auth = await authoriseAdmin(request);
  if (auth.error) return auth.error;
  const body = await readJson(request);
  const id = text(body?.id, 40);
  const status = text(body?.status, 10);
  if (!UUID.test(id) || !STATUSES.has(status)) return bad("Bad request.");
  const { error } = await auth.db.from("help_requests").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return bad("Couldn't update that.", 500);
  return Response.json({ ok: true });
}

export async function POST(request: Request) {
  const auth = await authoriseAdmin(request);
  if (auth.error) return auth.error;
  if (!emailConfigured) return bad("Email isn't set up.", 503);
  const body = await readJson(request);
  const id = text(body?.id, 40);
  const reply = typeof body?.body === "string" ? body.body.replace(/\r\n/g, "\n").trim().slice(0, 8000) : "";
  if (!UUID.test(id)) return bad("Bad request.");
  if (!reply) return bad("Write your reply first.");

  const { db, admin } = auth;
  const { data: req } = await db.from("help_requests").select("id, email, message").eq("id", id).maybeSingle();
  if (!req) return bad("That message is gone.", 404);
  if ((await takeEmailBudget(db, 1)) < 1) return bad("Today's email limit is used up. Try again tomorrow.", 429);

  const quoted = req.message
    .split("\n")
    .map((l: string) => `> ${l}`)
    .join("\n");
  const layout = { heading: "About your message", body: `${reply}\n\nYou wrote:\n${quoted}`, footer: "Just reply to this email to write back." };
  const ok = await sendEmail({
    to: req.email,
    subject: "Re: your message to Proudly Peculiar",
    html: emailHtml(layout),
    text: emailText(layout),
    reply_to: admin.email,
  });
  if (!ok) return bad("The reply didn't send. Try again.", 502);

  const now = new Date().toISOString();
  await db.from("help_replies").insert({ request_id: id, body: reply, sent_by: admin.email });
  await db.from("help_requests").update({ status: "replied", updated_at: now }).eq("id", id);
  return Response.json({ ok: true, sentAt: now, by: admin.email });
}
