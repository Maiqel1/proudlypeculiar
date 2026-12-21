"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { Close, Plus } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/Sheet";
import { SignInSheet } from "@/features/auth/SignInSheet";
import { useSession } from "@/features/auth/session";
import { syncDrafts } from "@/features/auth/sync";
import { noteDate } from "@/features/jar/model";
import { cn } from "@/lib/cn";
import { pop } from "@/lib/motion";
import { PAPER } from "@/lib/palette";
import { signedUrls } from "@/lib/storage";
import { DATE_BODY_MAX, DATE_CATEGORIES, DATE_PHOTO_MAX, type DateLog } from "./model";
import { listDates, removeDate, saveLog } from "./store";

function Rating({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn("flex gap-1.5", className)} role="img" aria-label={`Rated ${value} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={cn("h-2 w-[34px] rounded-[4px]", n <= value ? "bg-accent" : "bg-line")} />
      ))}
    </div>
  );
}

function Polaroid({ src, rotate, className, children }: { src?: string; rotate: number; className?: string; children?: ReactNode }) {
  return (
    <div
      className={cn("relative bg-white px-[7px] pt-[7px] pb-6 shadow-[0_10px_22px_rgba(11,16,38,.16)]", className)}
      style={{ rotate: `${rotate}deg` }}
    >
      <div className="grid aspect-[4/3] w-full place-items-center overflow-hidden bg-haze text-[12px] font-bold text-muted">
        {src ? <img src={src} alt="" className="size-full object-cover" /> : null}
        {children}
      </div>
    </div>
  );
}

function usePhotoLinks(paths: string[]) {
  const key = paths.join("|");
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    const list = key ? key.split("|") : [];
    if (!list.length) return;
    let alive = true;
    signedUrls("dates", list)
      .then((u) => alive && setUrls((cur) => ({ ...cur, ...u })))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [key]);
  return urls;
}

type LogFormProps = { log: DateLog; urls: Record<string, string>; userId: string; onSaved: (log: DateLog) => void };

function LogForm({ log, urls, userId, onSaved }: LogFormProps) {
  const [body, setBody] = useState(log.body ?? "");
  const [rating, setRating] = useState<number | null>(log.rating);
  const [keep, setKeep] = useState<string[]>(log.photos);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p)), [previews]);
  const slots = [
    ...keep.map((p) => ({ kind: "keep" as const, id: p, src: urls[p] })),
    ...files.map((f, i) => ({ kind: "file" as const, id: `f${i}`, src: previews[i] })),
  ];
  const room = DATE_PHOTO_MAX - slots.length;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      onSaved(await saveLog(log, { body: body.trim(), rating, keep, files }, userId));
    } catch {
      setError("That didn't save. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex gap-4">
        {slots.map((s, i) => (
          <div key={s.id} className="relative w-[46%]">
            <Polaroid src={s.src} rotate={i ? 5 : -4} />
            <button
              type="button"
              aria-label="Remove photo"
              onClick={() =>
                s.kind === "keep" ? setKeep((k) => k.filter((p) => p !== s.id)) : setFiles((f) => f.filter((_, j) => `f${j}` !== s.id))
              }
              className="absolute -top-3 -right-3 grid size-11 place-items-center rounded-full bg-ink text-white"
            >
              <Close size={18} />
            </button>
          </div>
        ))}
        {room > 0 && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="grid aspect-[4/3.6] w-[46%] place-items-center rounded-[6px] border-[1.5px] border-dashed border-line-strong bg-page text-[13px] font-bold text-muted"
          >
            <span className="flex flex-col items-center gap-1">
              <Plus size={20} strokeWidth={2} />
              Add a photo
            </span>
          </button>
        )}
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []).slice(0, room);
            e.target.value = "";
            setFiles((f) => [...f, ...picked]);
          }}
        />
      </div>
      <label className="flex flex-col gap-1.5 text-[11px] font-bold tracking-[0.14em] text-muted uppercase">
        How was it?
        <Textarea
          rows={4}
          maxLength={DATE_BODY_MAX}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="A few lines are enough."
        />
      </label>
      <fieldset>
        <legend className="mb-2 text-[11px] font-bold tracking-[0.14em] text-muted uppercase">Rate it</legend>
        <div className="flex gap-1.5" role="radiogroup" aria-label="Rating out of 5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} of 5`}
              onClick={() => setRating(n)}
              className="grid h-11 flex-1 place-items-center"
            >
              <span
                className={cn("h-2.5 w-full rounded-[5px] transition-colors", rating !== null && n <= rating ? "bg-accent" : "bg-line")}
              />
            </button>
          ))}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="text-[13px] font-bold">
          {error}
        </p>
      )}
      <Button type="submit" variant="blue" block disabled={busy}>
        {busy ? "Saving…" : "Save it"}
      </Button>
    </form>
  );
}

