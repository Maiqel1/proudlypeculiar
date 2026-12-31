"use client";

import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Download, Share } from "@/components/ui/icons";
import { StepBar } from "@/components/ui/StepBar";
import { ToolShell } from "@/features/home/ToolShell";
import { SignInSheet } from "@/features/auth/SignInSheet";
import { useSession } from "@/features/auth/session";
import { syncDrafts } from "@/features/auth/sync";
import { usePhotoUrls } from "@/features/photos/store";
import { canvasToBlob, downloadBlob, encodeImage } from "@/lib/images";
import { pop } from "@/lib/motion";
import { supabaseConfigured } from "@/lib/supabase/client";
import { BoardView } from "./BoardView";
import { filledCount, type BoardData } from "./model";
import { boardHref, useYearParam } from "./params";
import { boardCanvas } from "./render";
import { loadBoard, saveRemoteBoard, saveThumbnail } from "./store";

type Phase = "loading" | "gate" | "saving" | "ready" | "error";

const HEADINGS: Record<Phase, string> = {
  loading: "Getting it ready…",
  gate: "Nearly there.",
  saving: "Saving your board…",
  ready: "It's beautiful.",
  error: "That didn't save.",
};

function isAbort(e: unknown) {
  return e instanceof Error && e.name === "AbortError";
}

