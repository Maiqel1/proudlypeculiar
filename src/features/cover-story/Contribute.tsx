"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Turnstile, turnstileEnabled } from "@/components/Turnstile";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select, Textarea } from "@/components/ui/Field";
import { Close, Plus } from "@/components/ui/icons";
import { Stamp } from "@/components/ui/Stamp";
import { cn } from "@/lib/cn";
import { uid } from "@/lib/id";
import { prepareImage } from "@/lib/images";
import { pop, settle } from "@/lib/motion";
import { LETTER_MAX, NAME_MAX, PHOTOS_MAX, writingFor, type Occasion } from "./model";

type Invite = {
  honoree: string;
  occasion: Occasion;
  sections: { id: string; name: string }[];
  closed: boolean;
  full: boolean;
};

type Picked = { id: string; blob: Blob; url: string };

type State = { status: "loading" } | { status: "missing"; message: string } | { status: "ready"; invite: Invite };

const draftKey = (token: string) => `pp:cs:letter:${token}`;

function readDraft(token: string): { name: string; letter: string } {
  if (typeof window === "undefined") return { name: "", letter: "" };
  try {
    const saved = JSON.parse(window.localStorage.getItem(draftKey(token)) ?? "null") as { name?: string; letter?: string } | null;
    return { name: saved?.name ?? "", letter: saved?.letter ?? "" };
  } catch {
    return { name: "", letter: "" };
  }
}

export function CoverMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid h-[58px] w-11 shrink-0 -rotate-5 place-items-center rounded-[4px] bg-ink text-[11px] font-black tracking-[-0.03em] text-white shadow-[0_6px_14px_rgba(59,91,255,.4)]",
        className,
      )}
    >
      CS
    </span>
  );
}

