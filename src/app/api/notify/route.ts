import { adminClient } from "@/lib/supabase/admin";
import { verifyTurnstile } from "@/lib/turnstile";

const FEATURES = new Set(["dates", "cover-story"]);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(request: Request) {
  let body: { email?: unknown; feature?: unknown; token?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const feature = typeof body.feature === "string" ? body.feature : "";
  const token = typeof body.token === "string" ? body.token : undefined;

  if (!EMAIL.test(email) || email.length > 254) {
    return Response.json({ error: "That email doesn't look right." }, { status: 400 });
  }
  if (!FEATURES.has(feature)) {
    return Response.json({ error: "Unknown feature." }, { status: 400 });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  if (!(await verifyTurnstile(token, ip))) {
    return Response.json({ error: "Couldn't check you're human. Try again." }, { status: 403 });
  }

  const db = adminClient();
  if (!db) {
    return Response.json({ error: "Not set up yet." }, { status: 503 });
  }

  const { error } = await db.from("waitlist").upsert({ email, feature }, { onConflict: "email,feature", ignoreDuplicates: true });
  if (error) {
    return Response.json({ error: "Couldn't save that. Try again." }, { status: 500 });
  }

  return Response.json({ ok: true });
}
