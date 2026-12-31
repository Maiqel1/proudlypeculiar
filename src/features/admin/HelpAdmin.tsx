"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { FilterTabs } from "@/components/ui/Chips";
import { Textarea } from "@/components/ui/Field";
import { cn } from "@/lib/cn";
import { call } from "./call";
import { useAdminData } from "./useAdminData";

type Reply = { id: string; body: string; sent_by: string; created_at: string };
type HelpRequest = {
  id: string;
  email: string;
  message: string;
  page: string | null;
  device: string | null;
  user_id: string | null;
  status: "new" | "replied" | "done";
  created_at: string;
  help_replies: Reply[];
};

const stamp = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const at = (iso: string) => stamp.format(new Date(iso));

function device(ua: string | null) {
  if (!ua) return null;
  const phone = /iPhone|iPad/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : null;
  const app = /Instagram/.test(ua) ? "Instagram's browser" : /FBAN|FBAV/.test(ua) ? "Facebook's browser" : /WhatsApp/.test(ua) ? "WhatsApp's browser" : null;
  const browser = app ?? (/Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : /Firefox\//.test(ua) ? "Firefox" : null);
  return [phone, browser].filter(Boolean).join(", ") || null;
}

function Item({ r, onChanged }: { r: HelpRequest; onChanged: () => void }) {
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const replies = [...r.help_replies].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const where = [r.page ? `From ${r.page}` : null, device(r.device)].filter(Boolean).join(". ");

  async function send() {
    setBusy(true);
    setNote(null);
    try {
      await call("/api/admin/help", { method: "POST", body: JSON.stringify({ id: r.id, body: reply }) });
      setReply("");
      setNote(`Sent to ${r.email}. Their answer comes back to your own email.`);
      onChanged();
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function move(status: HelpRequest["status"]) {
    try {
      await call("/api/admin/help", { method: "PATCH", body: JSON.stringify({ id: r.id, status }) });
      onChanged();
    } catch (e) {
      setNote((e as Error).message);
    }
  }

  return (
    <li className="flex flex-col gap-4 rounded-card border border-line bg-card p-5 lg:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <a href={`mailto:${r.email}`} className="text-[17px] font-extrabold break-all underline-offset-4 hover:underline">
          {r.email}
        </a>
        <span className="text-[13px] font-semibold text-muted">{at(r.created_at)}</span>
      </div>
      {where && <p className="-mt-2 text-[13px] font-semibold text-muted">{where}</p>}
      <p className="text-[15px] leading-[1.6] font-medium whitespace-pre-wrap">{r.message}</p>
      {replies.length > 0 && (
        <ul className="flex flex-col gap-3 border-l-2 border-line pl-4">
          {replies.map((x) => (
            <li key={x.id}>
              <p className="text-[12px] font-bold text-muted">
                {x.sent_by} replied, {at(x.created_at)}
              </p>
              <p className="mt-1 text-[14px] leading-[1.6] font-medium whitespace-pre-wrap text-muted">{x.body}</p>
            </li>
          ))}
        </ul>
      )}
      {r.status !== "done" && (
        <div className="flex flex-col gap-2">
          <Textarea rows={4} value={reply} onChange={(e) => setReply(e.target.value)} maxLength={8000} placeholder={`Write back to ${r.email}…`} aria-label="Reply" />
          <div className="flex flex-wrap gap-2">
            <Button variant="blue" size="md" onClick={send} disabled={busy || !reply.trim()}>
              {busy ? "Sending…" : "Send reply"}
            </Button>
            <Button variant="outline" size="md" onClick={() => void move("done")}>
              Mark done
            </Button>
            {r.user_id && (
              <Link href={`/admin/people?email=${encodeURIComponent(r.email)}`} className="inline-flex min-h-11 items-center px-2 text-[14px] font-bold text-accent">
                Look up their account
              </Link>
            )}
          </div>
        </div>
      )}
      {r.status === "done" && (
        <Button variant="link" size="sm" className="self-start" onClick={() => void move(replies.length ? "replied" : "new")}>
          Open it again
        </Button>
      )}
      {note && (
        <p role="status" className="text-[14px] font-bold">
          {note}
        </p>
      )}
    </li>
  );
}

export function HelpAdmin() {
  const { data, error, stale, reload } = useAdminData<{ requests: HelpRequest[] }>("/api/admin/help");
  const [show, setShow] = useState("open");
  const all = data?.requests ?? [];
  const count = (s: HelpRequest["status"]) => all.filter((r) => r.status === s).length;
  const list = all.filter((r) => (show === "open" ? r.status !== "done" : show === "all" ? true : r.status === show));
  const tabs = [
    { id: "open", label: `To do (${count("new") + count("replied")})` },
    { id: "new", label: `Not answered (${count("new")})` },
    { id: "done", label: `Done (${count("done")})` },
    { id: "all", label: "All" },
  ];

  return (
    <section className={cn("flex flex-col gap-6 pt-6 pb-16 lg:pt-8", stale && "opacity-80")}>
      <div className="flex flex-col gap-3">
        <h1 className="display text-[40px] sm:text-[52px] lg:text-[64px]">Help inbox</h1>
        <p className="max-w-[64ch] text-[15px] leading-[1.55] font-medium text-muted">
          Messages from the &quot;Need a hand?&quot; form. Admins also get an email when one comes in. Replies go out from hello@proudlypeculiar.org,
          and their answer comes back to your own inbox.
        </p>
      </div>
      <FilterTabs label="Show" options={tabs} value={show} onChange={setShow} />
      {error && (
        <p role="alert" className="text-[15px] font-bold">
          {error}
        </p>
      )}
      {!data && !error && <p className="text-[15px] font-semibold text-muted">Loading…</p>}
      {data && list.length === 0 && <p className="text-[15px] font-medium text-muted">{show === "open" ? "Nothing waiting. All caught up." : "Nothing here."}</p>}
      <ul className="flex flex-col gap-4">
        {list.map((r) => (
          <Item key={r.id} r={r} onChanged={reload} />
        ))}
      </ul>
    </section>
  );
}
