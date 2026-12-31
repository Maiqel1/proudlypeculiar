import { adminClient } from "@/lib/supabase/admin";

export function admins() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export async function authoriseAdmin(request: Request) {
  const db = adminClient();
  const list = admins();
  if (!db || !list.length) return { error: Response.json({ error: "Admin isn't set up." }, { status: 503 }) };
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!token) return { error: Response.json({ error: "Sign in first." }, { status: 401 }) };
  const { data } = await db.auth.getUser(token);
  const email = data.user?.email?.toLowerCase();
  if (!email || !list.includes(email) || !data.user) return { error: Response.json({ error: "This page is only for the site's admins." }, { status: 403 }) };
  return { db, admin: { id: data.user.id, email } };
}
