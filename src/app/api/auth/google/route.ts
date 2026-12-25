const TOKEN_URL = "https://oauth2.googleapis.com/token";

export async function POST(request: Request) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const secret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !secret) return Response.json({ error: "not configured" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as { code?: unknown } | null;
  const code = typeof body?.code === "string" ? body.code : "";
  if (!code || code.length > 2048) return Response.json({ error: "bad request" }, { status: 400 });

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: clientId, client_secret: secret, redirect_uri: "postmessage", grant_type: "authorization_code" }),
  }).catch(() => null);
  if (!res) return Response.json({ error: "google unreachable" }, { status: 502 });

  const tokens = (await res.json().catch(() => ({}))) as { id_token?: string; access_token?: string };
  if (!res.ok || !tokens.id_token) return Response.json({ error: "code rejected" }, { status: 400 });

  return Response.json({ idToken: tokens.id_token, accessToken: tokens.access_token ?? null }, { headers: { "Cache-Control": "no-store" } });
}
