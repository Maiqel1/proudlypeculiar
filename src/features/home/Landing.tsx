import type { ReactNode } from "react";
import { BoardObj } from "@/components/objects/BoardObj";
import { DateJarObj } from "@/components/objects/DateJarObj";
import { JarObj } from "@/components/objects/JarObj";
import { SealedMagazine, WrappedJar } from "@/components/objects/Locked";
import { MagazineObj } from "@/components/objects/MagazineObj";
import { NoteChip } from "@/components/objects/Note";
import { ButtonLink } from "@/components/ui/Button";
import { NotifyMe } from "@/components/ui/NotifyMe";
import { Glow, NightPanel } from "@/components/ui/Surfaces";
import { Tilt } from "@/components/ui/Tilt";
import { SignInButton } from "@/features/auth/SignInButton";
import { DEFAULT_CATEGORIES } from "@/features/jar/model";
import { cn } from "@/lib/cn";
import { FEATURES, type FeatureId, type LaunchState } from "@/lib/launch";
import { PAPER } from "@/lib/palette";
import { Hero } from "./Hero";
import { SessionRefresh } from "./SessionRefresh";
import { SiteFooter, SiteHeader } from "./SiteChrome";
import { WhoWeAre } from "./WhoWeAre";

type Row = {
  id: FeatureId;
  line: string;
  body: string;
  cta: { href: string; label: string };
  object: ReactNode;
  dark?: boolean;
  extra?: ReactNode;
};

function JarKey() {
  return (
    <ul className="flex flex-col gap-2">
      {DEFAULT_CATEGORIES.map((c) => (
        <li key={c.id} className="flex items-center gap-3 text-[14px] font-bold text-white/85 lg:text-[16px]">
          <NoteChip color={PAPER[c.color]} className="scale-[.8]" />
          {c.label}
        </li>
      ))}
    </ul>
  );
}

function rows(boardYear: number, jarYear: number): Row[] {
  return [
    {
      id: "board",
      line: "Your year, in one collage.",
      body: "Pick a layout, tape in your best photos from the year and add a few words of your own. Save it as an image, ready for your story.",
      cta: { href: "/board", label: "Pick your layout" },
      object: <BoardObj year={boardYear} className="h-auto w-full" />,
    },
    {
      id: "jar",
      line: "One folded note at a time.",
      body: "Write down something good, give it a colour, fold it up and drop it in. On a hard day, shake the jar and read one back.",
      cta: { href: "/jar?write=1", label: "Write your first note" },
      object: <JarObj year={jarYear} className="h-auto w-full" />,
      dark: true,
      extra: <JarKey />,
    },
    {
      id: "dates",
      line: "Take yourself out. The jar picks where.",
      body: "Shake the jar for a date with yourself, from a quiet night in to a proper treat. Say yes, go, then log how it went with a photo or two.",
      cta: { href: "/dates", label: "Shake the jar" },
      object: <DateJarObj className="h-auto w-full" />,
    },
    {
      id: "cover-story",
      line: "A magazine about one person, written by everyone who loves them.",
      body: "Their people write the letters and send the photos. Make it yourself with our template, or we design it for you and send it as a file or in print.",
      cta: { href: "/cover-story", label: "Get your Cover Story" },
      object: <MagazineObj className="h-auto w-full" />,
    },
  ];
}

function lockedObject(id: FeatureId, daysLeft: number) {
  if (id === "dates") return <WrappedJar daysLeft={daysLeft} className="w-full" />;
  if (id === "cover-story") return <SealedMagazine className="w-full" />;
  return null;
}

