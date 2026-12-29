"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Plus } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/Sheet";
import { SignInSheet } from "@/features/auth/SignInSheet";
import { signOut, useSession } from "@/features/auth/session";
import { syncDrafts } from "@/features/auth/sync";
import { MEMORY_CAP, refKey, usePhotoUrls, type PhotoItem } from "@/features/photos/store";
import { useMemoryBank } from "@/features/photos/useMemoryBank";
import { pop } from "@/lib/motion";
import { signedUrls } from "@/lib/storage";
import { supabaseConfigured } from "@/lib/supabase/client";
import { BoardView } from "./BoardView";
import { boardHref } from "./params";
import { dropPhotoFromBoard, listArchive, type ArchivedBoard } from "./store";
import { YearSheet } from "./YearSheet";

const TILTS = [-4, 3, -2, 4];

export function Archive({ currentYear }: { currentYear: number }) {
  const session = useSession();
  const userId = session.status === "in" ? session.user.id : null;
  const bank = useMemoryBank();
  const [boards, setBoards] = useState<ArchivedBoard[] | null>(null);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [openPhoto, setOpenPhoto] = useState<PhotoItem | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [signIn, setSignIn] = useState(false);
  const [pickYear, setPickYear] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (session.status === "loading") return;
    let alive = true;
    (async () => {
      if (userId) await syncDrafts(userId);
      const list = await listArchive(Boolean(userId)).catch(() => []);
      if (!alive) return;
      setBoards(list);
      const paths = list.flatMap((b) => (b.thumbPath ? [b.thumbPath] : []));
      if (paths.length) {
        const u = await signedUrls("boards", paths).catch(() => ({}));
        if (alive) setThumbs(u);
      }
    })();
    return () => {
      alive = false;
    };
  }, [session.status, userId]);

  const live = useMemo(() => (boards ?? []).filter((b) => !b.thumbPath || !thumbs[b.thumbPath]), [boards, thumbs]);
  const refs = useMemo(
    () => [...live.flatMap((b) => Object.values(b.data.fills).map((f) => f.photo)), ...(bank.items ?? []).map((i) => i.ref)],
    [live, bank.items],
  );
  const urls = usePhotoUrls(refs);

  const years = new Set((boards ?? []).map((b) => b.year));
  const tile =
    "grid h-[164px] w-[92px] -rotate-2 place-items-center border-[1.5px] border-dashed border-faint text-center text-[12px] leading-snug font-bold text-muted transition-transform duration-200 ease-spring hover:-translate-y-1 lg:h-[250px] lg:w-[140px] lg:text-[14px]";
  const count = bank.items?.length ?? 0;
  const onlyHere = !userId && supabaseConfigured && ((boards?.length ?? 0) > 0 || count > 0);

  const openKey = openPhoto ? refKey(openPhoto.ref) : null;
  const usedOn = openKey
    ? (boards ?? []).filter((b) => Object.values(b.data.fills).some((f) => refKey(f.photo) === openKey)).map((b) => b.year)
    : [];

  async function removeOpen() {
    if (!openPhoto) return;
    if (!confirm) {
      setConfirm(true);
      return;
    }
    const key = refKey(openPhoto.ref);
    setOpenPhoto(null);
    setConfirm(false);
    try {
      const touched = await Promise.all(
        (boards ?? []).map(async (b) =>
          Object.values(b.data.fills).some((f) => refKey(f.photo) === key)
            ? { ...b, data: await dropPhotoFromBoard(b.year, b.data, key, userId), thumbPath: null }
            : b,
        ),
      );
      setBoards(touched);
      await bank.remove(openPhoto.ref);
    } catch {
      bank.setNotice("Couldn't remove that photo. Try again.");
    }
  }

  return (
    <>
      <h1 className="display mt-2 text-[40px] sm:text-[52px] lg:text-[76px]">Your boards</h1>

      <div className="no-scrollbar -mx-[18px] mt-6 overflow-x-auto bg-card sm:-mx-8 lg:mx-0 lg:rounded-[32px] lg:border lg:border-line">
        <div className="relative flex h-[290px] w-max min-w-full items-end gap-5 px-6 lg:h-[420px] lg:gap-8 lg:px-12">
          {boards === null && <div className="mb-[46px] h-[192px] w-[108px] bg-page lg:h-[284px] lg:w-[160px]" />}
          {(boards ?? []).map((b, i) => {
            const thumb = b.thumbPath ? thumbs[b.thumbPath] : undefined;
            return (
              <div key={b.year} className="relative flex flex-none flex-col items-center">
                <motion.div
                  initial={{ y: -40, rotate: 0, opacity: 0 }}
                  animate={{ y: 0, rotate: TILTS[i % TILTS.length], opacity: 1 }}
                  whileHover={{ y: -8, rotate: TILTS[i % TILTS.length] * -1 }}
                  transition={{ ...pop, delay: i * 0.06 }}
                  className="origin-bottom"
                >
                  <Link
                    href={boardHref("/board/edit", b.year, currentYear)}
                    aria-label={`Open your ${b.year} board`}
                    className="block w-[108px] bg-white p-[3px] shadow-[0_8px_18px_rgba(11,16,38,.16)] lg:w-[160px] lg:p-1"
                  >
                    {thumb ? (
                      <img src={thumb} alt="" className="block aspect-[9/16] w-full" />
                    ) : (
                      <BoardView data={b.data} year={b.year} urls={urls} shadow={false} />
                    )}
                  </Link>
                </motion.div>
                <span className="h-3" />
                <span className="flex h-[34px] items-center text-[13px] font-bold text-muted">{b.year}</span>
              </div>
            );
          })}
          {boards !== null && !years.has(currentYear) && (
            <div className="flex flex-none flex-col items-center">
              <Link href={boardHref("/board", currentYear, currentYear)} className={tile}>
                <span>
                  {currentYear}?
                  <br />
                  Make one
                </span>
              </Link>
              <span className="h-3" />
              <span className="h-[34px]" />
            </div>
          )}
          {boards !== null && (
            <div className="flex flex-none flex-col items-center">
              <button type="button" onClick={() => setPickYear(true)} className={tile}>
                <span>
                  Another year?
                  <br />
                  Pick one
                </span>
              </button>
              <span className="h-3" />
              <span className="h-[34px]" />
            </div>
          )}
          <span aria-hidden="true" className="absolute inset-x-0 bottom-[34px] h-3 bg-ink" />
        </div>
      </div>

      {onlyHere && (
        <div className="mt-5 flex items-center justify-between gap-4 rounded-tile border border-line bg-card p-4 lg:max-w-[640px]">
          <p className="text-[13px] leading-snug font-semibold text-muted">
            <strong className="block text-[14px] text-ink">Only on this phone for now.</strong>
            Sign in to keep your boards and photos safe.
          </p>
          <Button variant="ink" size="sm" onClick={() => setSignIn(true)}>
            Sign in
          </Button>
        </div>
      )}

      <div className="mt-9 flex items-baseline justify-between">
        <h2 className="text-[22px] font-black tracking-[-0.03em] lg:text-[28px]">Memory bank</h2>
        <span className="text-[13px] font-semibold text-muted">
          {count} {count === 1 ? "photo" : "photos"}
          {count >= MEMORY_CAP * 0.8 ? ` of ${MEMORY_CAP}` : ""}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-6 lg:grid-cols-8 lg:gap-2.5 xl:grid-cols-10">
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={bank.adding > 0 || count >= MEMORY_CAP}
          aria-label="Add photos to memory bank"
          className="grid aspect-square place-items-center rounded-[10px] border-[1.5px] border-dashed border-faint bg-white text-muted transition-transform duration-200 ease-spring active:scale-95 disabled:opacity-50"
        >
          {bank.adding > 0 ? <span className="text-[11px] font-bold">Adding…</span> : <Plus size={22} strokeWidth={2} />}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            void bank.add(files);
          }}
        />
        {(bank.items ?? []).map((item, i) => {
          const k = refKey(item.ref);
          return (
            <motion.button
              key={k}
              type="button"
              layout
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              whileTap={{ scale: 0.94 }}
              transition={pop}
              onClick={() => {
                setConfirm(false);
                setOpenPhoto(item);
              }}
              aria-label={`Photo ${i + 1}`}
              className="aspect-square overflow-hidden rounded-[10px] bg-haze"
            >
              {urls[k] && <img src={urls[k]} alt="" className="size-full object-cover" />}
            </motion.button>
          );
        })}
      </div>
      {bank.notice && (
        <p role="status" className="mt-3 text-[13px] font-bold">
          {bank.notice}
        </p>
      )}
      <p className="mt-3.5 max-w-[60ch] text-[13px] leading-relaxed font-medium text-muted lg:text-[15px]">
        Save photos as the year happens. They wait here for next December&apos;s board.
      </p>

      <div className="mt-auto pt-10 pb-[max(24px,env(safe-area-inset-bottom))] text-[12px] font-semibold text-muted">
        {session.status === "in" && (
          <p>
            Signed in as {session.user.email ?? "you"} ·{" "}
            <button type="button" onClick={() => void signOut()} className="min-h-11 font-bold text-ink underline underline-offset-4">
              Sign out
            </button>
          </p>
        )}
      </div>

      <Sheet
        open={openPhoto !== null}
        onOpenChange={(o) => {
          if (!o) setOpenPhoto(null);
        }}
        title="This photo"
        description={
          usedOn.length
            ? `It's on your ${usedOn.join(" and ")} board. Removing it takes it off the board too.`
            : "Saved in your memory bank, ready for a board."
        }
      >
        {openKey && urls[openKey] && (
          <img src={urls[openKey]} alt="" className="max-h-[48dvh] w-full rounded-tile bg-page object-contain" />
        )}
        <Button variant={confirm ? "ink" : "outline"} block className="mt-4" onClick={removeOpen}>
          {confirm ? "Tap again to remove" : "Remove from memory bank"}
        </Button>
      </Sheet>

      <SignInSheet open={signIn} onOpenChange={setSignIn} title="Keep them safe" />
      <YearSheet open={pickYear} onOpenChange={setPickYear} currentYear={currentYear} made={years} />
    </>
  );
}
