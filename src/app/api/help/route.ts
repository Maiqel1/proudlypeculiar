import { admins } from "@/lib/admin-auth";
import { bad, EMAIL, readJson, text } from "@/lib/admin-input";
import { emailConfigured, emailHtml, emailText, sendEmail, siteUrl, takeEmailBudget } from "@/lib/email";
import { adminClient } from "@/lib/supabase/admin";
import { verifyTurnstile } from "@/lib/turnstile";

const PER_DAY = 5;

export async function POST(request: Request) {
  const body = await readJson(request);
  const email = text(body?.email, 254).toLowerCase();
  const message = typeof body?.message === "string" ? body.message.replace(/\r\n/g, "\n").trim().slice(0, 4000) : "";
  const rawPage = text(body?.page, 200);
  const page = rawPage.startsWith("/") ? rawPage : null;
  const token = typeof body?.token === "string" ? body.token : undefined;

  if (!EMAIL.test(email)) return bad("That email doesn't look right.");
  if (message.length < 3) return bad("Tell us a little more.");
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  if (!(await verifyTurnstile(token, ip))) return bad("Couldn't check you're human. Try again.", 403);

  const db = adminClient();
  if (!db) return bad("Not set up yet.", 503);

  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await db.from("help_requests").select("id", { count: "exact", head: true }).eq("email", email).gte("created_at", since);
  if ((count ?? 0) >= PER_DAY) return bad("We've got your messages. We'll reply soon.", 429);

  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const userId = bearer ? ((await db.auth.getUser(bearer)).data.user?.id ?? null) : null;
  const device = (request.headers.get("user-agent") ?? "").slice(0, 300) || null;

  const { error } = await db.from("help_requests").insert({ email, message, page, device, user_id: userId });
  if (error) return bad("Couldn't send that. Try again.", 500);

  if (emailConfigured) {
    for (const to of admins()) {
      if ((await takeEmailBudget(db, 1)) < 1) break;
      const layout = {
        heading: "Someone needs a hand.",
        body: `${email} wrote:\n\n${message}`,
        cta: "Open the help inbox",
        href: `${siteUrl()}/admin/help`,
      };
      await sendEmail({ to, subject: `Help request from ${email}`, html: emailHtml(layout), text: emailText(layout), reply_to: email });
    }
  }
  return Response.json({ ok: true });
}
