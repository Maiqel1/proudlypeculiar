import { randomUUID } from "node:crypto";
import { LETTER_MAX, NAME_MAX, PHOTOS_MAX, SUBMISSIONS_CAP } from "@/features/cover-story/model";
import { allow, clientIp } from "@/lib/rate-limit";
import { adminClient } from "@/lib/supabase/admin";
import { verifyTurnstile } from "@/lib/turnstile";

const TOKEN = /^[a-f0-9]{24}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PHOTO_BYTES = 4 * 1024 * 1024;

function fail(error: string, status: number) {
  return Response.json({ error }, { status });
}

function text(v: FormDataEntryValue | null) {
  return typeof v === "string" ? v : "";
}

async function sniff(file: File): Promise<"webp" | "jpg" | "png" | null> {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  const tag = (from: number) => String.fromCharCode(...b.slice(from, from + 4));
  if (tag(0) === "RIFF" && tag(8) === "WEBP") return "webp";
  return null;
}

const MIME = { webp: "image/webp", jpg: "image/jpeg", png: "image/png" } as const;

export async function POST(request: Request) {
  const ip = clientIp(request);
  if (!allow(`submit:${ip ?? "anon"}`, 6, 10 * 60_000)) {
    return fail("Slow down a little. Try again in a few minutes.", 429);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("That didn't send. Try again.", 400);
  }

  const token = text(form.get("token"));
  const name = text(form.get("name")).trim();
  const letter = text(form.get("letter")).trim();
  const sectionId = text(form.get("section"));
  const captcha = text(form.get("turnstile")) || undefined;
  const photos = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);

  if (!TOKEN.test(token)) return fail("This invite link doesn't work.", 404);
  if (!name || name.length > NAME_MAX) return fail("Add your name (up to 60 letters).", 400);
  if (!letter || letter.length > LETTER_MAX) return fail("Write your letter (up to 3000 characters).", 400);
  if (photos.length > PHOTOS_MAX) return fail("Up to 3 photos.", 400);

  const kinds: ("webp" | "jpg" | "png")[] = [];
  for (const f of photos) {
    const kind = f.size <= PHOTO_BYTES ? await sniff(f) : null;
    if (!kind) return fail("One of the photos didn't work. Try a different one.", 400);
    kinds.push(kind);
  }

  if (!(await verifyTurnstile(captcha, ip))) return fail("Couldn't check you're human. Try again.", 403);

  const db = adminClient();
  if (!db) return fail("Cover Story isn't switched on yet.", 503);

  const { data: issue } = await db.from("issues").select("id, published").eq("invite_token", token).maybeSingle();
  if (!issue) return fail("This invite link doesn't work.", 404);
  if (issue.published) return fail("This issue has already gone to print.", 410);

  const { count } = await db.from("submissions").select("id", { count: "exact", head: true }).eq("issue_id", issue.id);
  if ((count ?? 0) >= SUBMISSIONS_CAP) return fail("This issue is full.", 409);

  let section: string | null = null;
  if (UUID.test(sectionId)) {
    const { data } = await db.from("issue_sections").select("id").eq("id", sectionId).eq("issue_id", issue.id).maybeSingle();
    section = data?.id ?? null;
  }

  const id = randomUUID();
  const paths: string[] = [];
  const bucket = db.storage.from("cover-story");
  for (const [i, f] of photos.entries()) {
    const kind = kinds[i];
    const path = `${issue.id}/${id}-${i}.${kind}`;
    const { error } = await bucket.upload(path, f, { contentType: MIME[kind], cacheControl: "31536000" });
    if (error) {
      if (paths.length) await bucket.remove(paths);
      return fail("A photo didn't upload. Try again.", 500);
    }
    paths.push(path);
  }

  const { error } = await db
    .from("submissions")
    .insert({ id, issue_id: issue.id, section_id: section, name, letter, photo_paths: paths, sort: count ?? 0 });
  if (error) {
    if (paths.length) await bucket.remove(paths);
    return fail("That didn't send. Try again.", 500);
  }

  return Response.json({ ok: true });
}
