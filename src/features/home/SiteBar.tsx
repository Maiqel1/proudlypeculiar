"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { BoardObj } from "@/components/objects/BoardObj";
import { DateJarObj } from "@/components/objects/DateJarObj";
import { JarObj } from "@/components/objects/JarObj";
import { MagazineObj } from "@/components/objects/MagazineObj";
import { ChevronDown, Instagram } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/Sheet";
import { Wordmark } from "@/components/ui/Wordmark";
import { cn } from "@/lib/cn";
import { FEATURES, launchState, type FeatureId } from "@/lib/launch";
import { instagramUrl } from "@/lib/site";

const ORDER: FeatureId[] = ["board", "jar", "dates", "cover-story"];

const OBJECTS: Record<FeatureId, ReactNode> = {
  board: <BoardObj className="h-[78px] w-auto" />,
  jar: <JarObj className="h-[78px] w-auto" label="" />,
  dates: <DateJarObj className="h-[78px] w-auto" />,
  "cover-story": <MagazineObj className="h-[78px] w-auto" />,
};

type SiteBarProps = {
  current?: FeatureId;
  dark?: boolean;
  className?: string;
};

export function SiteBar({ current, dark = false, className }: SiteBarProps) {
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(0);

  return (
    <header className={cn("relative z-20 flex items-center justify-between gap-4 py-3.5 lg:py-[18px]", dark ? "text-white" : "text-ink", className)}>
      <Link href="/" aria-label="Proudly Peculiar Place, home" className="flex min-h-11 items-center">
        <Wordmark onDark={dark} className="lg:text-[20px] lg:tracking-[-0.045em]" />
      </Link>

      <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
        {ORDER.map((id) => {
          const on = id === current;
          return (
            <Link
              key={id}
              href={FEATURES[id].href}
              aria-current={on ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center rounded-full px-4 text-[15px] font-semibold transition-[color,transform] duration-200 ease-spring hover:-translate-y-0.5",
                on && (dark ? "bg-white font-bold text-ink" : "bg-ink font-bold text-white"),
                !on && (dark ? "text-white/80 hover:text-white" : "text-ink hover:text-accent"),
              )}
            >
              {FEATURES[id].name}
            </Link>
          );
        })}
        <a
          href={instagramUrl()}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Proudly Peculiar on Instagram"
          className={cn(
            "ml-2 grid size-11 place-items-center rounded-full border transition-transform duration-200 ease-spring hover:-translate-y-0.5",
            dark ? "border-white/25" : "border-line bg-white",
          )}
        >
          <Instagram size={18} />
        </a>
      </nav>

      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setNow(Date.now());
          setOpen(true);
        }}
        className={cn(
          "flex min-h-11 items-center gap-1.5 rounded-full border pr-3 pl-4 text-[13px] font-extrabold transition-transform duration-200 ease-spring active:scale-95 lg:hidden",
          dark ? "border-white/25 text-white" : "border-line bg-white text-ink",
        )}
      >
        {current ? FEATURES[current].name : "Menu"}
        <ChevronDown size={16} />
      </button>

      <Sheet open={open} onOpenChange={setOpen} title="Where to?">
        <ul className="grid grid-cols-2 gap-2.5">
          {ORDER.map((id) => {
            const f = FEATURES[id];
            const state = launchState(f, now);
            const on = id === current;
            return (
              <li key={id}>
                <Link
                  href={f.href}
                  onClick={() => setOpen(false)}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex h-[168px] flex-col justify-between rounded-[22px] border p-3.5 transition-transform duration-200 ease-spring active:scale-[0.97]",
                    on ? "border-ink bg-white shadow-[0_0_0_1.5px_var(--color-ink)]" : "border-line bg-page",
                  )}
                >
                  <span aria-hidden="true" className="mt-1 flex h-[78px] justify-center">
                    {OBJECTS[id]}
                  </span>
                  <span>
                    <span className="block text-[15px] leading-tight font-black tracking-[-0.03em]">{f.name}</span>
                    {!state.open && <span className="mt-0.5 block text-[12px] font-semibold text-muted">Opens {f.opensPhrase}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="flex min-h-12 items-center justify-center rounded-full bg-ink text-[14px] font-extrabold text-white"
          >
            Home
          </Link>
          <a
            href={instagramUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-12 items-center justify-center gap-2 rounded-full border border-line text-[14px] font-extrabold"
          >
            <Instagram size={17} />
            Instagram
          </a>
        </div>
      </Sheet>
    </header>
  );
}
