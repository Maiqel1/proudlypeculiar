import { adminClient } from "@/lib/supabase/admin";

const COLUMNS = "id, slug, honoree, occasion, unlocked, published, created_at";

function admins() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

async function authorise(request: Request) {
  const db = adminClient();
  const list = admins();
  if (!db || !list.length) return { error: Response.json({ error: "Admin isn't set up." }, { status: 503 }) };
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!token) return { error: Response.json({ error: "Sign in first." }, { status: 401 }) };
  const { data } = await db.auth.getUser(token);
  const email = data.user?.email?.toLowerCase();
  if (!email || !list.includes(email)) return { error: Response.json({ error: "Not allowed." }, { status: 403 }) };
  return { db };
}

export async function GET(request: Request) {
  const auth = await authorise(request);
  if (auth.error) return auth.error;
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 60);
  let query = auth.db.from("issues").select(COLUMNS).order("created_at", { ascending: false }).limit(50);
  if (q) {
    const safe = q.replace(/[^a-z0-9 -]/g, "");
    if (safe) query = query.or(`slug.ilike.%${safe}%,honoree.ilike.%${safe}%`);
  }
  const { data, error } = await query;
  if (error) return Response.json({ error: "Couldn't load issues." }, { status: 500 });
  return Response.json({ issues: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const auth = await authorise(request);
  if (auth.error) return auth.error;
  const body = (await request.json().catch(() => null)) as { id?: unknown; unlocked?: unknown } | null;
  if (!body || typeof body.id !== "string" || typeof body.unlocked !== "boolean")
    return Response.json({ error: "Bad request." }, { status: 400 });
  const { data, error } = await auth.db.from("issues").update({ unlocked: body.unlocked }).eq("id", body.id).select(COLUMNS).maybeSingle();
  if (error?.code === "23514") return Response.json({ error: "It's published. Take it down before locking it." }, { status: 409 });
  if (error) return Response.json({ error: "Couldn't save that." }, { status: 500 });
  if (!data) return Response.json({ error: "Not found." }, { status: 404 });
  return Response.json({ issue: data });
}
