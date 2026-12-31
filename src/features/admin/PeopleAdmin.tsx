"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Field";
import { cn } from "@/lib/cn";
import { FEATURES, type FeatureId } from "@/lib/launch";
import { call } from "./call";
import { useAdminData } from "./useAdminData";

type Person = {
  id: string;
  email: string;
  joined: string;
  last_sign_in: string | null;
  providers: (string | null)[] | null;
  name: string | null;
  reminders: boolean;
  newsletter: boolean;
  counts: Record<"boards" | "notes" | "photos" | "date_logs" | "own_ideas" | "issues" | "help", number>;
};
type Found = {
  email: string;
  person: Person | null;
  waitlist: { feature: string; created_at: string; notified_at: string | null }[];
  help: number;
  isAdmin: boolean;
};

const long = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const on = (iso: string | null) => (iso ? long.format(new Date(iso)) : "Never");
const featureName = (id: string) => FEATURES[id as FeatureId]?.name ?? id;
const PROVIDERS: Record<string, string> = { google: "Google", email: "Email code" };

const COUNTS: { key: keyof Person["counts"]; label: string }[] = [
  { key: "boards", label: "Boards" },
  { key: "photos", label: "Board photos" },
  { key: "notes", label: "Jar notes" },
  { key: "date_logs", label: "Dates logged" },
  { key: "own_ideas", label: "Own date ideas" },
  { key: "issues", label: "Cover Stories" },
];

function Switch({ label, hint, checked, busy, onChange }: { label: string; hint: string; checked: boolean; busy: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className={cn("flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-tile border border-line bg-page px-4 py-3", busy && "opacity-70")}>
      <span className="text-[14px] leading-snug font-bold">
        {label}
        <span className="block text-[12px] font-medium text-muted">{hint}</span>
      </span>
      <input type="checkbox" role="switch" checked={checked} disabled={busy} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden="true"
        className="relative h-7 w-12 shrink-0 rounded-full bg-line transition-colors peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform after:duration-200 after:ease-spring peer-checked:after:translate-x-5"
      />
    </label>
  );
}

function DeleteAccount({ person, isAdmin, onGone }: { person: Person; isAdmin: boolean; onGone: (msg: string) => void }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const matches = typed.trim().toLowerCase() === person.email.toLowerCase();

  if (isAdmin) return <p className="text-[13px] font-semibold text-muted">This is an admin account, so it can&apos;t be deleted here.</p>;
  if (!open)
    return (
      <Button variant="link" size="sm" className="self-start" onClick={() => setOpen(true)}>
        Delete this account
      </Button>
    );

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      const res = (await call("/api/admin/people", { method: "DELETE", body: JSON.stringify({ id: person.id, email: typed.trim() }) })) as { files: number };
      onGone(`${person.email} is deleted, with ${res.files} ${res.files === 1 ? "file" : "files"}. Their boards, notes and dates are gone too.`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-tile border border-line bg-page p-4">
      <p className="text-[14px] leading-[1.55] font-semibold">
        This removes the account and everything in it: boards, photos, jar notes and dates. It can&apos;t be undone. Type their email to confirm.
      </p>
      <Label>
        Their email
        <Input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} placeholder={person.email} />
      </Label>
      <div className="flex flex-wrap gap-2">
        <Button variant="ink" size="md" onClick={remove} disabled={!matches || busy}>
          {busy ? "Deleting…" : "Delete for good"}
        </Button>
        <Button
          variant="outline"
          size="md"
          onClick={() => {
            setOpen(false);
            setTyped("");
            setError(null);
          }}
        >
          Keep it
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-[14px] font-bold">
          {error}
        </p>
      )}
    </div>
  );
}

