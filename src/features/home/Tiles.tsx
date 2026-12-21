import Link from "next/link";
import type { ReactNode } from "react";
import { BoardObj } from "@/components/objects/BoardObj";
import { DateJarObj } from "@/components/objects/DateJarObj";
import { JarObj } from "@/components/objects/JarObj";
import { MagazineObj } from "@/components/objects/MagazineObj";
import { NotifyMe } from "@/components/ui/NotifyMe";
import { Glow } from "@/components/ui/Surfaces";
import { Tilt } from "@/components/ui/Tilt";
import { cn } from "@/lib/cn";
import { FEATURES, type FeatureId, type LaunchState } from "@/lib/launch";

const TILE = "relative overflow-hidden rounded-tile p-3.5 lg:min-h-[380px] lg:rounded-card lg:p-[22px]";
const OBJ = "h-[140px] w-[120px] self-center lg:h-[220px] lg:w-[190px]";

function objectFor(id: FeatureId, year: number) {
  if (id === "board") return <BoardObj year={year} className="size-full" />;
  if (id === "jar") return <JarObj year={year} className="size-full" />;
  if (id === "dates") return <DateJarObj className="size-full" />;
  return <MagazineObj className="size-full" />;
}

function OpenTile({ id, year }: { id: FeatureId; year: number }) {
  const f = FEATURES[id];
  return (
    <Tilt className="h-full">
      <Link
        href={f.href}
        className={cn(
          TILE,
          "group flex h-[236px] flex-col justify-between border border-line bg-card text-ink lg:h-full",
          "transition-transform duration-200 ease-spring active:scale-[0.97]",
        )}
      >
        <div
          className={cn(
            OBJ,
            "mt-2 lg:mt-6",
            "transition-transform duration-300 ease-spring group-hover:-translate-y-2 group-hover:-rotate-4 group-hover:scale-105",
            "group-focus-visible:-translate-y-2 group-focus-visible:-rotate-4 motion-reduce:transition-none",
          )}
        >
          {objectFor(id, year)}
        </div>
        <span>
          <span className="block text-[15px] font-extrabold tracking-[-0.02em] lg:text-[21px] lg:tracking-[-0.03em]">{f.name}</span>
          <span className="hidden text-[14px] font-medium text-muted lg:block">{f.teaser}</span>
        </span>
      </Link>
    </Tilt>
  );
}

function SoonFooter({ id, onDark, label }: { id: "dates" | "cover-story"; onDark?: boolean; label: ReactNode }) {
  const f = FEATURES[id];
  return (
    <div className="relative">
      <span className={cn("eyebrow block tracking-[0.12em] lg:tracking-[0.14em]", onDark ? "text-white/60" : "text-muted")}>{label}</span>
      <span className="mt-0.5 block text-[15px] font-extrabold tracking-[-0.02em] lg:mt-1 lg:text-[21px] lg:tracking-[-0.03em]">{f.name}</span>
      <div className="mt-2.5 lg:mt-3.5">
        <NotifyMe feature={id} featureName={f.name} opensPhrase={f.opensPhrase} onDark={onDark} />
      </div>
    </div>
  );
}

function Bow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 50" className={className} aria-hidden="true">
      <path d="M40 25 C20 2 4 8 10 22 C14 30 30 28 40 25 C50 28 66 30 70 22 C76 8 60 2 40 25 Z" fill="#3B5BFF" />
      <circle cx="40" cy="25" r="6" fill="#2A47E0" />
    </svg>
  );
}

function SoloDateSoon({ daysLeft }: { daysLeft: number }) {
  return (
    <div className={cn(TILE, "flex h-[270px] flex-col justify-end border border-line bg-card lg:h-full")}>
      <div className="absolute top-[18px] left-1/2 h-[108px] w-[92px] -translate-x-1/2 motion-safe:animate-peek lg:top-[34px] lg:h-[164px] lg:w-[140px]">
        <DateJarObj className="size-full" />
      </div>
      <div aria-hidden="true" className="absolute top-0 left-1/2 h-[140px] w-2.5 -translate-x-1/2 bg-accent lg:h-[210px] lg:w-3" />
      <div aria-hidden="true" className="absolute inset-x-0 top-[74px] h-2.5 bg-accent lg:top-[112px] lg:h-3" />
      <Bow className="absolute top-[60px] left-1/2 h-[38px] w-[60px] -translate-x-1/2 lg:top-[94px] lg:h-[49px] lg:w-[78px]" />
      <div className="absolute top-[84px] right-3 origin-top rounded-lg bg-ink px-2 py-[5px] text-center text-white motion-safe:animate-swing lg:top-[124px] lg:right-[22px] lg:rounded-[10px] lg:px-2.5 lg:py-[7px]">
        <strong className="block text-[18px] leading-none font-black lg:text-[24px]">{daysLeft}</strong>
        <span className="text-[9px] font-bold tracking-[0.12em] lg:text-[10px] lg:tracking-[0.14em]">{daysLeft === 1 ? "DAY" : "DAYS"}</span>
      </div>
      <SoonFooter
        id="dates"
        label={
          <>
            <span className="hidden lg:inline">UNWRAPS </span>
            {FEATURES.dates.soonLabel}
          </>
        }
      />
    </div>
  );
}

function CoverStorySoon() {
  return (
    <div className={cn(TILE, "isolate flex h-[270px] flex-col justify-end bg-ink text-white lg:h-full")}>
      <Glow color="#3B5BFF" strength={0.6} className="-top-16 left-1/2 -z-10 h-[200px] w-[260px] -translate-x-1/2 lg:-top-24 lg:h-[280px] lg:w-[360px]" />
      <div className="absolute -top-1.5 left-1/2 h-[130px] w-[112px] -translate-x-1/2 motion-safe:animate-peek lg:top-1 lg:h-[196px] lg:w-[168px]">
        <MagazineObj className="size-full" />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-[96px] bottom-0 bg-ink [clip-path:polygon(0_0,50%_20%,100%_0,100%_100%,0_100%)] lg:top-[140px] lg:[clip-path:polygon(0_0,50%_18%,100%_0,100%_100%,0_100%)]"
      />
      <span
        aria-hidden="true"
        className="absolute top-[104px] left-1/2 grid size-10 -translate-x-1/2 place-items-center rounded-full bg-accent text-[13px] font-black tracking-[-0.04em] shadow-[0_0_20px_rgba(59,91,255,.6)] lg:top-[150px] lg:size-12 lg:text-[15px]"
      >
        pp
      </span>
      <SoonFooter
        id="cover-story"
        onDark
        label={
          <>
            <span className="hidden lg:inline">SEALED TILL </span>
            {FEATURES["cover-story"].soonLabel}
          </>
        }
      />
    </div>
  );
}

type TilesProps = { launch: Record<FeatureId, LaunchState>; year: number };

export function Tiles({ launch, year }: TilesProps) {
  const ids: FeatureId[] = ["board", "jar", "dates", "cover-story"];

  return (
    <section aria-labelledby="pick" className="relative pt-9 lg:pt-[72px]">
      <h2 id="pick" className="display mb-3.5 text-[32px] lg:mb-6 lg:text-[clamp(32px,3.4vw,48px)]">
        Pick a thing.
      </h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {ids.map((id) => {
          if (launch[id].open) return <OpenTile key={id} id={id} year={year} />;
          if (id === "dates") return <SoloDateSoon key={id} daysLeft={launch.dates.daysLeft} />;
          return <CoverStorySoon key={id} />;
        })}
      </div>
    </section>
  );
}
