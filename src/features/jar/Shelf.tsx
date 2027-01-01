"use client";

import { motion } from "motion/react";
import { useSyncExternalStore } from "react";
import { ShelfJar } from "@/components/objects/ShelfJar";
import { cn } from "@/lib/cn";
import { pop, tapSquash } from "@/lib/motion";

export type ShelfYear = { year: number; papers: string[] };

const WIDTHS: Array<[string, number]> = [
  ["(min-width: 1280px)", 6],
  ["(min-width: 1024px)", 5],
  ["(min-width: 640px)", 4],
];

function subscribe(fn: () => void) {
  const lists = WIDTHS.map(([q]) => window.matchMedia(q));
  lists.forEach((l) => l.addEventListener("change", fn));
  return () => lists.forEach((l) => l.removeEventListener("change", fn));
}

function columns() {
  return WIDTHS.find(([q]) => window.matchMedia(q).matches)?.[1] ?? 3;
}

function notesLine(n: number) {
  if (n === 0) return "Empty";
  return n === 1 ? "1 note" : `${n} notes`;
}

const PANEL_GLOW = "radial-gradient(closest-side, rgba(59,91,255,.45), rgba(59,91,255,.18) 50%, rgba(59,91,255,0))";
const JAR_GLOW = "radial-gradient(closest-side, rgba(255,226,140,.55), rgba(255,226,140,0))";

type ShelfProps = { years: ShelfYear[]; value: number; onPick: (year: number) => void; className?: string };

export function Shelf({ years, value, onPick, className }: ShelfProps) {
  const cols = useSyncExternalStore(subscribe, columns, () => 3);
  const shelves: ShelfYear[][] = [];
  for (let i = 0; i < years.length; i += cols) shelves.push(years.slice(i, i + cols));

  return (
    <div className={cn("relative isolate overflow-hidden rounded-card bg-ink px-3 pt-12 pb-5 text-white sm:px-6 lg:px-10 lg:pt-16 lg:pb-8", className)}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-48 left-1/2 -z-10 h-[460px] w-[820px] max-w-[190%] -translate-x-1/2 rounded-full"
        style={{ background: PANEL_GLOW }}
      />
      <ul aria-label="Your jars" className="flex flex-col gap-12 lg:gap-16">
        {shelves.map((row, r) => (
          <li key={r} className="relative">
            <Plank />
            <ul className="relative flex justify-center">
              {row.map((y) => {
                const on = y.year === value;
                const count = y.papers.length;
                return (
                  <li key={y.year} style={{ width: `${100 / cols}%` }}>
                    <motion.button
                      type="button"
                      onClick={() => onPick(y.year)}
                      aria-pressed={on}
                      aria-label={`${y.year} jar, ${notesLine(count).toLowerCase()}`}
                      whileTap={tapSquash}
                      className="group relative flex w-full flex-col items-center rounded-[18px] px-[9%] outline-offset-4 focus-visible:outline-2 focus-visible:outline-[#8FA4FF]"
                    >
                      <motion.span
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-[6%] left-1/2 aspect-square w-[130%] -translate-x-1/2 rounded-full"
                        style={{ background: JAR_GLOW }}
                        initial={false}
                        animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.6 }}
                        transition={pop}
                      />
                      <motion.span
                        className="relative block w-full"
                        initial={false}
                        animate={{ y: on ? -16 : 0, rotate: on ? -2 : 0 }}
                        transition={pop}
                      >
                        <span className="block transition-transform duration-200 ease-spring group-hover:-translate-y-1">
                          <ShelfJar year={y.year} papers={y.papers} open={on} className="h-auto w-full" />
                        </span>
                      </motion.span>
                      <span className="h-[22px] lg:h-[26px]" />
                      <span
                        className={cn(
                          "mt-2.5 text-[12px] leading-tight font-bold transition-colors sm:text-[13px] lg:text-[15px]",
                          on ? "text-white" : "text-white/60",
                        )}
                      >
                        {notesLine(count)}
                      </span>
                    </motion.button>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Plank() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[calc(10px+1.25em)] text-[12px] sm:text-[13px] lg:text-[15px]">
      <div className="h-[9px] rounded-t-[5px] bg-[#E0B47F] lg:h-[10px]" />
      <div className="h-[13px] rounded-b-[3px] bg-[#C99A62] lg:h-4" style={{ boxShadow: "inset 0 -3px 0 rgba(11,16,38,.18)" }} />
      <div className="absolute inset-x-0 top-full h-5 bg-[linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,0))]" />
      <span className="absolute top-full left-[2.5%] h-4 w-2.5 bg-[#A87B47] [clip-path:polygon(0_0,100%_0,0_100%)] lg:h-6 lg:w-3.5" />
      <span className="absolute top-full right-[2.5%] h-4 w-2.5 bg-[#A87B47] [clip-path:polygon(0_0,100%_0,100%_100%)] lg:h-6 lg:w-3.5" />
    </div>
  );
}