function Result({ found, update, onGone }: { found: Found; update: (fn: (d: Found) => Found) => void; onGone: (msg: string) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const p = found.person;

  async function toggle(field: "reminders" | "newsletter", value: boolean) {
    if (!p) return;
    setBusy(field);
    setError(null);
    try {
      await call("/api/admin/people", { method: "PATCH", body: JSON.stringify({ id: p.id, [field]: value }) });
      update((d) => (d.person ? { ...d, person: { ...d.person, [field]: value } } : d));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const waitlist = found.waitlist.length > 0 && (
    <div className="flex flex-col gap-2">
      <h3 className="text-[15px] font-extrabold">Asked to be told when it opens</h3>
      <ul className="flex flex-col gap-1 text-[14px] font-medium text-muted">
        {found.waitlist.map((w) => (
          <li key={w.feature}>
            {featureName(w.feature)}, since {on(w.created_at)}
            {w.notified_at ? `. Emailed ${on(w.notified_at)}.` : "."}
          </li>
        ))}
      </ul>
    </div>
  );

  const help = found.help > 0 && (
    <Link href="/admin/help" className="inline-flex min-h-11 items-center self-start text-[14px] font-bold text-accent">
      {found.help === 1 ? "1 message in the help inbox" : `${found.help} messages in the help inbox`}
    </Link>
  );

  if (!p)
    return (
      <div className="flex flex-col gap-4 rounded-card border border-line bg-card p-5 lg:p-7">
        <p className="text-[17px] font-extrabold break-all">No account with {found.email}</p>
        <p className="text-[14px] font-medium text-muted">They may have used another email, or never finished signing in.</p>
        {waitlist}
        {help}
      </div>
    );

  const providers = (p.providers ?? []).filter((x): x is string => !!x).map((x) => PROVIDERS[x] ?? x);

  return (
    <div className="flex flex-col gap-5 rounded-card border border-line bg-card p-5 lg:p-7">
      <div className="flex flex-col gap-1">
        <a href={`mailto:${p.email}`} className="text-[20px] font-extrabold break-all underline-offset-4 hover:underline">
          {p.email}
        </a>
        {p.name && <p className="text-[15px] font-semibold">{p.name}</p>}
        <p className="text-[13px] leading-[1.6] font-semibold text-muted">
          Joined {on(p.joined)}. Last signed in {p.last_sign_in ? `on ${on(p.last_sign_in)}` : "never"}.{providers.length > 0 && ` Signs in with ${providers.join(" and ")}.`}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {COUNTS.map((c) => (
          <div key={c.key} className="rounded-tile border border-line bg-page px-4 py-3">
            <dt className="text-[12px] font-bold text-muted">{c.label}</dt>
            <dd className="text-[26px] leading-none font-black tracking-[-0.04em] tabular-nums">{p.counts[c.key] ?? 0}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-2 sm:grid-cols-2">
        <Switch label="Newsletter" hint="Emails you send from the Emails tab." checked={p.newsletter} busy={busy === "newsletter"} onChange={(v) => void toggle("newsletter", v)} />
        <Switch label="Weekly jar nudge" hint="Only when they haven't written for a week." checked={p.reminders} busy={busy === "reminders"} onChange={(v) => void toggle("reminders", v)} />
      </div>
      {error && (
        <p role="alert" className="text-[14px] font-bold">
          {error}
        </p>
      )}

      {waitlist}
      {help}

      <DeleteAccount key={p.id} person={p} isAdmin={found.isAdmin} onGone={onGone} />
    </div>
  );
}

export function PeopleAdmin() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const asked = (params.get("email") ?? "").trim().toLowerCase();
  const [typed, setTyped] = useState(asked);
  const [gone, setGone] = useState<{ email: string; msg: string } | null>(null);
  const { data, error, stale, update } = useAdminData<Found>(asked ? `/api/admin/people?email=${encodeURIComponent(asked)}` : null);
  const shown = gone?.email === asked ? null : data;

  function search(e: FormEvent) {
    e.preventDefault();
    const email = typed.trim().toLowerCase();
    if (!email) return;
    setGone(null);
    router.replace(`${pathname}?email=${encodeURIComponent(email)}`, { scroll: false });
  }

  return (
    <section className={cn("flex flex-col gap-6 pt-6 pb-16 lg:pt-8", stale && "opacity-80")}>
      <div className="flex flex-col gap-3">
        <h1 className="display text-[40px] sm:text-[52px] lg:text-[64px]">Find a person</h1>
        <p className="max-w-[64ch] text-[15px] leading-[1.55] font-medium text-muted">
          Look someone up by email when they need a hand. You see what they&apos;ve made as numbers only, never their notes, photos or ideas.
        </p>
      </div>

      <form onSubmit={search} className="flex flex-col gap-2 sm:flex-row sm:items-end lg:max-w-[640px]">
        <Label className="flex-1">
          Email
          <Input type="email" inputMode="email" autoComplete="off" spellCheck={false} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="name@example.com" required />
        </Label>
        <Button type="submit" variant="blue" size="md" className="min-h-12">
          Look up
        </Button>
      </form>

      {gone && gone.email === asked && (
        <p role="status" className="text-[15px] font-bold">
          {gone.msg}
        </p>
      )}
      {error && (
        <p role="alert" className="text-[15px] font-bold">
          {error}
        </p>
      )}
      {asked && !shown && !error && !gone && <p className="text-[15px] font-semibold text-muted">Looking…</p>}
      {shown && shown.email === asked && <Result found={shown} update={update} onGone={(msg) => setGone({ email: asked, msg })} />}
    </section>
  );
}