export function DatesLog() {
  const session = useSession();
  const userId = session.status === "in" ? session.user.id : null;
  const [dates, setDates] = useState<DateLog[] | null>(null);
  const [open, setOpen] = useState<{ log: DateLog; mode: "view" | "edit" } | null>(null);
  const [signIn, setSignIn] = useState(false);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (session.status === "loading") return;
    let alive = true;
    (async () => {
      if (userId) await syncDrafts(userId);
      const list = await listDates(Boolean(userId)).catch(() => []);
      if (alive) setDates(list);
    })();
    return () => {
      alive = false;
    };
  }, [session.status, userId]);

  const upcoming = (dates ?? []).filter((d) => !d.loggedAt);
  const past = (dates ?? []).filter((d) => d.loggedAt);
  const urls = usePhotoLinks(open ? open.log.photos : []);

  function startLog(log: DateLog) {
    if (!userId || log.local) {
      setSignIn(true);
      return;
    }
    setOpen({ log, mode: "edit" });
  }

  function replace(log: DateLog) {
    setDates((cur) => (cur ?? []).map((d) => (d.id === log.id ? log : d)));
    setOpen({ log, mode: "view" });
  }

  async function remove(log: DateLog) {
    if (!confirm) {
      setConfirm(true);
      return;
    }
    setConfirm(false);
    await removeDate(log).catch(() => undefined);
    setDates((cur) => (cur ?? []).filter((d) => d.id !== log.id));
    setOpen(null);
  }

  return (
    <>
      <h1 className="display mt-2 text-[40px] sm:text-[52px] lg:text-[76px]">Your dates</h1>

      {dates !== null && dates.length === 0 && (
        <div className="mt-6 rounded-tile border border-dashed border-line-strong bg-card p-6 text-center lg:max-w-[640px]">
          <p className="text-[15px] font-bold">No dates yet.</p>
          <p className="mt-1 text-[13px] font-medium text-muted">Shake the jar for your first one.</p>
          <ButtonLink href="/dates" variant="ink" size="md" className="mt-4">
            Shake the jar
          </ButtonLink>
        </div>
      )}

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-12">
        {upcoming.length > 0 && (
          <section>
            <p className="eyebrow mt-6 mb-2.5 text-muted lg:mt-10">COMING UP</p>
            <ul className="flex flex-col gap-2">
              {upcoming.map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between gap-3 rounded-[14px] border border-l-4 border-line bg-card py-3 pr-2 pl-4"
                  style={{ borderLeftColor: PAPER[DATE_CATEGORIES[d.category].color] }}
                >
                  <span className="min-w-0">
                    <span className="block text-[14px] leading-snug font-bold">{d.idea}</span>
                    <span className="text-[11px] font-bold tracking-[0.1em] text-muted">PICKED {noteDate(d.acceptedAt)}</span>
                  </span>
                  <Button variant="ink" size="sm" onClick={() => startLog(d)}>
                    Log it
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {past.length > 0 && (
          <section>
            <p className="eyebrow mt-6 mb-2.5 text-muted lg:mt-10">PAST DATES</p>
            <ul className="flex flex-col gap-2">
              <AnimatePresence initial={false}>
                {past.map((d) => (
                  <motion.li
                    key={d.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={pop}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setConfirm(false);
                        setOpen({ log: d, mode: "view" });
                      }}
                      className="flex min-h-12 w-full items-center justify-between gap-3 rounded-[14px] border border-l-4 border-line bg-card px-4 py-2.5 text-left text-[14px] font-bold"
                      style={{ borderLeftColor: PAPER[DATE_CATEGORIES[d.category].color] }}
                    >
                      <span className="min-w-0 truncate">{d.idea}</span>
                      <span className="shrink-0 text-[11px] tracking-[0.1em] text-muted">{noteDate(d.loggedAt ?? d.acceptedAt)}</span>
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </section>
        )}
      </div>

      <div className="mt-auto pt-10 pb-[max(24px,env(safe-area-inset-bottom))] lg:max-w-[460px]">
        <ButtonLink href="/dates" variant="ink" size="lg" block>
          Shake for another date
        </ButtonLink>
      </div>

      <Sheet
        open={open !== null}
        onOpenChange={(o) => !o && setOpen(null)}
        title={open?.mode === "edit" ? "How was it?" : (open?.log.idea ?? "")}
        description={
          open ? `${DATE_CATEGORIES[open.log.category].label}, ${noteDate(open.log.loggedAt ?? open.log.acceptedAt, true)}` : undefined
        }
      >
        {open?.mode === "edit" && userId ? (
          <LogForm key={open.log.id} log={open.log} urls={urls} userId={userId} onSaved={replace} />
        ) : open ? (
          <div className="flex flex-col gap-4">
            {open.log.photos.length > 0 && (
              <div className="relative flex gap-4 py-2">
                {open.log.photos.map((p, i) => (
                  <Polaroid key={p} src={urls[p]} rotate={i ? 6 : -5} className={cn("w-[48%]", i > 0 && "mt-5")} />
                ))}
              </div>
            )}
            {open.log.body && <p className="text-[15px] leading-relaxed font-medium whitespace-pre-line">{open.log.body}</p>}
            {open.log.rating && <Rating value={open.log.rating} />}
            <div className="mt-2 flex gap-2">
              <Button variant="ink" size="md" className="flex-1" onClick={() => startLog(open.log)}>
                Edit
              </Button>
              <Button variant="outline" size="md" className="flex-1" onClick={() => void remove(open.log)}>
                {confirm ? "Tap again to delete" : "Delete"}
              </Button>
            </div>
          </div>
        ) : null}
      </Sheet>

      <SignInSheet
        open={signIn}
        onOpenChange={setSignIn}
        title="Sign in to log it"
        reason="Logging a date saves your photos and words to your account, so they're safe on any phone."
      />
    </>
  );
}
