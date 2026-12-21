import { PUBLIC_ISSUE_COLUMNS, SECTION_COLUMNS, SUBMISSION_COLUMNS, type SubmissionRow } from "@/features/cover-story/model";
import { adminClient } from "@/lib/supabase/admin";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("slug") ?? "";
  if (!SLUG.test(slug) || slug.length > 60) return Response.json({ error: "Not found" }, { status: 404 });

  const db = adminClient();
  if (!db) return Response.json({ error: "Cover Story isn't switched on yet." }, { status: 503 });

  const { data: issue } = await db.from("issues").select(PUBLIC_ISSUE_COLUMNS).eq("slug", slug).eq("published", true).maybeSingle();
  if (!issue) return Response.json({ error: "Not found" }, { status: 404 });

  const [{ data: sections }, { data: submissions }] = await Promise.all([
    db.from("issue_sections").select(SECTION_COLUMNS).eq("issue_id", issue.id).order("sort"),
    db.from("submissions").select(SUBMISSION_COLUMNS).eq("issue_id", issue.id).eq("status", "approved").order("sort").order("created_at"),
  ]);

  const rows = (submissions ?? []) as SubmissionRow[];
  const paths = [issue.cover_photo_path, ...rows.flatMap((r) => r.photo_paths ?? [])].filter((p): p is string => Boolean(p));
  const urls: Record<string, string> = {};
  if (paths.length) {
    const { data } = await db.storage.from("cover-story").createSignedUrls(paths, 60 * 60);
    for (const row of data ?? []) if (row.path && row.signedUrl) urls[row.path] = row.signedUrl;
  }

  return Response.json(
    { issue, sections: sections ?? [], submissions: rows, urls },
    { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=300" } },
  );
}