export function Exporter({ currentYear }: { currentYear: number }) {
  const year = useYearParam(currentYear);
  const router = useRouter();
  const session = useSession();
  const userId = session.status === "in" ? session.user.id : null;
  const [phase, setPhase] = useState<Phase>("loading");
  const [board, setBoard] = useState<BoardData | null>(null);
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null);
  const [signIn, setSignIn] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const editHref = boardHref("/board/edit", year, currentYear);
  const fileName = `my-${year}-gratitude-board.jpg`;

  useEffect(() => {
    if (session.status === "loading") return;
    let alive = true;
    (async () => {
      if (userId) await syncDrafts(userId);
      const b = await loadBoard(year, Boolean(userId));
      if (!alive) return;
      if (!b || filledCount(b) === 0) {
        router.replace(editHref);
        return;
      }
      setBoard(b);
      if (!userId && supabaseConfigured) {
        setPhase("gate");
        setSignIn(true);
        return;
      }
      setPhase("saving");
      const saved = userId ? await saveRemoteBoard(year, b, userId) : b;
      const full = await canvasToBlob(await boardCanvas(saved, year), "image/jpeg", 0.92);
      if (!alive) return;
      setBoard(saved);
      setImage({ blob: full, url: URL.createObjectURL(full) });
      setPhase("ready");
      if (userId) {
        const thumb = await encodeImage(await boardCanvas(saved, year, 0.25), 0.8);
        await saveThumbnail(year, userId, thumb).catch(() => undefined);
      }
    })().catch(() => {
      if (alive) setPhase("error");
    });
    return () => {
      alive = false;
    };
  }, [session.status, userId, year, editHref, router, attempt]);

  useEffect(() => () => void (image && URL.revokeObjectURL(image.url)), [image]);

  const refs = useMemo(() => (board ? Object.values(board.fills).map((f) => f.photo) : []), [board]);
  const urls = usePhotoUrls(refs);
  const ready = phase === "ready";

  async function shareImage() {
    if (!image) return;
    const file = new File([image.blob], fileName, { type: "image/jpeg" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if (isAbort(e)) return;
      }
    }
    downloadBlob(image.blob, fileName);
    setNote("Saved to your downloads. In Instagram, start a story and pick it from your photos.");
  }

  async function shareLayout() {
    if (!board) return;
    const url = `${window.location.origin}/board?template=${board.templateId}&src=share`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Make a gratitude board", text: "Try this layout for your year:", url });
        return;
      } catch (e) {
        if (isAbort(e)) return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote("Link copied. Send it to a friend.");
    } catch {
      setNote(url);
    }
  }

  return (
    <ToolShell current="board">
      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-x-16 lg:pb-12">
        <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
          <StepBar backHref={editHref} label="STEP 3 OF 3" inset={false} />
          <h1 className="display mt-2 text-[40px] sm:text-[52px] lg:text-[72px]" aria-live="polite">
            {HEADINGS[phase]}
          </h1>
          {phase === "gate" && (
            <p className="mt-2 max-w-[46ch] text-[14px] leading-relaxed font-medium text-muted lg:text-[16px]">
              Sign in to keep your {year} board in your archive. Then save it and share it.
            </p>
          )}
        </div>

        <div className="relative -mx-[18px] mt-[18px] h-[380px] overflow-hidden bg-card sm:-mx-8 sm:h-[440px] lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:mx-0 lg:self-center lg:mt-0 lg:h-[min(700px,calc(100dvh_-_150px))] lg:rounded-[32px] lg:border lg:border-line">
          {board && (
            <motion.div
              className="absolute top-10 left-1/2 -ml-[88px] w-[176px] bg-white p-1 shadow-[0_10px_24px_rgba(11,16,38,.16)] sm:-ml-[100px] sm:w-[200px] lg:top-[7%] lg:-ml-[150px] lg:w-[300px]"
              initial={{ y: -64, rotate: -6 }}
              animate={ready ? { y: 0, rotate: -3 } : { y: -64, rotate: -6 }}
              transition={{ type: "spring", stiffness: 110, damping: 15, delay: 0.15 }}
            >
              {ready && image ? (
                <img src={image.url} alt={`Your ${year} gratitude board`} className="block aspect-[9/16] w-full" />
              ) : (
                <BoardView data={board} year={year} urls={urls} shadow={false} />
              )}
            </motion.div>
          )}
          <div
            aria-hidden="true"
            className="absolute inset-x-7 bottom-0 h-[170px] bg-ink lg:inset-x-12 lg:h-[230px]"
            style={{ clipPath: "polygon(0 18%, 50% 0, 100% 18%, 100% 100%, 0 100%)" }}
          />
          {ready && (
            <motion.div
              role="status"
              className="absolute right-11 bottom-[50px] flex size-28 flex-col items-center justify-center rounded-full border-2 border-white text-center text-white lg:right-[16%] lg:bottom-[70px] lg:size-36"
              initial={{ scale: 2.4, rotate: -30, opacity: 0 }}
              animate={{ scale: 1, rotate: -12, opacity: 1 }}
              transition={{ ...pop, delay: 0.85, opacity: { delay: 0.85, duration: 0.08 } }}
            >
              <span className="text-[10px] font-extrabold tracking-[0.2em]">SAVED</span>
              <span className="text-[26px] leading-[1.1] font-black tracking-[-0.05em]">{year}</span>
              <span className="text-[8px] font-bold tracking-[0.16em]">{userId ? "TO YOUR ARCHIVE" : "ON THIS PHONE"}</span>
            </motion.div>
          )}
        </div>

        <div className="flex flex-col gap-2.5 pt-[22px] lg:col-start-1 lg:row-start-2 lg:max-w-[460px] lg:pt-8">
          {phase === "gate" && (
            <>
              <Button variant="blue" size="lg" block onClick={() => setSignIn(true)}>
                Sign in to save
              </Button>
              <ButtonLink href={editHref} variant="link" size="md">
                Back to editing
              </ButtonLink>
            </>
          )}
          {(phase === "loading" || phase === "saving") && (
            <Button variant="ink" size="lg" block disabled>
              {phase === "saving" ? "Saving…" : "One moment…"}
            </Button>
          )}
          {phase === "error" && (
            <>
              <p className="text-[14px] leading-relaxed font-medium text-muted">
                Check your connection and try again. Your board is still safe on this phone.
              </p>
              <Button variant="ink" size="lg" block onClick={() => setAttempt((a) => a + 1)}>
                Try again
              </Button>
              <ButtonLink href={editHref} variant="link" size="md">
                Back to editing
              </ButtonLink>
            </>
          )}
          {ready && (
            <>
              <Button variant="ink" size="lg" block onClick={() => image && downloadBlob(image.blob, fileName)}>
                <Download size={20} />
                Save the image
              </Button>
              <Button variant="blue" size="lg" block onClick={shareImage}>
                <Share size={20} />
                Share to Instagram Story
              </Button>
              <Button variant="link" size="md" onClick={shareLayout}>
                Send this layout to a friend
              </Button>
            </>
          )}
          {note && (
            <p
              role="status"
              className="rounded-[16px] border border-line bg-card px-4 py-3 text-[13px] leading-relaxed font-semibold break-words text-ink"
            >
              {note}
            </p>
          )}
        </div>

        <div className="mt-auto flex flex-col items-center gap-1 pt-8 pb-[max(22px,env(safe-area-inset-bottom))] text-center lg:col-start-1 lg:row-start-3 lg:mt-0 lg:max-w-[460px] lg:pb-0">
          <p className="text-[12px] font-medium text-muted">Each export carries a small stamp: proudlypeculiar.org</p>
          <ButtonLink href="/board/archive" variant="link" size="sm">
            See all your boards
          </ButtonLink>
        </div>
      </div>

      <SignInSheet
        open={signIn}
        onOpenChange={setSignIn}
        title="Keep your board"
        reason={`Sign in and your ${year} board goes into your archive, safe on any phone. Then you can save and share it.`}
      />
    </ToolShell>
  );
}
