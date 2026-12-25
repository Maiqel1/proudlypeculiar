import { adminClient } from "@/lib/supabase/admin";
import { cleanSource, normalisePath } from "@/lib/visits";

const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|embedly|whatsapp\//i;

const done = () => new Response(null, { status: 204 });

export async function POST(request: Request) {
  if (process.env.VERCEL_ENV !== "production") return done();
  const ua = request.headers.get("user-agent") ?? "";
  if (!ua || BOTS.test(ua)) return done();
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return done();

  const body = (await request
    .text()
    .then((t) => JSON.parse(t.slice(0, 2000)))
    .catch(() => null)) as { path?: unknown; source?: unknown; visit?: unknown } | null;
  const path = typeof body?.path === "string" ? normalisePath(body.path) : null;
  if (!path) return done();
  const source = cleanSource(typeof body?.source === "string" ? body.source : "");

  const db = adminClient();
  if (!db) return done();
  await db.rpc("count_view", { p_path: path, p_source: source, p_visit: body?.visit === true });
  return done();
}