function FeatureRow({ row, state, flip }: { row: Row; state: LaunchState; flip: boolean }) {
  const f = FEATURES[row.id];
  const dark = row.dark ?? false;
  const locked = state.open ? null : lockedObject(row.id, state.daysLeft);
  return (
    <article
      aria-labelledby={`f-${row.id}`}
      className={cn(
        "relative isolate grid overflow-hidden rounded-card border lg:min-h-[560px] lg:grid-cols-2 lg:rounded-panel",
        dark ? "border-transparent bg-ink text-white" : "border-line bg-card text-ink",
      )}
    >
      {dark && <Glow color="#3B5BFF" strength={0.6} drift className="top-[8%] -left-24 -z-10 h-[420px] w-[520px]" />}
      <div className={cn("grid place-items-center px-6 pt-10 pb-2 lg:p-14", flip && "lg:order-2")}>
        <Tilt className="w-[min(230px,58vw)] lg:w-[min(360px,78%)]">
          {locked ?? (
            <div className="motion-safe:animate-bob" style={{ animationDelay: flip ? "-1.4s" : "0s" }}>
              {row.object}
            </div>
          )}
        </Tilt>
      </div>
      <div className="flex flex-col justify-center gap-4 px-6 pt-6 pb-9 lg:gap-5 lg:px-14 lg:py-16">
        <h3 id={`f-${row.id}`} className="display text-[40px] sm:text-[52px] lg:text-[clamp(48px,4.4vw,76px)]">
          {f.name}
        </h3>
        <p className="text-[18px] leading-[1.25] font-extrabold tracking-[-0.02em] lg:text-[24px]">{row.line}</p>
        <p className={cn("max-w-[46ch] text-[15px] leading-[1.6] font-medium lg:text-[18px]", dark ? "text-white/75" : "text-muted")}>{row.body}</p>
        {row.extra}
        <div className="mt-3">
          {state.open ? (
            <ButtonLink href={row.cta.href} variant={dark ? "white" : "ink"} arrow block="sm">
              {row.cta.label}
            </ButtonLink>
          ) : (
            <div className="flex max-w-[420px] flex-col gap-3">
              <p className={cn("text-[15px] font-extrabold lg:text-[17px]", dark ? "text-white" : "text-ink")}>Opens {f.opensPhrase}.</p>
              <NotifyMe feature={row.id as "dates" | "cover-story"} featureName={f.name} opensPhrase={f.opensPhrase} onDark={dark} />
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

type LandingProps = { boardYear: number; jarYear: number; launch: Record<FeatureId, LaunchState> };

export function Landing({ boardYear, jarYear, launch }: LandingProps) {
  return (
    <div className="relative isolate overflow-x-clip">
      <SessionRefresh expect="out" />
      <Glow color="#CFDAFF" strength={0.85} drift className="top-[600px] -left-40 -z-10 h-[440px] w-[520px] lg:top-[860px] lg:-left-[10%] lg:h-[600px] lg:w-[820px]" />
      <div className="mx-auto max-w-[1600px] px-[18px] sm:px-8 lg:px-[clamp(40px,4vw,72px)]">
        <SiteHeader />
        <main>
          <Hero
            actions={
              <>
                <SignInButton variant="white" arrow block="lg">
                  Get started
                </SignInButton>
                <ButtonLink href="#inside" variant="outline-dark" block="lg">
                  See what&apos;s inside
                </ButtonLink>
              </>
            }
          />

          <section id="inside" aria-labelledby="inside-heading" className="scroll-mt-6 pt-12 lg:pt-[96px]">
            <h2 id="inside-heading" className="display text-[32px] sm:text-[40px] lg:text-[clamp(40px,3.4vw,56px)]">
              What&apos;s inside.
            </h2>
            <div className="mt-5 flex flex-col gap-4 lg:mt-8 lg:gap-6">
              {rows(boardYear, jarYear).map((row, i) => (
                <FeatureRow key={row.id} row={row} state={launch[row.id]} flip={i % 2 === 1} />
              ))}
            </div>
          </section>

          <WhoWeAre />

          <NightPanel className="mt-16 rounded-card px-6 py-14 text-center lg:mt-[120px] lg:rounded-panel lg:py-24">
            <h2 className="display text-[44px] sm:text-[60px] lg:text-[clamp(64px,6.4vw,112px)]">
              Your place
              <br />
              is waiting.
            </h2>
            <p className="mx-auto mt-5 max-w-[44ch] text-[16px] leading-[1.55] font-medium text-white/75 lg:text-[19px]">
              Sign in with Google or your email, and everything you make stays in your account.
            </p>
            <div className="mt-8 flex justify-center">
              <SignInButton variant="white" arrow block="sm">
                Sign in
              </SignInButton>
            </div>
          </NightPanel>
        </main>
        <SiteFooter />
      </div>
    </div>
  );
}
