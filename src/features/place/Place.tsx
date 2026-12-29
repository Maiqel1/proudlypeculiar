"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useEffectEvent, useMemo, useState, type ReactNode } from "react";
import { BoardObj } from "@/components/objects/BoardObj";
import { DateJarObj } from "@/components/objects/DateJarObj";
import { JarObj } from "@/components/objects/JarObj";
import { SealedMagazine, WrappedJar } from "@/components/objects/Locked";
import { MagazineObj } from "@/components/objects/MagazineObj";
import { NoteChip } from "@/components/objects/Note";
import { ButtonLink } from "@/components/ui/Button";
import { Glow } from "@/components/ui/Surfaces";
import { SignInButton } from "@/features/auth/SignInButton";
import { signOut, useSession } from "@/features/auth/session";
import { syncDrafts } from "@/features/auth/sync";
import { BoardView } from "@/features/board/BoardView";
import { filledCount, isBlank, type BoardData } from "@/features/board/model";
import { loadBoard } from "@/features/board/store";
import { templateById } from "@/features/board/templates";
import { issueTitle, organiserPath, type Issue } from "@/features/cover-story/model";
import { listMyIssues } from "@/features/cover-story/store";
import type { DateLog } from "@/features/dates/model";
import { listDates } from "@/features/dates/store";
import { SessionRefresh } from "@/features/home/SessionRefresh";
import { SiteFooter, SiteHeader } from "@/features/home/SiteChrome";
import { splitByYear } from "@/features/jar/model";
import { useJar } from "@/features/jar/useJar";
import { usePhotoUrls } from "@/features/photos/store";
import { cn } from "@/lib/cn";
import { FEATURES, type FeatureId, type LaunchState } from "@/lib/launch";
import { pop } from "@/lib/motion";
import { PAPER } from "@/lib/palette";
import { useYear } from "@/lib/useYear";

type PlaceProps = { boardYear: number; jarYear: number; launch: Record<FeatureId, LaunchState> };

const CARD = "relative isolate flex flex-col overflow-hidden rounded-card border p-6 lg:p-9";

function firstNameOf(meta: Record<string, unknown> | undefined) {
  const raw = meta?.full_name ?? meta?.name;
  return typeof raw === "string" && raw.trim() ? raw.trim().split(/\s+/)[0] : null;
}

