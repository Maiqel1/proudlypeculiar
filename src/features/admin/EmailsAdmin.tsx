"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/Field";
import { TwoTap } from "@/components/ui/TwoTap";
import { cn } from "@/lib/cn";
import { emailHtml, newsletterLayout, type NewsletterDraft } from "@/lib/email-html";
import { call } from "./call";
import { useAdminData } from "./useAdminData";

type Person = { email: string; joined: string; notified: string | null };
type Feature = { id: string; name: string; open: boolean; opensPhrase: string; people: Person[] };
type Letter = {
  id: string;
  subject: string;
  heading: string;
  body: string;
  cta_label: string;
  cta_url: string;
  status: "draft" | "sending" | "sent";
  created_at: string;
  queued_at: string | null;
  finished_at: string | null;
  sent: number;
  failed: number;
  pending: number;
};
type Overview = {
  configured: boolean;
  today: { sent: number; limit: number };
  audience: number;
  reminders: number;
  features: Feature[];
  newsletters: Letter[];
};
type SendResult = { sent: number; failed: number; left: number; queued?: number };

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const when = (iso: string | null) => (iso ? day.format(new Date(iso)) : "");
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const EMPTY: NewsletterDraft = { subject: "", heading: "", body: "", ctaLabel: "", ctaUrl: "" };

function Card({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-4 rounded-card border border-line bg-card p-5 lg:p-7", className)}>
      <h2 className="text-[22px] font-black tracking-[-0.035em] lg:text-[26px]">{title}</h2>
      {children}
    </section>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="text-[14px] leading-[1.5] font-bold">
      {children}
    </p>
  );
}

