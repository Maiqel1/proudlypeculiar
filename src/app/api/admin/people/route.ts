import type { SupabaseClient } from "@supabase/supabase-js";
import { admins, authoriseAdmin } from "@/lib/admin-auth";
import { bad, EMAIL, readJson, text, UUID } from "@/lib/admin-input";

const BUCKETS = ["memories", "boards", "dates"] as const;

async function removeFiles(db: SupabaseClient, userId: string) {
  let removed = 0;
  for (const bucket of BUCKETS) {
    for (let round = 0; round < 20; round++) {
      const { data } = await db.storage.from(bucket).list(userId, { limit: 1000 });
      const paths = (data ?? []).filter((f) => f.id).map((f) => `${userId}/${f.name}`);
      if (!paths.length) break;
      const { error } = await db.storage.from(bucket).remove(paths);
      if (error) break;
      removed += paths.length;
    }
  }
  return removed;
}

export async function GET(request: Request) {
  const auth = await authoriseAdmin(request);
  if (auth.error) return auth.error;
  const email = (new URL(request.url).searchParams.get("email") ?? "").trim().toLowerCase().slice(0, 254);
  if (!EMAIL.test(email)) return bad("Type a full email address.");
  const { db } = auth;
  const [person, waitlist, help] = await Promise.all([
    db.rpc("admin_find_person", { p_email: email }),
    db.from("waitlist").select("feature, created_at, notified_at").eq("email", email),
    db.from("help_requests").select("id", { count: "exact", head: true }).eq("email", email),
  ]);
  if (person.error) return bad("Couldn't look that up.", 500);
  return Response.json(
    { email, person: person.data ?? null, waitlist: waitlist.data ?? [], help: help.count ?? 0, isAdmin: admins().includes(email) },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function PATCH(request: Request) {
  const auth = await authoriseAdmin(request);
  if (auth.error) return auth.error;
  const body = await readJson(request);
  const id = text(body?.id, 40);
  if (!UUID.test(id)) return bad("Bad request.");
  const change: Record<string, boolean> = {};
  if (typeof body?.reminders === "boolean") change.reminder_email = body.reminders;
  if (typeof body?.newsletter === "boolean") change.newsletter = body.newsletter;
  if (!Object.keys(change).length) return bad("Nothing to change.");
  const { error } = await auth.db.from("profiles").update(change).eq("id", id);
  if (error) return bad("Couldn't change that.", 500);
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await authoriseAdmin(request);
  if (auth.error) return auth.error;
  const body = await readJson(request);
  const id = text(body?.id, 40);
  const confirm = text(body?.email, 254).toLowerCase();
  if (!UUID.test(id) || !EMAIL.test(confirm)) return bad("Bad request.");
  const { db } = auth;

  const { data, error } = await db.auth.admin.getUserById(id);
  const email = data.user?.email?.toLowerCase();
  if (error || !email) return bad("That account is already gone.", 404);
  if (email !== confirm) return bad("The email doesn't match that account.", 409);
  if (admins().includes(email)) return bad("Admin accounts can't be deleted here. Take the email out of ADMIN_EMAILS first.", 409);

  const files = await removeFiles(db, id);
  const gone = await db.auth.admin.deleteUser(id);
  if (gone.error) return bad("Couldn't delete the account. Try again.", 500);
  await db.from("waitlist").delete().eq("email", email);
  return Response.json({ ok: true, files });
}