export function Contribute({ token }: { token: string }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [name, setName] = useState(() => readDraft(token).name);
  const [letter, setLetter] = useState(() => readDraft(token).letter);
  const [section, setSection] = useState("");
  const [photos, setPhotos] = useState<Picked[]>([]);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [captchaKey, setCaptchaKey] = useState(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const photosRef = useRef(photos);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/cover-story/invite?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as Partial<Invite> & { error?: string };
        if (cancelled) return;
        if (!res.ok) setState({ status: "missing", message: data.error ?? "This invite link doesn't work." });
        else setState({ status: "ready", invite: data as Invite });
      })
      .catch(() => !cancelled && setState({ status: "missing", message: "No connection. Check your data and reload." }));
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (sent) return;
    const t = window.setTimeout(() => {
      if (name || letter) window.localStorage.setItem(draftKey(token), JSON.stringify({ name, letter }));
    }, 400);
    return () => window.clearTimeout(t);
  }, [name, letter, token, sent]);

  useEffect(() => {
    photosRef.current = photos;
  });

  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    setPreparing(true);
    const room = PHOTOS_MAX - photos.length;
    const picked: Picked[] = [];
    for (const f of Array.from(files).slice(0, room)) {
      try {
        const { blob } = await prepareImage(f, 1400, 0.8);
        picked.push({ id: uid(), blob, url: URL.createObjectURL(blob) });
      } catch {
        setError("One of those photos didn't open. Try another.");
      }
    }
    setPhotos((cur) => [...cur, ...picked].slice(0, PHOTOS_MAX));
    setPreparing(false);
    if (files.length > room) setError("Up to 3 photos. We kept the first ones.");
  }

  function dropPhoto(id: string) {
    setPhotos((cur) => {
      const gone = cur.find((p) => p.id === id);
      if (gone) URL.revokeObjectURL(gone.url);
      return cur.filter((p) => p.id !== id);
    });
  }

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !letter.trim()) {
      setError("Add your name and a letter first.");
      return;
    }
    setBusy(true);
    setError(null);
    const body = new FormData();
    body.set("token", token);
    body.set("name", name.trim());
    body.set("letter", letter.trim());
    if (section) body.set("section", section);
    if (captcha) body.set("turnstile", captcha);
    photos.forEach((p, i) => body.append("photos", p.blob, `photo-${i}`));
    try {
      const res = await fetch("/api/cover-story/submit", { method: "POST", body });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "That didn't send. Try again.");
        setCaptcha(null);
        setCaptchaKey((k) => k + 1);
        return;
      }
      window.localStorage.removeItem(draftKey(token));
      setSent(true);
    } catch {
      setError("No connection. Your letter is still here, try again.");
    } finally {
      setBusy(false);
    }
  }

  function another() {
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setSent(false);
    setLetter("");
    setPhotos([]);
    setSection("");
    setCaptcha(null);
    setCaptchaKey((k) => k + 1);
  }

  if (state.status === "loading") {
    return (
      <div className="flex flex-1 flex-col gap-4 px-6 pt-6" aria-busy="true">
        <div className="h-14 w-2/3 animate-pulse rounded-[14px] bg-page" />
        <div className="h-12 animate-pulse rounded-[14px] bg-page" />
        <div className="h-48 animate-pulse rounded-[14px] bg-page" />
      </div>
    );
  }

  if (state.status === "missing") {
    return (
      <div className="flex flex-1 flex-col items-start gap-3 px-6 pt-10">
        <CoverMark />
        <h1 className="display mt-3 text-[34px]">{state.message}</h1>
        <p className="text-[15px] font-medium text-muted">Ask whoever sent it for a fresh link.</p>
      </div>
    );
  }

  const { invite } = state;
  const header = (
    <div className="flex items-center gap-3">
      <CoverMark />
      <div>
        <span className="block text-[11px] font-bold tracking-[0.14em] text-muted">YOU&apos;RE WRITING FOR</span>
        <span className="text-[20px] font-black tracking-[-0.04em]">{writingFor(invite)}</span>
      </div>
    </div>
  );

  if (invite.closed || invite.full) {
    return (
      <div className="flex flex-1 flex-col gap-4 px-6 pt-6">
        {header}
        <h1 className="display mt-6 text-[34px]">{invite.closed ? "This one has gone to print." : "This issue is full."}</h1>
        <p className="text-[15px] font-medium text-muted">
          {invite.closed
            ? "The letters are in and the magazine is out. Ask the organiser for the link to read it."
            : "It has all the letters it can hold. Thank you for wanting to write."}
        </p>
      </div>
    );
  }

  if (sent) {
    return (
      <div className="flex flex-1 flex-col items-center px-6 pt-8 text-center">
        <div className="relative h-[220px] w-[220px]" aria-hidden="true">
          <motion.div
            className="absolute top-0 left-1/2 h-[120px] w-[96px] -translate-x-1/2 rounded-[6px] border border-line bg-white p-3 shadow-print"
            initial={{ y: -40, rotate: -8, opacity: 0 }}
            animate={{ y: 70, rotate: 3, opacity: 1 }}
            transition={settle}
          >
            <span className="block h-1.5 w-3/4 rounded-full bg-line" />
            <span className="mt-2 block h-1.5 w-full rounded-full bg-line" />
            <span className="mt-2 block h-1.5 w-5/6 rounded-full bg-line" />
            <span className="mt-2 block h-1.5 w-2/3 rounded-full bg-line" />
          </motion.div>
          <div className="absolute inset-x-4 bottom-4 h-[70px] rounded-[14px] bg-ink shadow-[0_18px_30px_rgba(11,16,38,.25)]">
            <span className="absolute inset-x-5 top-3 h-2 rounded-full bg-white/15" />
          </div>
        </div>
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...pop, delay: 0.5 }}>
          <Stamp>In the press tray</Stamp>
        </motion.div>
        <h1 className="display mt-5 text-[34px]">Sent. Thank you.</h1>
        <p className="mt-3 max-w-[34ch] text-[15px] font-medium text-muted">
          The organiser lays out the pages. Your letter goes in when they put the issue together.
        </p>
        <Button variant="link" size="md" className="mt-4" onClick={another}>
          Write another
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={send} className="flex flex-1 flex-col gap-4 px-6 pt-4 pb-[max(24px,env(safe-area-inset-bottom))]">
      {header}
      <Label>
        YOUR NAME
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={NAME_MAX}
          autoComplete="given-name"
          placeholder="Tobi"
          required
        />
      </Label>
      <Label>
        <span className="flex justify-between">
          YOUR LETTER
          <span className="tracking-normal tabular-nums">
            {letter.length}/{LETTER_MAX}
          </span>
        </span>
        <Textarea
          value={letter}
          onChange={(e) => setLetter(e.target.value)}
          maxLength={LETTER_MAX}
          rows={8}
          required
          placeholder={`${invite.honoree.split(/\s+/)[0]}, you were the first person to…`}
          className="text-[14px] leading-[1.6] font-medium"
        />
      </Label>

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-bold tracking-[0.14em] text-muted">PHOTOS, UP TO 3</span>
        <div className="grid grid-cols-3 gap-2">
          <AnimatePresence initial={false}>
            {photos.map((p, i) => (
              <motion.div
                key={p.id}
                layout
                initial={{ scale: 0.6, rotate: i % 2 ? 6 : -6, opacity: 0 }}
                animate={{ scale: 1, rotate: i % 2 ? 2 : -2, opacity: 1 }}
                exit={{ scale: 0.6, opacity: 0 }}
                transition={pop}
                className="relative aspect-square rounded-[12px] bg-white p-1 shadow-print"
              >
                <img src={p.url} alt={`Photo ${i + 1}`} className="size-full rounded-[8px] object-cover" />
                <button
                  type="button"
                  onClick={() => dropPhoto(p.id)}
                  aria-label={`Remove photo ${i + 1}`}
                  className="absolute -top-3 -right-3 grid size-11 place-items-center"
                >
                  <span className="grid size-7 place-items-center rounded-full bg-ink text-white">
                    <Close size={14} />
                  </span>
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
          {photos.length < PHOTOS_MAX && (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              aria-label="Add photos"
              className="grid aspect-square place-items-center rounded-[12px] border-[1.5px] border-dashed border-line-strong text-muted transition-transform duration-200 ease-spring active:scale-95"
            >
              <Plus />
            </button>
          )}
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            addPhotos(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {invite.sections.length > 0 && (
        <Label>
          SECTION (OPTIONAL)
          <Select value={section} onChange={(e) => setSection(e.target.value)}>
            <option value="">No section</option>
            {invite.sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Label>
      )}

      {turnstileEnabled && <Turnstile key={captchaKey} onToken={setCaptcha} />}

      {error && (
        <p role="alert" className="text-[13px] font-bold text-pop">
          {error}
        </p>
      )}

      <Button
        type="submit"
        variant="ink"
        size="lg"
        block
        className="mt-auto"
        disabled={busy || preparing || (turnstileEnabled && !captcha)}
      >
        {busy ? "Sending…" : preparing ? "Adding photos…" : "Send to the press"}
      </Button>
      <p className="text-center text-[12px] font-medium text-muted">Only the organiser sees it until the issue comes out.</p>
    </form>
  );
}
