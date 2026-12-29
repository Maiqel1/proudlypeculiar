"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Note, NoteChip } from "@/components/objects/Note";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { useGate } from "@/features/auth/Gate";
import { pop } from "@/lib/motion";
import { PAPER } from "@/lib/palette";
import { supabaseConfigured } from "@/lib/supabase/client";
import { DESKTOP, PHONE, useMedia } from "@/lib/useMedia";
import { useYear } from "@/lib/useYear";
import { useShake } from "@/lib/useShake";
import { JarStage, useJarSim } from "./JarStage";
import { categoryColor, splitByYear, type JarNote } from "./model";
import { NoteReader } from "./NoteReader";
import { stashPendingNote, takePendingNote } from "./store";
import { JAR_H, JAR_W } from "./physics";
import { useJar } from "./useJar";
import { WritePanel, type Draft } from "./WritePanel";

type Spot = { x: number; y: number; w: number; r: number };
type Flight = { note: JarNote; from: Spot; to: Spot; fresh: boolean };
type Floater = { note: JarNote; x: number; y: number; scale: number; r: number };

const SPAWN = { x: 100, y: 74 };

function pickFrom(list: JarNote[]) {
  return list[Math.floor(Math.random() * list.length)] ?? null;
}

function FlyingNote({ flight, color, onDone }: { flight: Flight; color: string; onDone: () => void }) {
  const { from, to } = flight;
  const peak = Math.min(from.y, to.y) - 130;
  const midX = to.x + (from.x - to.x) * 0.3;
  return createPortal(
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[70] h-10 w-16 -translate-x-1/2 -translate-y-1/2"
      initial={{ x: from.x, y: from.y, scale: from.w / 64, rotate: from.r, opacity: 1 }}
      animate={{
        x: [from.x, midX, to.x, to.x],
        y: [from.y, peak, to.y - 30, to.y],
        scale: [from.w / 64, Math.max(to.w * 2.2, Math.min(from.w * 0.55, 110)) / 64, to.w / 64, to.w / 64],
        rotate: [from.r, -22, 8, 16],
        opacity: [1, 1, 1, 0],
      }}
      transition={{ duration: 1, times: [0, 0.45, 0.85, 1], ease: "easeInOut" }}
      onAnimationComplete={onDone}
    >
      <Note color={color} width={64} />
    </motion.div>,
    document.body,
  );
}

