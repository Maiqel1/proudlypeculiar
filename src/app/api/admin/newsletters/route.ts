import { authoriseAdmin } from "@/lib/admin-auth";
import { bad, cleanLink, readJson, text, UUID } from "@/lib/admin-input";
import { siteUrl } from "@/lib/email";

export async function POST(request: Request) {
  const auth = await authoriseAdmin(request);
  if (auth.error) return auth.error;
  const body = await readJson(request);
  const id = text(body?.id, 40);
  const subject = text(body?.subject, 150);
  const heading = text(body?.heading, 150);
  const message = typeof body?.body === "string" ? body.body.replace(/\r\n/g, "\n").trim().slice(0, 10000) : "";
  const ctaLabel = text(body?.ctaLabel, 60);
  const ctaUrl = cleanLink(text(body?.ctaUrl, 500), siteUrl());
  if (id && !UUID.test(id)) return bad("Bad request.");
  if (!subject) return bad("Give it a subject.");
  if (!message) return bad("Write the message first.");
  if (ctaUrl === null) return bad("That button link doesn't look right.");
  if (Boolean(ctaLabel) !== Boolean(ctaUrl)) return bad("A button needs both its words and its link.");

  const row = { subject, heading, body: message, cta_label: ctaLabel, cta_url: ctaUrl, updated_at: new Date().toISOString() };
  const result = id
    ? await auth.db.from("newsletters").update(row).eq("id", id).eq("status", "draft").select().maybeSingle()
    : await auth.db.from("newsletters").insert({ ...row, created_by: auth.admin.email }).select().maybeSingle();
  if (result.error) return bad("Couldn't save it.", 500);
  if (!result.data) return bad("That one has already gone out, so it can't change.", 409);
  return Response.json(result.data);
}

export async function DELETE(request: Request) {
  const auth = await authoriseAdmin(request);
  if (auth.error) return auth.error;
  const body = await readJson(request);
  const id = text(body?.id, 40);
  if (!UUID.test(id)) return bad("Bad request.");
  const { data, error } = await auth.db.from("newsletters").delete().eq("id", id).eq("status", "draft").select("id");
  if (error) return bad("Couldn't delete it.", 500);
  if (!data?.length) return bad("Only drafts can be deleted.", 409);
  return Response.json({ ok: true });
}
