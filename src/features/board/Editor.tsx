"use client";

import { useGesture } from "@use-gesture/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ArrowLeft } from "@/components/ui/icons";
import { Glow } from "@/components/ui/Surfaces";
import { refKey, usePhotoUrls, type PhotoItem } from "@/features/photos/store";
import { SiteBar } from "@/features/home/SiteBar";
import { useMemoryBank } from "@/features/photos/useMemoryBank";
import { BoardView } from "./BoardView";
import { EditorSlot, nudgeFill } from "./EditorSlot";
import { LayoutSheet, TextSheet } from "./EditorSheets";
import { MAX_SCALE } from "./fit";
import {
  filledCount,
  firstEmptySlot,
  placePhoto,
  QUOTE_MAX,
  slotOf,
  switchTemplate,
  tape,
  TITLE_MAX,
  untape,
  type BoardData,
  type SlotFill,
} from "./model";
import { boardHref, useYearParam } from "./params";
import { templateById } from "./templates";
import { Tray } from "./Tray";
import { useBoard } from "./useBoard";

type SheetName = "quote" | "title" | "layout" | null;

const soft =
  "min-h-11 flex-1 rounded-full bg-page px-3 text-[13px] font-bold text-ink transition-transform duration-200 ease-spring active:scale-95";

export function Editor({ currentYear }: { currentYear: number }) {
  const year = useYearParam(currentYear);
  const router = useRouter();
  const { board, get, update, flush } = useBoard(year);
  const bank = useMemoryBank();
  const boardRef = useRef<HTMLDivElement>(null);
  const pinching = useRef(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(() => new Set());
  const [sheet, setSheet] = useState<SheetName>(null);
  const [message, setMessage] = useState<string | null>(null);

  const t = board ? templateById(board.templateId) : null;
  const fills = useMemo(() => board?.fills ?? {}, [board]);
  const refs = useMemo(() => [...Object.values(fills).map((f) => f.photo), ...(bank.items ?? []).map((i) => i.ref)], [fills, bank.items]);
  const urls = usePhotoUrls(refs);
  const used = useMemo(() => {
    const at = new Map<string, number>();
    t?.slots.forEach((s, i) => {
      const f = fills[s.id];
      if (f) at.set(refKey(f.photo), i + 1);
    });
    return at;
  }, [fills, t]);
  const selFill = selected ? fills[selected] : undefined;
  const selIndex = t && selected ? t.slots.findIndex((s) => s.id === selected) : -1;
  const shown = message ?? bank.notice;
  const { setNotice } = bank;
  const loaded = board !== null;

  useEffect(() => {
    if (!shown) return;
    const id = window.setTimeout(() => {
      setMessage(null);
      setNotice(null);
    }, 4500);
    return () => window.clearTimeout(id);
  }, [shown, setNotice]);

  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener("gesturestart", stop);
    return () => el.removeEventListener("gesturestart", stop);
  }, [loaded]);

  function setFill(id: string, fill: SlotFill) {
    update((b) => ({ ...b, fills: { ...b.fills, [id]: fill } }));
  }

  function markFresh(ids: string[]) {
    setFresh((prev) => {
      const next = new Set(prev);
      ids.forEach((i) => next.add(i));
      return next;
    });
  }

  function pinchTarget(ox: number, oy: number) {
    const b = get();
    const hit = document.elementFromPoint(ox, oy)?.closest<HTMLElement>("[data-slot]")?.dataset.slot;
    const id = selected ?? hit;
    const f = id && b ? b.fills[id] : undefined;
    if (!id || !f) return undefined;
    if (id !== selected) setSelected(id);
    return { id, scale: f.scale };
  }

  useGesture(
    {
      onPinchStart: () => {
        pinching.current = true;
      },
      onPinch: ({ movement: [ratio], origin: [ox, oy], memo }) => {
        const m: { id: string; scale: number } | undefined = memo ?? pinchTarget(ox, oy);
        if (!m) return undefined;
        const slot = t?.slots.find((s) => s.id === m.id);
        if (!slot) return m;
        update((b) => {
          const f = b.fills[m.id];
          return f ? { ...b, fills: { ...b.fills, [m.id]: nudgeFill(slot, f, { scale: m.scale * ratio }) } } : b;
        });
        return m;
      },
      onPinchEnd: () => {
        pinching.current = false;
      },
    },
    { target: boardRef, eventOptions: { passive: false } },
  );

  function pick(item: PhotoItem) {
    const b = get();
    if (!b || !t) return;
    const home = slotOf(b, item.ref);
    if (selected) {
      update((cur) => placePhoto(cur, selected, item));
      markFresh(home && home !== selected ? [selected, home] : [selected]);
      setSelected(null);
      return;
    }
    if (home) {
      setSelected(home);
      setMessage(`That one's in spot ${t.slots.findIndex((s) => s.id === home) + 1}. Pick another photo to swap it in.`);
      return;
    }
    const target = firstEmptySlot(b);
    if (!target) {
      setMessage("Every spot is full. Tap a spot on the board, then pick a photo for it.");
      return;
    }
    update((cur) => tape(cur, target, item));
    markFresh([target]);
  }

  async function addFiles(files: File[]) {
    const added = await bank.add(files);
    const b = get();
    if (!b || added.length === 0) return;
    let next: BoardData = b;
    const ids: string[] = [];
    let start = selected && !b.fills[selected] ? selected : null;
    for (const item of added) {
      const id = start ?? firstEmptySlot(next);
      start = null;
      if (!id) break;
      next = tape(next, id, item);
      ids.push(id);
    }
    if (ids.length === 0) return;
    update(() => next);
    markFresh(ids);
    setSelected(null);
  }

  async function done() {
    await flush();
    router.push(boardHref("/board/export", year, currentYear));
  }

  const filled = board ? filledCount(board) : 0;
  const total = t?.slots.length ?? 0;

  return (
    <main className="relative isolate flex h-dvh flex-col overflow-hidden bg-ink text-white">
      <div className="hidden px-10 lg:block">
        <SiteBar current="board" dark className="mx-auto max-w-[1600px]" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row lg:items-stretch lg:justify-center lg:gap-14 lg:px-10 lg:pb-6">
        <div className="relative isolate flex min-h-0 flex-1 flex-col lg:max-w-[640px]">
          <Glow
            color="#3B5BFF"
            strength={0.5}
            drift
            className="top-[100px] left-1/2 -z-10 h-[340px] w-[380px] -translate-x-1/2 lg:h-[520px] lg:w-[560px]"
          />
          <div className="flex items-center justify-between px-4 pt-[max(16px,env(safe-area-inset-top))]">
            <Link
              href={boardHref("/board", year, currentYear)}
              aria-label="Back to layouts"
              className="grid size-11 place-items-center rounded-full text-white"
            >
              <ArrowLeft />
            </Link>
            <span className="text-[13px] font-bold text-white/80" aria-live="polite">
              {board ? `${filled} of ${total} taped` : "Opening…"}
            </span>
            <Button variant="white" size="sm" onClick={done} disabled={filled === 0}>
              Done
            </Button>
          </div>

          <div
            className="relative min-h-0 flex-1 [container-type:size]"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelected(null);
            }}
          >
            <div
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{ width: "min(100cqw - 48px, (100cqh - 28px) * 0.5625, 460px)" }}
            >
              {board && t ? (
                <BoardView
                  ref={boardRef}
                  data={board}
                  year={year}
                  urls={urls}
                  className="touch-none shadow-[0_20px_44px_rgba(0,0,0,.45)]"
                  shadow={false}
                  onQuote={() => setSheet("quote")}
                  onTitle={() => setSheet("title")}
                  renderSlot={(slot, i) => (
                    <EditorSlot
                      key={slot.id}
                      slot={slot}
                      index={i}
                      fill={fills[slot.id]}
                      url={fills[slot.id] ? urls[refKey(fills[slot.id].photo)] : undefined}
                      selected={selected === slot.id}
                      animate={fresh.has(slot.id)}
                      boardRef={boardRef}
                      pinching={pinching}
                      onSelect={() => setSelected(slot.id)}
                      onChange={(f) => setFill(slot.id, f)}
                    />
                  )}
                />
              ) : (
                <div className="aspect-[9/16] w-full bg-white/5" />
              )}
            </div>
          </div>
        </div>

        <div className="relative lg:flex lg:w-[420px] lg:flex-none lg:flex-col lg:justify-center">
          {shown && (
            <p
              role="status"
              className="absolute inset-x-4 -top-12 mx-auto w-fit rounded-full bg-white px-4 py-2.5 text-center text-[13px] font-bold text-ink shadow-lift lg:static lg:mb-3"
            >
              {shown}
            </p>
          )}
          <Tray
            items={bank.items}
            urls={urls}
            used={used}
            adding={bank.adding}
            heading={selFill ? `Photo ${selIndex + 1}` : selected ? `Spot ${selIndex + 1}` : "Memory bank"}
            hint={
              selFill ? (
                <span className="flex items-center gap-3">
                  Tap a photo to swap
                  <button
                    type="button"
                    className="min-h-8 font-bold text-ink underline underline-offset-4"
                    onClick={() => selected && update((b) => untape(b, selected))}
                  >
                    Remove
                  </button>
                </span>
              ) : selected ? (
                "Tap a photo to put it here"
              ) : bank.items && bank.items.length === 0 ? (
                "Add photos from your phone to start"
              ) : (
                "Tap a photo to add it to your board"
              )
            }
            onPick={pick}
            onFiles={addFiles}
          >
            {selFill && selected && t ? (
              <>
                <label className="flex min-h-11 flex-1 items-center gap-3 rounded-full bg-page px-4 text-[12px] font-bold text-muted">
                  Zoom
                  <input
                    type="range"
                    min={1}
                    max={MAX_SCALE}
                    step={0.01}
                    value={selFill.scale}
                    onChange={(e) => {
                      const slot = t.slots[selIndex];
                      setFill(selected, nudgeFill(slot, selFill, { scale: Number(e.target.value) }));
                    }}
                    className="h-11 flex-1 accent-accent"
                  />
                </label>
                <Button variant="ink" size="md" onClick={() => setSelected(null)}>
                  Done
                </Button>
              </>
            ) : (
              <>
                <button type="button" className={soft} onClick={() => setSheet("quote")}>
                  Quote
                </button>
                <button type="button" className={soft} onClick={() => setSheet("title")}>
                  Title
                </button>
                <button type="button" className={soft} onClick={() => setSheet("layout")}>
                  Layout
                </button>
              </>
            )}
          </Tray>
        </div>
      </div>

      {board && (
        <>
          <TextSheet
            open={sheet === "quote"}
            onOpenChange={(o) => setSheet(o ? "quote" : null)}
            title={`Your word for ${year}`}
            description="One word or a short line. It sits in the circle."
            label="Word of the year"
            value={board.quote}
            max={QUOTE_MAX}
            placeholder="Grace."
            onSave={(v) => {
              update((b) => ({ ...b, quote: v }));
              setSheet(null);
            }}
          />
          <TextSheet
            open={sheet === "title"}
            onOpenChange={(o) => setSheet(o ? "title" : null)}
            title="Name your board"
            description="Short and loud works best."
            label="Title"
            value={board.title}
            max={TITLE_MAX}
            placeholder={`My ${year}`}
            onSave={(v) => {
              update((b) => ({ ...b, title: v || `My ${year}` }));
              setSheet(null);
            }}
          />
          <LayoutSheet
            open={sheet === "layout"}
            onOpenChange={(o) => setSheet(o ? "layout" : null)}
            current={board.templateId}
            year={year}
            onPick={(id) => {
              update((b) => (b.templateId === id ? b : switchTemplate(b, templateById(id))));
              setSelected(null);
              setSheet(null);
            }}
          />
        </>
      )}
    </main>
  );
}
