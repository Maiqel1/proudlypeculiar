import { checkUnsubscribeToken } from "@/lib/email";
import { adminClient } from "@/lib/supabase/admin";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

function page(title: string, body: string, form?: { u: string; t: string }) {
  const button = form
    ? `<form method="post" action="/api/unsubscribe?u=${encodeURIComponent(form.u)}&t=${encodeURIComponent(form.t)}"><button style="margin-top:24px;min-height:56px;padding:0 28px;border:0;border-radius:999px;background:#0B1026;color:#fff;font:800 15px Montserrat,Helvetica,Arial,sans-serif;cursor:pointer">Turn off the weekly email</button></form>`
    : `<a href="/jar" style="display:inline-block;margin-top:24px;color:#3B5BFF;font-weight:800">Back to your jar</a>`;
  return new Response(
    `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title></head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#F6F7FB;font-family:Montserrat,Helvetica,Arial,sans-serif;color:#0B1026">
<main style="max-width:420px;margin:24px;padding:32px 28px;background:#fff;border:1px solid #E4E7F0;border-radius:28px">
<h1 style="margin:0;font-weight:900;font-size:30px;line-height:1;letter-spacing:-0.05em">${esc(title)}</h1>
<p style="margin:14px 0 0;font-weight:500;font-size:15px;line-height:1.55;color:#4A5068">${esc(body)}</p>${button}</main></body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
  );
}

function params(request: Request) {
  const url = new URL(request.url);
  return { u: url.searchParams.get("u") ?? "", t: url.searchParams.get("t") ?? "" };
}

export async function GET(request: Request) {
  const { u, t } = params(request);
  if (!checkUnsubscribeToken(u, t)) return page("That link didn't work.", "You can turn the email off in your jar instead, under Look back.");
  return page("Stop the weekly nudge?", "We'll stop emailing you about the jar. You can turn it back on any time.", { u, t });
}

export async function POST(request: Request) {
  const { u, t } = params(request);
  if (!checkUnsubscribeToken(u, t)) return new Response("Bad link", { status: 400 });
  const db = adminClient();
  if (!db) return new Response("Not set up yet", { status: 503 });
  const { error } = await db.from("profiles").update({ reminder_email: false }).eq("id", u);
  if (error) return page("That didn't work.", "Try again in a minute, or turn it off in your jar under Look back.");
  return page("Done.", "No more weekly emails. Your jar is still there whenever you want it.");
}