function useLoaded<T>(key: string | null, load: () => Promise<T>): T | undefined {
  const [state, setState] = useState<{ key: string; value: T } | null>(null);
  const run = useEffectEvent(load);
  useEffect(() => {
    if (!key) return;
    let alive = true;
    run()
      .then((value) => alive && setState({ key, value }))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [key]);
  return state && state.key === key ? state.value : undefined;
}

function JarCard({ year: serverYear }: { year: number }) {
  const year = useYear(serverYear);
  const { categories, notes: allNotes } = useJar();
  const { thisYear: notes, lastYear } = useMemo(() => splitByYear(allNotes, year), [allNotes, year]);
  const tally = useMemo(() => {
    const counts = new Map<string, number>();
    for (const n of notes ?? []) counts.set(n.categoryId, (counts.get(n.categoryId) ?? 0) + 1);
    return categories.filter((c) => counts.has(c.id)).map((c) => ({ cat: c, count: counts.get(c.id) ?? 0 }));
  }, [notes, categories]);
  const total = notes?.length ?? 0;
  const empty = notes !== null && total === 0;

  return (
    <section aria-labelledby="place-jar" className={cn(CARD, "border-transparent bg-ink text-white lg:row-span-2")}>
      <Glow color="#3B5BFF" strength={0.6} drift className="-top-40 left-[10%] -z-10 h-[420px] w-[520px]" />
      <h2 id="place-jar" className="text-[22px] font-black tracking-[-0.035em] lg:text-[28px]">
        Your jar
      </h2>
      <div className="grid flex-1 items-center gap-6 py-6 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] lg:py-10">
        <Link href="/jar" aria-label="Open your jar" className="mx-auto block w-[min(220px,56vw)] lg:w-[min(320px,100%)]">
          <div className="motion-safe:animate-bob">
            <JarObj year={year} className="h-auto w-full" label="" />
          </div>
        </Link>
        <div className="flex flex-col gap-4">
          <p className="flex items-baseline gap-2.5">
            <motion.span key={total} initial={{ scale: 1.4 }} animate={{ scale: 1 }} transition={pop} className="display inline-block text-[64px] lg:text-[96px]">
              {notes === null ? "…" : total}
            </motion.span>
            <span className="text-[16px] font-bold text-white/70 lg:text-[18px]">{total === 1 ? "note" : "notes"}</span>
          </p>
          {empty ? (
            <p className="text-[15px] leading-[1.55] font-medium text-white/75 lg:text-[17px]">
              {lastYear ? `A fresh jar for ${year}. Your ${lastYear} notes are kept safe in Look back.` : "Your jar is empty. Start with one good thing."}
            </p>
          ) : (
            <ul aria-label="What's in the jar" className="flex flex-col gap-2">
              {tally.map(({ cat, count }) => (
                <li key={cat.id} className="flex items-center gap-3 text-[14px] font-bold text-white/85 lg:text-[16px]">
                  <NoteChip color={PAPER[cat.color]} className="scale-[.8]" />
                  <span className="min-w-[2ch] font-black text-white">{count}</span>
                  <span className="text-white/65">{cat.label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <ButtonLink href="/jar?write=1" variant="white" arrow block="sm" className="sm:flex-1 lg:flex-none">
          {empty ? "Write your first note" : "Write a note"}
        </ButtonLink>
        {(!empty || lastYear > 0) && (
          <ButtonLink href="/jar/archive" variant="outline-dark" block="sm" className="sm:flex-1 lg:flex-none">
            Look back
          </ButtonLink>
        )}
      </div>
    </section>
  );
}

function BoardCard({ year, uid }: { year: number; uid: string | null }) {
  const board = useLoaded<BoardData | null>(uid && `${uid}:board:${year}`, async () => {
    if (uid) await syncDrafts(uid);
    return loadBoard(year, true);
  });
  const real = board && !isBlank(board) ? board : null;
  const refs = useMemo(() => (real ? Object.values(real.fills).map((f) => f.photo) : []), [real]);
  const urls = usePhotoUrls(refs);
  const total = real ? templateById(real.templateId).slots.length : 0;
  const filled = real ? filledCount(real) : 0;

  return (
    <section aria-labelledby="place-board" className={cn(CARD, "border-line bg-card")}>
      <div className="grid flex-1 items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
        <Link href={real ? "/board/edit" : "/board"} aria-label="Open your board" className="mx-auto block w-[140px] lg:w-[170px]">
          {real ? (
            <BoardView data={real} year={year} urls={urls} className="-rotate-2" />
          ) : (
            <div className="motion-safe:animate-bob">
              <BoardObj year={year} className="h-auto w-full" />
            </div>
          )}
        </Link>
        <div className="flex flex-col items-start gap-3">
          <h2 id="place-board" className="text-[22px] font-black tracking-[-0.035em] lg:text-[28px]">
            Your {year} board
          </h2>
          <p className="text-[15px] leading-[1.55] font-medium text-muted lg:text-[17px]">
            {board === undefined
              ? "Fetching your board."
              : real
                ? `${filled} of ${total} spots filled.`
                : "Pick a layout and start taping in your photos from the year."}
          </p>
          <ButtonLink href={real ? "/board/edit" : "/board"} variant="ink" arrow className="mt-1">
            {real ? "Keep filling it" : "Start your board"}
          </ButtonLink>
          <ButtonLink href="/board/archive" variant="link" size="sm">
            Your boards and memory bank
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

function SmallCard({ id, title, object, children }: { id: string; title: string; object: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={cn(CARD, "border-line bg-card")}>
      <div className="mb-5 w-[92px] lg:w-[110px]">{object}</div>
      <h2 id={id} className="text-[20px] font-black tracking-[-0.035em] lg:text-[24px]">
        {title}
      </h2>
      <div className="mt-2 flex flex-1 flex-col items-start gap-3 text-[15px] leading-[1.55] font-medium text-muted">{children}</div>
    </section>
  );
}

function DatesCard({ state, uid }: { state: LaunchState; uid: string | null }) {
  const dates = useLoaded<DateLog[]>(state.open && uid ? `${uid}:dates` : null, () => listDates(true));
  const next = dates?.find((d) => !d.loggedAt);
  return (
    <SmallCard id="place-dates" title={FEATURES.dates.name} object={state.open ? <DateJarObj className="h-auto w-full" /> : <WrappedJar className="w-full" />}>
      {!state.open ? (
        <p>Opens {FEATURES.dates.opensPhrase}. We&apos;ll have a jar full of ideas ready.</p>
      ) : (
        <>
          <p>{next ? `Coming up: ${next.idea}` : "Shake the jar for a date with yourself."}</p>
          <ButtonLink href={next ? "/dates/log" : "/dates"} variant="ink" size="md" arrow className="mt-auto">
            {next ? "Your dates" : "Shake the jar"}
          </ButtonLink>
        </>
      )}
    </SmallCard>
  );
}

function CoverStoryCard({ state, uid }: { state: LaunchState; uid: string | null }) {
  const issues = useLoaded<Issue[]>(state.open && uid ? `${uid}:issues` : null, listMyIssues);
  return (
    <SmallCard id="place-cover" title={FEATURES["cover-story"].name} object={state.open ? <MagazineObj className="h-auto w-full" /> : <SealedMagazine className="w-full" />}>
      {!state.open ? (
        <p>Opens {FEATURES["cover-story"].opensPhrase}. Start thinking about who deserves the cover.</p>
      ) : (
        <>
          {issues && issues.length > 0 ? (
            <ul className="flex w-full flex-col gap-1">
              {issues.slice(0, 3).map((issue) => (
                <li key={issue.id}>
                  <Link href={organiserPath(issue.slug)} className="flex min-h-11 items-center font-bold text-ink underline-offset-4 hover:underline">
                    {issueTitle(issue)}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>Make a magazine about someone you love.</p>
          )}
          <ButtonLink href="/cover-story" variant="ink" size="md" arrow className="mt-auto">
            Get your Cover Story
          </ButtonLink>
        </>
      )}
    </SmallCard>
  );
}

export function Place({ boardYear, jarYear, launch }: PlaceProps) {
  const session = useSession();
  const user = session.status === "in" ? session.user : null;
  const name = firstNameOf(user?.user_metadata);

  return (
    <div className="relative isolate overflow-x-clip">
      <SessionRefresh expect="in" />
      <Glow color="#CFDAFF" strength={0.85} drift className="-top-40 left-[20%] -z-10 h-[520px] w-[760px]" />
      <div className="mx-auto max-w-[1600px] px-[18px] sm:px-8 lg:px-[clamp(40px,4vw,72px)]">
        <SiteHeader />
        <main className="pt-6 lg:pt-12">
          <h1 className="display text-[48px] sm:text-[64px] lg:text-[clamp(72px,7.4vw,132px)]">
            Welcome back{name ? `, ${name}` : ""}.
          </h1>

          {session.status === "out" ? (
            <div className="mt-8 flex flex-col items-start gap-4">
              <p className="text-[17px] font-medium text-muted">You&apos;ve been signed out. Sign in again to open your place.</p>
              <SignInButton>Sign in</SignInButton>
            </div>
          ) : (
            <div className="mt-8 grid gap-4 lg:mt-12 lg:grid-cols-2 lg:gap-6">
              <JarCard year={jarYear} />
              <BoardCard year={boardYear} uid={user?.id ?? null} />
              <div className="grid gap-4 sm:grid-cols-2 lg:gap-6">
                <DatesCard state={launch.dates} uid={user?.id ?? null} />
                <CoverStoryCard state={launch["cover-story"]} uid={user?.id ?? null} />
              </div>
            </div>
          )}

          {user && (
            <p className="mt-10 flex flex-wrap items-center gap-x-2 text-[13px] font-semibold text-muted">
              Signed in as {user.email ?? "you"}.
              <button type="button" onClick={() => void signOut()} className="min-h-11 font-bold text-ink underline underline-offset-4">
                Sign out
              </button>
            </p>
          )}
        </main>
        <SiteFooter />
      </div>
    </div>
  );
}