export function JarHome({ year: serverYear }: { year: number }) {
  const year = useYear(serverYear);
  const params = useSearchParams();
  const router = useRouter();
  const desktop = useMedia(DESKTOP);
  const phone = useMedia(PHONE);
  const wantsWrite = params.get("write") === "1";
  const { categories, notes: allNotes, userId, synced, write, edit, remove, newCategory, retireCategory } = useJar();
  const { thisYear: notes, lastYear } = useMemo(() => splitByYear(allNotes, year), [allNotes, year]);
  const gate = useGate();
  const resumeParam = params.get("resume") === "1";
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLButtonElement>(null);
  const { sim, ready, reduced } = useJarSim(canvasRef);
  const [out, setOut] = useState<string[]>([]);
  const [flight, setFlight] = useState<Flight | null>(null);
  const [floater, setFloater] = useState<Floater | null>(null);
  const [reading, setReading] = useState<JarNote | null>(null);
  const [lidOpen, setLidOpen] = useState(false);
  const [wobble, setWobble] = useState(0);
  const [plus, setPlus] = useState(0);
  const [justDropped, setJustDropped] = useState(false);
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState<Draft>({ body: "", categoryId: null });
  const [resumeFlag, setResumeFlag] = useState(false);
  const [foldToken, setFoldToken] = useState(0);
  const shaking = useRef(false);

  const inJar = useMemo(() => (notes ? notes.filter((n) => !out.includes(n.id)) : null), [notes, out]);
  const latest = useRef(inJar);
  useEffect(() => {
    latest.current = inJar;
  });

  useEffect(() => {
    const s = sim.current;
    if (!ready || !s || !inJar) return;
    s.sync(inJar.map((n) => ({ id: n.id, color: categoryColor(categories, n.categoryId) })));
  }, [ready, sim, inJar, categories]);

  useEffect(() => {
    if (!(resumeFlag || resumeParam) || !userId || !synced) return;
    let alive = true;
    (async () => {
      const pending = await takePendingNote().catch(() => null);
      if (!alive) return;
      setResumeFlag(false);
      if (resumeParam) router.replace("/jar", { scroll: false });
      if (!pending?.body.trim()) return;
      setDraft({ body: pending.body, categoryId: pending.categoryId });
      if (phone) setWriting(true);
      setFoldToken((t) => t + 1);
    })();
    return () => {
      alive = false;
    };
  }, [resumeFlag, resumeParam, userId, synced, router, phone]);

  const tally = useMemo(() => {
    const counts = new Map<string, number>();
    for (const n of inJar ?? []) counts.set(n.categoryId, (counts.get(n.categoryId) ?? 0) + 1);
    return categories.filter((c) => counts.has(c.id)).map((c) => ({ cat: c, count: counts.get(c.id) ?? 0 }));
  }, [inJar, categories]);

  const total = notes?.length ?? 0;
  const held = inJar?.length ?? 0;
  const sheetOpen = writing || (wantsWrite && phone);

  function jarPoint(p: { x: number; y: number }) {
    const r = boxRef.current?.getBoundingClientRect();
    if (!r) return null;
    return { x: r.left + (p.x / JAR_W) * r.width, y: r.top + (p.y / JAR_H) * r.height, ppu: r.width / JAR_W };
  }

  function land(note: JarNote, fresh: boolean) {
    setFlight(null);
    sim.current?.drop({ id: note.id, color: categoryColor(categories, note.categoryId) });
    setOut((o) => o.filter((id) => id !== note.id));
    setWobble((w) => w + 1);
    window.setTimeout(() => setLidOpen(false), 380);
    if (!fresh) return;
    setPlus((p) => p + 1);
    setJustDropped(true);
  }

  function fly(note: JarNote, from: Spot | null, fresh: boolean) {
    const end = jarPoint(SPAWN);
    if (reduced || !end) {
      land(note, fresh);
      return;
    }
    const w = (sim.current?.noteWidth() ?? 24) * end.ppu;
    setLidOpen(true);
    setFlight({
      note,
      from: from ?? { x: end.x + 70, y: end.y - 280, w: w * 1.8, r: -28 },
      to: { x: end.x, y: end.y, w, r: 16 },
      fresh,
    });
  }

  async function save(body: string, categoryId: string) {
    if (supabaseConfigured && !userId) {
      await stashPendingNote({ body, categoryId });
      closeSheet();
      gate.require({
        title: "Sign in to drop it in",
        reason: "Your note is safe. Sign in and it goes straight into your jar.",
        next: "/jar?resume=1",
        then: () => setResumeFlag(true),
      });
      return null;
    }
    return write(body, categoryId, (note) => setOut((o) => [...o, note.id]));
  }

  function folded(note: JarNote, paper: DOMRect) {
    closeSheet();
    setJustDropped(false);
    fly(note, { x: paper.left + paper.width / 2, y: paper.top + paper.height / 2, w: paper.width, r: -10 }, true);
  }

  function closeSheet() {
    setWriting(false);
    if (wantsWrite) router.replace("/jar", { scroll: false });
  }

  function shake() {
    const list = latest.current;
    if (!list?.length || flight || floater || shaking.current) return;
    setJustDropped(false);
    if (reduced) {
      const pick = pickFrom(list);
      if (!pick) return;
      sim.current?.lift(pick.id);
      setOut((o) => [...o, pick.id]);
      setReading(pick);
      return;
    }
    shaking.current = true;
    setLidOpen(true);
    sim.current?.shake();
    setWobble((w) => w + 1);
    window.setTimeout(() => {
      shaking.current = false;
      const now = latest.current;
      const pick = now ? pickFrom(now) : null;
      if (!pick) {
        setLidOpen(false);
        return;
      }
      const lifted = sim.current?.lift(pick.id) ?? null;
      const ppu = (boxRef.current?.clientWidth ?? JAR_W) / JAR_W;
      const p = lifted ?? { x: 100, y: 150, angle: 0, width: sim.current?.noteWidth() ?? 24 };
      setOut((o) => [...o, pick.id]);
      setFloater({ note: pick, x: (p.x / JAR_W) * 100, y: (p.y / JAR_H) * 100, scale: (p.width * ppu) / 64, r: (p.angle * 180) / Math.PI });
    }, 650);
  }

  const askForMotion = useShake(shake);

  async function shakeButton() {
    await askForMotion();
    shake();
  }

  function openFloater() {
    if (!floater) return;
    setReading(floater.note);
    setFloater(null);
    setLidOpen(false);
  }

  function closeReader() {
    const note = reading;
    setReading(null);
    if (note) window.setTimeout(() => fly(note, null, false), 160);
  }

  function another() {
    const cur = reading;
    const next = latest.current ? pickFrom(latest.current) : null;
    if (!cur || !next) return;
    sim.current?.lift(next.id);
    setOut((o) => [...o.filter((id) => id !== cur.id), next.id]);
    setReading(next);
  }

  const empty = notes !== null && total === 0;
  const hint = empty
    ? lastYear
      ? `A fresh jar for ${year}. Your ${lastYear} notes are kept safe in Look back.`
      : "Your jar is empty. Start with one good thing."
    : floater
      ? "One floated up. Tap it to open."
      : justDropped
        ? "In it goes. Tap the jar to shake one out."
        : "Tap the jar to shake one out.";

  const panelProps = {
    categories,
    draft,
    onDraft: setDraft,
    onSave: save,
    onFolded: folded,
    onNewCategory: newCategory,
    onRetireCategory: retireCategory,
  };

  const countLink = (
    <Link
      href="/jar/archive"
      className="flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-4 text-[13px] font-bold text-white/85 transition-colors hover:border-white/60"
    >
      <motion.span key={total} initial={{ scale: 1.5 }} animate={{ scale: 1 }} transition={pop} className="inline-block font-black text-white">
        {notes === null ? "…" : total}
      </motion.span>
      {total === 1 ? "note" : "notes"}
      <span aria-hidden="true">→</span>
    </Link>
  );

  return (
    <>
      <div className="grid flex-1 content-start gap-8 pb-[max(24px,env(safe-area-inset-bottom))] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:content-center lg:items-center lg:gap-16 lg:pb-14">
        <section aria-label="Your jar" className="flex flex-col">
          <div className="flex items-end justify-between gap-4 pt-2 lg:hidden">
            <h1 className="display text-[44px] sm:text-[56px]">My jar</h1>
            {countLink}
          </div>

          <div className="relative mt-5 grid place-items-center lg:mt-10">
            <JarStage
              canvasRef={canvasRef}
              boxRef={boxRef}
              count={held + (flight ? 1 : 0)}
              year={year}
              lidOpen={lidOpen}
              wobble={wobble}
              plus={plus}
              onTap={floater ? openFloater : held > 0 ? shake : undefined}
              tapLabel={floater ? "Open the note that floated up" : "Shake the jar"}
              className="w-[min(360px,80vw,(100dvh_-_350px)*0.83)] lg:w-[min(500px,(100dvh_-_320px)*0.83)] xl:w-[min(580px,(100dvh_-_320px)*0.83)]"
            >
              {floater && (
                <motion.button
                  type="button"
                  onClick={openFloater}
                  aria-label="Open the note that floated up"
                  className="absolute z-30 -translate-x-1/2 -translate-y-1/2"
                  initial={{ left: `${floater.x}%`, top: `${floater.y}%`, scale: floater.scale, rotate: floater.r }}
                  animate={{ left: "50%", top: "3%", scale: 1.3, rotate: -6 }}
                  transition={{ type: "spring", stiffness: 60, damping: 12 }}
                >
                  <span
                    aria-hidden="true"
                    className="absolute top-1/2 left-1/2 size-32 -translate-x-1/2 -translate-y-1/2 rounded-full"
                    style={{ background: "radial-gradient(circle, rgba(255,226,140,.8), rgba(255,226,140,0) 70%)" }}
                  />
                  <span className="relative block motion-safe:animate-bob">
                    <Note color={categoryColor(categories, floater.note.categoryId)} width={64} />
                  </span>
                </motion.button>
              )}
            </JarStage>
          </div>

          {tally.length > 0 && (
            <ul aria-label="What's in the jar" className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2">
              {tally.map(({ cat, count }) => (
                <li key={cat.id} className="flex items-center gap-2 text-[14px] font-bold text-white/85">
                  <NoteChip color={PAPER[cat.color]} className="scale-[.7]" />
                  <motion.span key={count} initial={{ scale: 1.6 }} animate={{ scale: 1 }} transition={pop} className="inline-block min-w-[1ch] font-black text-white">
                    {count}
                  </motion.span>
                  <span className="sr-only lg:not-sr-only lg:text-white/60">{cat.label}</span>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-3 text-center text-[14px] font-semibold text-white/70" aria-live="polite">
            {hint}
          </p>

          <div className="mx-auto mt-6 flex w-full max-w-[460px] flex-col gap-3">
            {empty ? (
              <Button variant="white" size="lg" block onClick={() => setWriting(true)} className="lg:hidden">
                Write your first note
              </Button>
            ) : (
              <div className="flex gap-2.5">
                <Button variant="white" size="lg" className="flex-1 lg:hidden" onClick={() => setWriting(true)}>
                  {justDropped ? "Add another" : "Write a note"}
                </Button>
                <Button variant="outline-dark" size="lg" className="flex-1" onClick={shakeButton} disabled={!held}>
                  Shake the jar
                </Button>
              </div>
            )}
            <ButtonLink href="/jar/archive" variant="link-dark" size="sm">
              Look back through your notes
            </ButtonLink>
          </div>
        </section>

        <section aria-labelledby="write-heading" className="hidden lg:block">
          <div className="flex justify-end">{countLink}</div>
          <h1 id="write-heading" className="display mt-4 text-[64px] xl:text-[80px]">
            What are you grateful for?
          </h1>
          <WritePanel {...panelProps} autoFold={desktop ? foldToken : 0} dark className="mt-9 max-w-[600px]" />
        </section>
      </div>

      <Sheet
        open={sheetOpen}
        onOpenChange={(o) => (o ? setWriting(true) : closeSheet())}
        title={<span className="text-balance">What are you grateful for?</span>}
        overlayClassName="bg-ink/30 lg:hidden"
        className="lg:hidden"
      >
        <WritePanel {...panelProps} autoFold={phone ? foldToken : 0} rows={4} />
      </Sheet>

      {flight && (
        <FlyingNote
          key={flight.note.id}
          flight={flight}
          color={categoryColor(categories, flight.note.categoryId)}
          onDone={() => land(flight.note, flight.fresh)}
        />
      )}

      <NoteReader
        note={reading}
        categories={categories}
        onClose={closeReader}
        onAnother={held > 0 ? another : undefined}
        onEdit={async (body, categoryId) => {
          if (reading) setReading(await edit(reading, body, categoryId));
        }}
        onDelete={async () => {
          const note = reading;
          if (!note) return;
          await remove(note);
          setReading(null);
          setOut((o) => o.filter((id) => id !== note.id));
        }}
      />
      {gate.sheet}
    </>
  );
}