function Waitlist({ f, onChanged }: { f: Feature; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const waiting = f.people.filter((p) => !p.notified);

  async function sendNow() {
    setBusy(true);
    setNote(null);
    try {
      const r = (await call("/api/admin/emails", { method: "POST", body: JSON.stringify({ feature: f.id }) })) as SendResult;
      setNote(
        r.left > 0
          ? `Sent ${plural(r.sent, "email")}. ${r.left} still waiting: they'll go with tomorrow's allowance.`
          : `Sent ${plural(r.sent, "email")}.${r.failed ? ` ${r.failed} didn't go through.` : ""}`,
      );
      onChanged();
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(email: string) {
    try {
      await call("/api/admin/emails", { method: "DELETE", body: JSON.stringify({ email, feature: f.id }) });
      onChanged();
    } catch (e) {
      setNote((e as Error).message);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(f.people.map((p) => p.email).join(", "));
      setNote("Emails copied.");
    } catch {
      setNote("Couldn't copy. Select them below instead.");
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-tile border border-line p-4 lg:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[18px] font-extrabold tracking-[-0.02em]">{f.name}</h3>
        <p className="text-[14px] font-semibold text-muted">
          {plural(waiting.length, "person", "people")} waiting, {f.people.length - waiting.length} emailed
        </p>
      </div>
      <p className="text-[14px] leading-[1.5] font-medium text-muted">
        {f.open
          ? "It's open. Anyone still waiting gets the \"it's open\" email with the next morning's send, or now if you press the button."
          : `Opens ${f.opensPhrase}. The "it's open" email goes out on its own that morning.`}
      </p>
      {f.people.length > 0 && (
        <ul className="flex max-h-[320px] flex-col divide-y divide-line overflow-y-auto rounded-[16px] border border-line">
          {f.people.map((p) => (
            <li key={p.email} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5">
              <span className="min-w-0 text-[14px] font-bold break-all">{p.email}</span>
              <span className="flex items-center gap-3 text-[13px] font-semibold text-muted">
                {p.notified ? `Emailed ${when(p.notified)}` : `Joined ${when(p.joined)}`}
                <TwoTap label="Remove" confirm="Tap to remove" onConfirm={() => void remove(p.email)} size="sm" />
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        {f.open && waiting.length > 0 && (
          <Button variant="blue" size="md" onClick={sendNow} disabled={busy}>
            {busy ? "Sending…" : `Send the "it's open" email to ${plural(waiting.length, "person", "people")}`}
          </Button>
        )}
        {f.people.length > 0 && (
          <Button variant="outline" size="md" onClick={copy}>
            Copy all emails
          </Button>
        )}
      </div>
      {note && <Notice>{note}</Notice>}
    </div>
  );
}

function Composer({ audience, editing, onSaved, onDone }: { audience: number; editing: Letter | null; onSaved: () => void; onDone: (note: string) => void }) {
  const [id, setId] = useState<string | null>(editing?.id ?? null);
  const [draft, setDraft] = useState<NewsletterDraft>(
    editing ? { subject: editing.subject, heading: editing.heading, body: editing.body, ctaLabel: editing.cta_label, ctaUrl: editing.cta_url } : EMPTY,
  );
  const [busy, setBusy] = useState<null | "save" | "test" | "send">(null);
  const [note, setNote] = useState<string | null>(null);
  const preview = useMemo(
    () => emailHtml(newsletterLayout({ ...draft, subject: draft.subject || "Your subject", body: draft.body || "Your message shows up here." }, "#")),
    [draft],
  );
  const set = (k: keyof NewsletterDraft) => (e: { target: { value: string } }) => setDraft((d) => ({ ...d, [k]: e.target.value }));
  const ready = draft.subject.trim() && draft.body.trim();

  async function save(): Promise<string | null> {
    const row = (await call("/api/admin/newsletters", { method: "POST", body: JSON.stringify({ id, ...draft }) })) as { id: string };
    setId(row.id);
    onSaved();
    return row.id;
  }

  async function run(kind: "save" | "test" | "send") {
    setBusy(kind);
    setNote(null);
    try {
      const saved = await save();
      if (kind === "save") setNote("Saved as a draft.");
      if (kind === "test") {
        const r = (await call("/api/admin/newsletters/send", { method: "POST", body: JSON.stringify({ id: saved, test: true }) })) as { test: string };
        setNote(`Test sent to ${r.test}. Check how it looks, then send it to everyone.`);
      }
      if (kind === "send") {
        const r = (await call("/api/admin/newsletters/send", { method: "POST", body: JSON.stringify({ id: saved }) })) as SendResult;
        onSaved();
        onDone(
          r.left > 0 ? `Sent to ${plural(r.sent, "person", "people")}. The other ${r.left} go out over the next mornings.` : `Sent to ${plural(r.sent, "person", "people")}.`,
        );
        return;
      }
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Label>
          Subject
          <Input value={draft.subject} onChange={set("subject")} maxLength={150} placeholder="What's new at Proudly Peculiar" />
        </Label>
        <Label>
          Big title (optional)
          <Input value={draft.heading} onChange={set("heading")} maxLength={150} placeholder="Uses the subject if left empty" />
        </Label>
        <Label>
          Message
          <Textarea value={draft.body} onChange={set("body")} rows={10} maxLength={10000} placeholder="Leave an empty line between paragraphs." />
        </Label>
        <div className="grid gap-4 sm:grid-cols-2">
          <Label>
            Button words (optional)
            <Input value={draft.ctaLabel} onChange={set("ctaLabel")} maxLength={60} placeholder="Open your jar" />
          </Label>
          <Label>
            Button link
            <Input value={draft.ctaUrl} onChange={set("ctaUrl")} maxLength={500} placeholder="/jar or https://…" />
          </Label>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="md" onClick={() => void run("save")} disabled={!ready || busy !== null}>
            {busy === "save" ? "Saving…" : "Save draft"}
          </Button>
          <Button variant="outline" size="md" onClick={() => void run("test")} disabled={!ready || busy !== null}>
            {busy === "test" ? "Sending…" : "Send a test to me"}
          </Button>
          <TwoTap
            label={`Send to ${plural(audience, "person", "people")}`}
            confirm="Tap again to send"
            onConfirm={() => void run("send")}
            variant="blue"
            armedVariant="ink"
            size="md"
            disabled={!ready || busy !== null || audience === 0}
          />
        </div>
        {note && <Notice>{note}</Notice>}
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">Preview</p>
        <iframe title="Newsletter preview" srcDoc={preview} sandbox="" className="h-[560px] w-full rounded-[20px] border border-line bg-page" />
      </div>
    </div>
  );
}

function Letters({ letters, onEdit, onChanged }: { letters: Letter[]; onEdit: (l: Letter) => void; onChanged: () => void }) {
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function more(l: Letter) {
    setBusy(l.id);
    setNote(null);
    try {
      const r = (await call("/api/admin/newsletters/send", { method: "POST", body: JSON.stringify({ id: l.id }) })) as SendResult;
      setNote(r.left > 0 ? `Sent ${r.sent} more. ${r.left} still waiting for tomorrow.` : `Sent ${r.sent} more. That's everyone.`);
      onChanged();
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function remove(l: Letter) {
    try {
      await call("/api/admin/newsletters", { method: "DELETE", body: JSON.stringify({ id: l.id }) });
      onChanged();
    } catch (e) {
      setNote((e as Error).message);
    }
  }

  if (!letters.length) return <p className="text-[15px] font-medium text-muted">Nothing sent yet.</p>;
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col divide-y divide-line rounded-[16px] border border-line">
        {letters.map((l) => {
          const total = l.sent + l.failed + l.pending;
          return (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="text-[15px] font-extrabold break-words">{l.subject}</p>
                <p className="text-[13px] font-semibold text-muted">
                  {l.status === "draft" && `Draft, saved ${when(l.created_at)}`}
                  {l.status === "sending" && `Sending: ${l.sent} of ${total} sent, ${l.pending} waiting for the next mornings`}
                  {l.status === "sent" && `Sent to ${plural(l.sent, "person", "people")} on ${when(l.finished_at)}${l.failed ? `, ${l.failed} didn't go through` : ""}`}
                </p>
              </div>
              <div className="flex gap-2">
                {l.status === "draft" && (
                  <>
                    <Button variant="outline" size="sm" onClick={() => onEdit(l)}>
                      Edit
                    </Button>
                    <TwoTap label="Delete" confirm="Tap to delete" onConfirm={() => void remove(l)} size="sm" />
                  </>
                )}
                {l.status === "sending" && l.pending > 0 && (
                  <Button variant="outline" size="sm" onClick={() => void more(l)} disabled={busy === l.id}>
                    {busy === l.id ? "Sending…" : "Send more now"}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {note && <Notice>{note}</Notice>}
    </div>
  );
}

export function EmailsAdmin() {
  const { data, error, stale, reload } = useAdminData<Overview>("/api/admin/emails");
  const [editing, setEditing] = useState<{ letter: Letter | null; n: number }>({ letter: null, n: 0 });
  const [flash, setFlash] = useState<string | null>(null);

  return (
    <section className={cn("flex flex-col gap-6 pt-6 pb-16 lg:pt-8", stale && "opacity-80")}>
      <div className="flex flex-col gap-3">
        <h1 className="display text-[40px] sm:text-[52px] lg:text-[64px]">Emails</h1>
        {data && (
          <p className="max-w-[70ch] text-[15px] leading-[1.55] font-medium text-muted">
            Today: {data.today.sent} of {data.today.limit} emails used. Sign-in codes go out through the same account, so the site keeps some room for
            them. Anything over the limit waits for the next morning.
          </p>
        )}
        {data && !data.configured && <Notice>Email isn&apos;t set up on this server, so nothing will send.</Notice>}
      </div>
      {error && <Notice>{error}</Notice>}
      {!data && !error && <p className="text-[15px] font-semibold text-muted">Loading…</p>}

      {data && (
        <>
          <Card title="Newsletter">
            <p className="text-[15px] leading-[1.55] font-medium text-muted">
              Goes to everyone with an account who hasn&apos;t unsubscribed: {plural(data.audience, "person", "people")} right now. Every email has an
              unsubscribe link.
            </p>
            <Composer
              key={`${editing.letter?.id ?? "new"}:${editing.n}`}
              audience={data.audience}
              editing={editing.letter}
              onSaved={reload}
              onDone={(note) => {
                setFlash(note);
                setEditing((e) => ({ letter: null, n: e.n + 1 }));
              }}
            />
            {flash && <Notice>{flash}</Notice>}
          </Card>

          <Card title="Sent and drafts">
            <Letters
              letters={data.newsletters}
              onEdit={(l) => {
                setFlash(null);
                setEditing((e) => ({ letter: l, n: e.n + 1 }));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onChanged={reload}
            />
          </Card>

          <Card title="Notify me">
            <div className="grid gap-4 xl:grid-cols-2">
              {data.features.map((f) => (
                <Waitlist key={f.id} f={f} onChanged={reload} />
              ))}
            </div>
          </Card>

          <Card title="Weekly jar nudge">
            <p className="text-[15px] leading-[1.55] font-medium text-muted">
              {plural(data.reminders, "person has", "people have")} it turned on. It goes out on its own each morning to anyone who hasn&apos;t written
              a note for a week.
            </p>
          </Card>
        </>
      )}
    </section>
  );
}
