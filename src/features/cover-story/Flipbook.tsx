"use client";

import type { PageFlip } from "page-flip";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { useCalmMotion } from "@/lib/useCalmMotion";
import { PageView } from "./PageView";
import { pageLabel, pageTone, type IssueMeta, type Page } from "./pages";

type FlipbookProps = {
  pages: Page[];
  meta: IssueMeta;
  urls: Record<string, string>;
  watermark?: boolean;
  className?: string;
};

const HARD = new Set<Page["kind"]>(["cover", "back"]);

export function Flipbook({ pages, meta, urls, watermark = false, className }: FlipbookProps) {
  const reduced = useCalmMotion();
  const source = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLOListElement>(null);
  const book = useRef<PageFlip | null>(null);
  const indexRef = useRef(0);
  const [index, setIndex] = useState(0);
  const [landscape, setLandscape] = useState(false);
  const [ready, setReady] = useState(false);
  const [touched, setTouched] = useState(false);
  const signature = JSON.stringify([pages, urls, watermark]);
  const count = pages.length;
  const current = Math.min(index, count - 1);

  useEffect(() => {
    indexRef.current = current;
  });

  useEffect(() => {
    if (reduced) return;
    const src = source.current;
    const mount = host.current;
    if (!src || !mount) return;
    let cancelled = false;
    let pf: PageFlip | null = null;
    const el = document.createElement("div");
    import("page-flip").then(({ PageFlip }) => {
      if (cancelled) return;
      mount.append(el);
      const leaves = Array.from(src.children, (n) => n.cloneNode(true) as HTMLElement);
      pf = new PageFlip(el, {
        width: 420,
        height: 596,
        size: "stretch",
        minWidth: 250,
        maxWidth: 480,
        minHeight: 355,
        maxHeight: 681,
        startPage: Math.min(indexRef.current, leaves.length - 1),
        showCover: true,
        maxShadowOpacity: 0.45,
        flippingTime: 850,
        mobileScrollSupport: true,
      });
      pf.loadFromHTML(leaves);
      pf.on("flip", (e) => {
        setIndex(Number(e.data));
        setTouched(true);
      });
      pf.on("changeOrientation", (e) => setLandscape(e.data === "landscape"));
      setLandscape(pf.getOrientation() === "landscape");
      setIndex(pf.getCurrentPageIndex());
      setReady(true);
      book.current = pf;
    });
    return () => {
      cancelled = true;
      book.current = null;
      pf?.destroy();
      el.remove();
    };
  }, [signature, reduced]);

  useEffect(() => {
    const list = strip.current;
    const thumb = list?.querySelector<HTMLElement>(`[data-no="${current}"]`);
    if (!list || !thumb) return;
    list.scrollTo({ left: thumb.offsetLeft - list.clientWidth / 2 + thumb.clientWidth / 2, behavior: reduced ? "auto" : "smooth" });
  }, [current, reduced]);

  function go(n: number) {
    const target = Math.max(0, Math.min(count - 1, n));
    setTouched(true);
    if (book.current) book.current.flip(target);
    else setIndex(target);
  }

  function step(dir: 1 | -1) {
    setTouched(true);
    if (book.current) {
      if (dir > 0) book.current.flipNext();
      else book.current.flipPrev();
    } else setIndex((i) => Math.max(0, Math.min(count - 1, i + dir)));
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      step(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(-1);
    }
  }

  const spread = landscape && current > 0 && current < count - 1;
  const shown = spread ? `${current}–${Math.min(current + 1, count - 1)}` : String(current);
  const isShown = (no: number) => no === current || (spread && no === current + 1);

  return (
    <div className={cn("flex flex-col items-center", className)}>
      <div
        role="region"
        aria-roledescription="flipbook"
        aria-label={`${meta.title}. Use the arrow keys to turn the pages.`}
        tabIndex={0}
        onKeyDown={onKey}
        className="relative w-full max-w-[calc((100dvh-250px)*0.705)] min-w-[250px] rounded-[4px] focus-visible:outline-offset-8 sm:max-w-[min(960px,calc((100dvh-250px)*1.41))]"
      >
        <div ref={source} hidden>
          {pages.map((p) => (
            <div key={p.no} data-density={HARD.has(p.kind) ? "hard" : "soft"}>
              <PageView page={p} meta={meta} urls={urls} watermark={watermark} className="size-full shadow-[0_30px_60px_rgba(0,0,0,.45)]" />
            </div>
          ))}
        </div>
        {reduced ? (
          <div className="mx-auto w-full max-w-[480px]">
            <PageView
              page={pages[current]}
              meta={meta}
              urls={urls}
              watermark={watermark}
              className="shadow-[0_30px_60px_rgba(0,0,0,.45)]"
            />
          </div>
        ) : (
          <>
            <div ref={host} className={cn("w-full", ready ? "relative" : "invisible absolute inset-x-0 top-0")} />
            {!ready && (
              <div className="mx-auto w-full max-w-[480px] sm:mr-0 sm:ml-[50%] sm:w-1/2">
                <PageView page={pages[0]} meta={meta} urls={urls} watermark={watermark} />
              </div>
            )}
            {ready && !touched && current === 0 && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-0 bottom-0 size-10 origin-bottom-right motion-safe:animate-curl"
                style={{
                  background: "linear-gradient(315deg, #0B1026 0 50%, #E4E7F0 50% 62%, #fff 100%)",
                  boxShadow: "-3px -3px 6px rgba(0,0,0,.12)",
                }}
              />
            )}
          </>
        )}
      </div>

      <div className="mt-5 flex w-full max-w-[480px] items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => step(-1)}
          disabled={current === 0}
          aria-label="Previous page"
          className="grid size-11 place-items-center rounded-full border border-white/35 text-white transition-transform duration-200 ease-spring active:scale-95 disabled:opacity-35"
        >
          <ArrowLeft />
        </button>
        <span className="text-[12px] font-bold tracking-[0.14em] text-white/75" aria-live="polite">
          {current === 0 ? "COVER" : `PAGE ${shown} OF ${count - 1}`}
        </span>
        <button
          type="button"
          onClick={() => step(1)}
          disabled={current >= count - 1 || (spread && current + 1 >= count - 1)}
          aria-label="Next page"
          className="grid size-11 place-items-center rounded-full bg-white text-ink transition-transform duration-200 ease-spring active:scale-95 disabled:opacity-35"
        >
          <ArrowRight />
        </button>
      </div>
      {!touched && !reduced && <p className="mt-2 text-[12px] font-semibold text-white/60">Grab a corner, or swipe.</p>}

      <ol ref={strip} aria-label="Pages" className="no-scrollbar relative mt-4 flex w-full gap-2 overflow-x-auto px-1 pt-1 pb-2">
        {pages.map((p) => {
          const on = isShown(p.no);
          return (
            <li key={p.no} data-no={p.no} className="shrink-0">
              <button
                type="button"
                onClick={() => go(p.no)}
                aria-current={on ? "page" : undefined}
                className={cn("flex w-[76px] flex-col gap-1.5 text-left text-[11px] font-semibold", on ? "text-white" : "text-white/70")}
              >
                <span
                  className={cn(
                    "block h-[52px] w-full rounded-[6px]",
                    on ? "shadow-[0_0_0_3px_#8FA4FF]" : "shadow-[0_0_0_1px_rgba(255,255,255,.2)]",
                  )}
                  style={{ background: pageTone(p) }}
                />
                <span className="truncate">{pageLabel(p)}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
