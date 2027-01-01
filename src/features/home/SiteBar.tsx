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
import { useIsAdmin } from "@/features/admin/useIsAdmin";
import { SignInSheet } from "@/features/auth/SignInSheet";
import { useSession } from "@/features/auth/session";
import { cn } from "@/lib/cn";
import { FEATURES, launchState, type FeatureId } from "@/lib/launch";
import { instagramUrl } from "@/lib/site";
import { supabaseConfigured } from "@/lib/supabase/client";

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
  inAdmin?: boolean;
  className?: string;
};

export function SiteBar({ current, dark = false, inAdmin = false, className }: SiteBarProps) {
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(0);
  const [signIn, setSignIn] = useState(false);
  const session = useSession();
  const out = supabaseConfigured && session.status === "out";
  const admin = useIsAdmin();
  const signInButton = (
    <button
      type="button"
      onClick={() => setSignIn(true)}
      className={cn(
        "flex min-h-11 items-center rounded-full px-4 text-[13px] font-extrabold whitespace-nowrap transition-transform duration-200 ease-spring hover:-translate-y-0.5 active:scale-95 lg:px-5 lg:text-[15px]",
        dark ? "bg-white text-ink" : "bg-ink text-white",
      )}
    >
      Sign in
    </button>
  );

  return (
    <header
      className={cn(
        "relative z-20 flex items-center justify-between gap-4 py-3.5 lg:py-[18px]",
        dark ? "text-white" : "text-ink",
        className,
      )}
    >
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
        {admin && (
          <Link
            href="/admin"
            aria-current={inAdmin ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center rounded-full px-4 text-[15px] font-semibold transition-[color,transform] duration-200 ease-spring hover:-translate-y-0.5",
              inAdmin && (dark ? "bg-white font-bold text-ink" : "bg-ink font-bold text-white"),
              !inAdmin && (dark ? "text-white/80 hover:text-white" : "text-ink hover:text-accent"),
            )}
          >
            Admin
          </Link>
        )}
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
        {out && <span className="ml-2">{signInButton}</span>}
      </nav>

      <div className="flex items-center gap-2 lg:hidden">
        {out && !current && signInButton}
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => {
            setNow(Date.now());
            setOpen(true);
          }}
          className={cn(
            "flex min-h-11 items-center gap-1.5 rounded-full border pr-3 pl-4 text-[13px] font-extrabold whitespace-nowrap transition-transform duration-200 ease-spring active:scale-95",
            dark ? "border-white/25 text-white" : "border-line bg-white text-ink",
          )}
        >
          {current ? FEATURES[current].name : "Menu"}
          <ChevronDown size={16} />
        </button>
      </div>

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
        {out && (
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setSignIn(true);
            }}
            className="mt-3 flex min-h-12 w-full items-center justify-center rounded-full bg-accent text-[14px] font-extrabold text-white"
          >
            Sign in
          </button>
        )}
        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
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
        {admin && (
          <Link
            href="/admin"
            onClick={() => setOpen(false)}
            aria-current={inAdmin ? "page" : undefined}
            className="mt-2.5 flex min-h-12 w-full items-center justify-center rounded-full border border-line text-[14px] font-extrabold"
          >
            Admin
          </Link>
        )}
      </Sheet>
      <SignInSheet
        open={signIn}
        onOpenChange={setSignIn}
        title="Welcome in"
        reason="Sign in to keep your notes, boards and dates in your account, on any phone."
      />
    </header>
  );
}
