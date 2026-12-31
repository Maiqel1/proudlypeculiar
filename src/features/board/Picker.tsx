"use client";

import { motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button, ButtonLink, IconButton } from "@/components/ui/Button";
import { ArrowLeft, ArrowRight } from "@/components/ui/icons";
import { useGate } from "@/features/auth/Gate";
import { syncDrafts } from "@/features/auth/sync";
import { settle } from "@/lib/motion";
import { DESKTOP, useMedia } from "@/lib/useMedia";
import { BoardView } from "./BoardView";
import { emptyBoard, isBlank, switchTemplate, type BoardData } from "./model";
import { boardHref, useYearParam } from "./params";
import { PickerHeading } from "./PickerHeading";
import { loadBoard, saveLocalBoard } from "./store";
import { TEMPLATES } from "./templates";
import { YearSheet } from "./YearSheet";

const POSE = {
  center: { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1, zIndex: 3 },
  left: { x: -104, y: 22, rotate: -14, scale: 0.88, opacity: 1, zIndex: 2 },
  right: { x: 104, y: 22, rotate: 12, scale: 0.88, opacity: 1, zIndex: 2 },
  hidden: { x: 0, y: 40, rotate: 0, scale: 0.7, opacity: 0, zIndex: 1 },
};

function poseFor(i: number, active: number, n: number) {
  let d = (i - active + n) % n;
  if (d > n / 2) d -= n;
  if (d === 0) return "center";
  if (d === -1) return "left";
  if (d === 1) return "right";
  return "hidden";
}

