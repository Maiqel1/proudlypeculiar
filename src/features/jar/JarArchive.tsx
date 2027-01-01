"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { FilterTabs } from "@/components/ui/Chips";
import { SignInSheet } from "@/features/auth/SignInSheet";
import { settle } from "@/lib/motion";
import { PAPER } from "@/lib/palette";
import { supabaseConfigured } from "@/lib/supabase/client";
import { useYear } from "@/lib/useYear";
import { categoryColor, daysSince, noteDate, noteYear, type JarNote } from "./model";
import { NoteReader } from "./NoteReader";
import { Shelf } from "./Shelf";
import { loadReminder, saveReminder } from "./store";
import { useJar } from "./useJar";

const NUDGE_DAYS = 4;
const noop = () => () => {};

const TILTS = [-1.6, 1.2, -0.6, 1.8, -1.1, 0.7];

export function JarArchive({ year: serverYear }: { year: number }) {
  const year = useYear(serverYear);
  const { categories, notes, userId, edit, remove } = useJar();
  const [filter, setFilter] = useState("all");
  const [picked, setPicked] = useState<number | null>(null);
  const shownYear = picked ?? year;
  const [reading, setReading] = useState<JarNote | null>(null);
  const [signIn, setSignIn] = useState(false);
  const [reminder, setReminder] = useState<boolean | null>(null);
  const opened = useRef<HTMLElement>(null);
  const now = useSyncExternalStore(
    noop,
    () => Math.floor(Date.now() / 3_600_000) * 3_600_000,
    () => 0,
  );

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    loadReminder(userId).then((on) => alive && setReminder(on));
    return () => {
      alive = false;
    };
  }, [userId]);

  const shelf = useMemo(() => {
    const byYear = new Map<number, string[]>([[year, []]]);
    for (const n of [...(notes ?? [])].reverse()) {
      const y = noteYear(n.createdAt);
      byYear.set(y, [...(byYear.get(y) ?? []), categoryColor(categories, n.categoryId)]);
    }
    return [...byYear.entries()].sort((a, b) => b[0] - a[0]).map(([y, papers]) => ({ year: y, papers }));
  }, [notes, year, categories]);

  const inYear = useMemo(() => (notes ?? []).filter((n) => noteYear(n.createdAt) === shownYear), [notes, shownYear]);
  const usedIds = new Set(inYear.map((n) => n.categoryId));
  const tabs = [
    { id: "all", label: "All" },
    ...categories.filter((c) => !c.hidden || usedIds.has(c.id)).map((c) => ({ id: c.id, label: c.label, dot: PAPER[c.color] })),
  ];
  const list = filter === "all" ? inYear : inYear.filter((n) => n.categoryId === filter);
  const last = notes?.[0];
  const gap = last && now ? daysSince(last.createdAt, now) : null;
  const showNudge = notes !== null && now > 0 && (notes.length === 0 || (gap !== null && gap >= NUDGE_DAYS));
  const onlyHere = !userId && supabaseConfigured && (notes?.length ?? 0) > 0;

  function openJar(y: number) {
    setPicked(y);
    setFilter("all");
    const el = opened.current;
    if (!el || el.getBoundingClientRect().top < window.innerHeight - 160) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  }

  async function toggleReminder() {
    if (!userId || reminder === null) return;
    const next = !reminder;
    setReminder(next);
    await saveReminder(userId, next).catch(() => setReminder(!next));
  }

  return (
    <>
      <h1 className="display mt-2 text-[40px] sm:text-[52px] lg:text-[76px]">Your shelf</h1>
      <p className="mt-3 max-w-[460px] text-[15px] leading-[1.5] font-medium text-muted lg:text-[17px]">
        A jar for every year. Tap one to open it.
      </p>

      <Shelf className="mt-6 lg:mt-8" years={shelf} value={shownYear} onPick={openJar} />

      {showNudge && (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-[20px] border border-line bg-card px-4 py-3.5 motion-safe:animate-nudge lg:max-w-[640px]">
          <span className="text-[14px] leading-snug font-bold">
            {notes?.length === 0 ? "Your jar is empty. Start with one good thing." : `It's been ${gap} days. Anything good happen?`}
          </span>
          <ButtonLink href="/jar?write=1" variant="ink" size="sm">
            Add
          </ButtonLink>
        </div>
      )}

      {onlyHere && (
        <div className="mt-4 flex items-center justify-between gap-4 rounded-tile border border-line bg-card p-4 lg:max-w-[640px]">
          <p className="text-[13px] leading-snug font-semibold text-muted">
            <strong className="block text-[14px] text-ink">Only on this phone for now.</strong>
            Sign in to keep your notes safe.
          </p>
          <Button variant="ink" size="sm" onClick={() => setSignIn(true)}>
            Sign in
          </Button>
        </div>
      )}

      <section ref={opened} aria-labelledby="open-jar" className="scroll-mt-6 pt-10 lg:pt-14">
        <h2 id="open-jar" className="display text-[34px] sm:text-[44px] lg:text-[56px]">
          Your {shownYear} jar
        </h2>
        <p className="mt-2 text-[15px] font-semibold text-muted">
          {notes === null ? "Opening…" : inYear.length === 0 ? "Nothing in this one yet." : `${inYear.length} good ${inYear.length === 1 ? "thing" : "things"}, kept.`}
        </p>

        <FilterTabs label="Filter by colour" className="mt-5 pb-1" options={tabs} value={filter} onChange={setFilter} />
      </section>

      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5 xl:grid-cols-5">
        <AnimatePresence mode="popLayout">
          {list.map((n, i) => (
            <motion.li
              key={n.id}
              layout
              initial={{ opacity: 0, scale: 0.6, y: -56, rotate: i % 2 ? 14 : -14 }}
              animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ ...settle, delay: Math.min(i, 18) * 0.035, opacity: { duration: 0.12, delay: Math.min(i, 18) * 0.035 } }}
            >
              <button
                type="button"
                onClick={() => setReading(n)}
                className="flex min-h-[132px] w-full flex-col gap-2 px-3.5 pt-3 pb-4 text-left text-ink shadow-[0_8px_18px_rgba(11,16,38,.12)] transition-transform duration-200 ease-spring hover:-translate-y-1 hover:rotate-0 active:scale-[0.97] lg:min-h-[168px] lg:px-4"
                style={{ backgroundColor: categoryColor(categories, n.categoryId), rotate: `${TILTS[i % TILTS.length]}deg` }}
              >
                <span className="text-[10px] font-extrabold tracking-[0.12em]">{noteDate(n.createdAt)}</span>
                <span className="line-clamp-4 block text-[14px] leading-[1.3] font-extrabold tracking-[-0.01em] break-words lg:line-clamp-5 lg:text-[15px]">
                  {n.body}
                </span>
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
        {notes !== null && list.length === 0 && (
          <li className="col-span-full rounded-[16px] border border-dashed border-line-strong px-4 py-6 text-center text-[14px] font-semibold text-muted">
            {inYear.length === 0 ? "No notes here yet." : "No notes in this colour yet."}
          </li>
        )}
      </ul>

      <div className="mt-auto pt-10 pb-[max(24px,env(safe-area-inset-bottom))] lg:max-w-[640px]">
        {userId && reminder !== null && (
          <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-tile border border-line bg-card px-4 py-3">
            <span className="text-[14px] leading-snug font-bold">
              Weekly email nudge
              <span className="block text-[12px] font-medium text-muted">Only when you haven&apos;t written for a week.</span>
            </span>
            <input type="checkbox" role="switch" checked={reminder} onChange={toggleReminder} className="peer sr-only" />
            <span
              aria-hidden="true"
              className="relative h-7 w-12 shrink-0 rounded-full bg-line transition-colors peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform after:duration-200 after:ease-spring peer-checked:after:translate-x-5"
            />
          </label>
        )}
      </div>

      <NoteReader
        note={reading}
        categories={categories}
        onClose={() => setReading(null)}
        onEdit={async (body, categoryId) => {
          if (reading) setReading(await edit(reading, body, categoryId));
        }}
        onDelete={async () => {
          if (!reading) return;
          await remove(reading);
          setReading(null);
        }}
      />
      <SignInSheet open={signIn} onOpenChange={setSignIn} title="Keep this jar" />
    </>
  );
}
