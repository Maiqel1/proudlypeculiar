import { SUBMISSIONS_CAP } from "@/features/cover-story/model";
import { allow, clientIp } from "@/lib/rate-limit";
import { adminClient } from "@/lib/supabase/admin";

const TOKEN = /^[a-f0-9]{24}$/;

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!TOKEN.test(token)) return Response.json({ error: "This invite link doesn't work." }, { status: 404 });
  if (!allow(`invite:${clientIp(request) ?? "anon"}`, 60, 60_000)) {
    return Response.json({ error: "Slow down a little and try again." }, { status: 429 });
  }

  const db = adminClient();
  if (!db) return Response.json({ error: "Cover Story isn't switched on yet." }, { status: 503 });

  const { data: issue } = await db.from("issues").select("id, honoree, occasion, published").eq("invite_token", token).maybeSingle();
  if (!issue) return Response.json({ error: "This invite link doesn't work." }, { status: 404 });

  const [{ data: sections }, { count }] = await Promise.all([
    db.from("issue_sections").select("id, name").eq("issue_id", issue.id).order("sort"),
    db.from("submissions").select("id", { count: "exact", head: true }).eq("issue_id", issue.id),
  ]);

  return Response.json(
    {
      honoree: issue.honoree,
      occasion: issue.occasion,
      sections: sections ?? [],
      closed: issue.published,
      full: (count ?? 0) >= SUBMISSIONS_CAP,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