export function Picker({ currentYear }: { currentYear: number }) {
  const year = useYearParam(currentYear);
  const params = useSearchParams();
  const router = useRouter();
  const gate = useGate();
  const session = gate.session;
  const userId = session.status === "in" ? session.user.id : null;
  const shared = params.get("template");
  const sharedIndex = TEMPLATES.findIndex((t) => t.id === shared);
  const [active, setActive] = useState(Math.max(0, sharedIndex));
  const [existing, setExisting] = useState<BoardData | null>(null);
  const [busy, setBusy] = useState(false);
  const [pickYear, setPickYear] = useState(false);
  const [leaving, startLeaving] = useTransition();
  const n = TEMPLATES.length;
  const t = TEMPLATES[active];
  const wide = useMedia(DESKTOP);

  useEffect(() => {
    if (session.status === "loading") return;
    let alive = true;
    (async () => {
      if (userId) await syncDrafts(userId);
      const b = await loadBoard(year, Boolean(userId)).catch(() => null);
      if (!alive || !b || isBlank(b)) return;
      setExisting(b);
      if (sharedIndex < 0)
        setActive(
          Math.max(
            0,
            TEMPLATES.findIndex((x) => x.id === b.templateId),
          ),
        );
    })();
    return () => {
      alive = false;
    };
  }, [session.status, userId, year, sharedIndex]);

  const go = (step: number) => setActive((a) => (a + step + n) % n);

  async function choose() {
    setBusy(true);
    const base = existing ?? emptyBoard(t.id, year);
    const next = base.templateId === t.id ? base : switchTemplate(base, t);
    await saveLocalBoard(year, next).finally(() => setBusy(false));
    const href = boardHref("/board/edit", year, currentYear);
    const go = () => startLeaving(() => router.push(href));
    if (gate.require({ title: "Now for your photos", reason: "Sign in to fill your board. Your layout is saved and waiting for you.", next: href, then: go })) go();
  }

  const label = !existing ? "Use this layout" : existing.templateId === t.id ? "Keep filling it" : "Switch to this layout";

  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:grid-rows-[1fr_auto_1fr] lg:gap-x-16 lg:pb-12">
      <PickerHeading year={year} />
      <div
        className="relative -mx-[18px] mt-[18px] h-[390px] overflow-hidden bg-card sm:-mx-8 sm:h-[460px] lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:mx-0 lg:self-center lg:mt-0 lg:h-[min(700px,calc(100dvh_-_150px))] lg:rounded-[32px] lg:border lg:border-line"
        role="group"
        aria-roledescription="carousel"
        aria-label="Layouts"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
      >
        {TEMPLATES.map((tpl, i) => {
          const pose = poseFor(i, active, n);
          const isCenter = pose === "center";
          const p = POSE[pose];
          const target = wide ? { ...p, x: p.x * 1.75, y: p.y * 1.6 } : p;
          return (
            <motion.div
              key={tpl.id}
              className="absolute top-[22px] left-1/2 -ml-[88px] w-[176px] origin-[50%_120%] sm:-ml-[104px] sm:w-[208px] lg:top-[max(40px,calc(50%_-_290px))] lg:-ml-[150px] lg:w-[300px]"
              initial={false}
              animate={target}
              transition={settle}
            >
              <motion.div
                drag={isCenter ? "x" : false}
                dragSnapToOrigin
                dragElastic={0.5}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -50 || info.velocity.x < -400) go(1);
                  else if (info.offset.x > 50 || info.velocity.x > 400) go(-1);
                }}
                className={pose === "left" || pose === "right" ? "motion-safe:animate-fan" : undefined}
                style={{ ["--fan" as string]: pose === "left" ? "-6deg" : "5deg" }}
              >
                <button
                  type="button"
                  tabIndex={isCenter ? -1 : 0}
                  aria-hidden={pose === "hidden"}
                  aria-label={isCenter ? undefined : `Show ${tpl.name}`}
                  onClick={() => !isCenter && setActive(i)}
                  className="block w-full cursor-grab bg-white p-1.5 active:cursor-grabbing"
                  style={{
                    boxShadow: isCenter ? "0 0 0 3px #3B5BFF, 0 18px 36px rgba(11,16,38,.2)" : "0 10px 24px rgba(11,16,38,.14)",
                  }}
                >
                  <BoardView data={emptyBoard(tpl.id, year)} year={year} demo shadow={false} />
                </button>
              </motion.div>
            </motion.div>
          );
        })}
      </div>

      <div
        className="flex items-start justify-between gap-3 pt-[18px] lg:col-start-1 lg:row-start-2 lg:max-w-[460px] lg:pt-8"
        aria-live="polite"
      >
        <div>
          {sharedIndex >= 0 && active === sharedIndex && <p className="eyebrow mb-1.5 text-accent">SENT BY A FRIEND</p>}
          <strong className="block text-[17px] font-extrabold lg:text-[22px]">{t.name}</strong>
          <span className="text-[13px] leading-normal font-medium text-muted lg:text-[15px]">
            {t.blurb}
            {t.credit ? ` ${t.credit.charAt(0).toUpperCase()}${t.credit.slice(1)}.` : ""}
          </span>
        </div>
        <div className="flex flex-none gap-1">
          <IconButton label="Previous layout" onClick={() => go(-1)} className="border border-line bg-card">
            <ArrowLeft size={18} strokeWidth={2.5} />
          </IconButton>
          <IconButton label="Next layout" onClick={() => go(1)} className="border border-line bg-card">
            <ArrowRight size={18} />
          </IconButton>
        </div>
      </div>

      <div className="mt-auto flex flex-col gap-2 pt-6 pb-[max(24px,env(safe-area-inset-bottom))] lg:col-start-1 lg:row-start-3 lg:mt-0 lg:max-w-[460px] lg:self-start lg:pt-8 lg:pb-0">
        <Button variant="ink" size="lg" block onClick={choose} disabled={busy || leaving}>
          {label}
        </Button>
        <div className="flex flex-wrap justify-center gap-x-6">
          <ButtonLink href="/board/archive" variant="link" size="md">
            Your boards &amp; memory bank
          </ButtonLink>
          <Button variant="link" size="md" onClick={() => setPickYear(true)}>
            {year === currentYear ? "Another year?" : `Not ${year}?`}
          </Button>
        </div>
      </div>
      <YearSheet open={pickYear} onOpenChange={setPickYear} currentYear={currentYear} />
      {gate.sheet}
    </div>
  );
}
