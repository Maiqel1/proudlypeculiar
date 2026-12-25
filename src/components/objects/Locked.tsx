import { cn } from "@/lib/cn";
import { useSvgIds } from "@/lib/svg";
import { DateJarObj } from "./DateJarObj";
import { MagazineObj } from "./MagazineObj";

const INK = "#0B1026";
const ACCENT = "#3B5BFF";
const CREAM = "#FFF8EA";
const BOW = "M40 25 C20 2 4 8 10 22 C14 30 30 28 40 25 C50 28 66 30 70 22 C76 8 60 2 40 25 Z";

type WrappedJarProps = { daysLeft?: number; className?: string };

export function WrappedJar({ daysLeft, className }: WrappedJarProps) {
  const big = (daysLeft ?? 0) >= 100;
  return (
    <div className={cn("relative aspect-[200/240] origin-[50%_96%] motion-safe:animate-tug", className)}>
      <DateJarObj className="size-full" />
      <svg viewBox="0 0 200 240" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
        <rect x="56" y="50" width="88" height="14" rx="2" fill={ACCENT} stroke={INK} strokeWidth="2.5" />
        <rect x="93" y="18" width="14" height="48" rx="2" fill={ACCENT} stroke={INK} strokeWidth="2.5" />
        <path d={BOW} transform="translate(100 22) scale(1.3) translate(-40 -25)" fill={ACCENT} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <rect x="93" y="16" width="14" height="12" rx="4" fill={ACCENT} stroke={INK} strokeWidth="2.5" />
        {daysLeft !== undefined && (
          <g className="motion-safe:animate-swing" style={{ transformOrigin: "141px 58px" }}>
            <path d="M141 58 Q154 66 160 92" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
            <path
              d="M138 98 L148 86 H172 L182 98 V138 Q182 142 178 142 H142 Q138 142 138 138 Z"
              fill={CREAM}
              stroke={INK}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <circle cx="160" cy="95" r="3" fill="none" stroke={INK} strokeWidth="2" />
            <text x="160" y="125" textAnchor="middle" fontFamily="inherit" fontWeight="900" fontSize={big ? 17 : 24} letterSpacing="-1" fill={INK}>
              {daysLeft}
            </text>
            <text x="160" y="136" textAnchor="middle" fontFamily="inherit" fontWeight="700" fontSize="8" letterSpacing="1.6" fill={INK}>
              {daysLeft === 1 ? "DAY" : "DAYS"}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

export function SealedMagazine({ className }: { className?: string }) {
  const id = useSvgIds();
  return (
    <div className={cn("relative aspect-[200/240]", className)}>
      <div className="size-full [clip-path:inset(-40%_-10%_2%_-10%)]">
        <div className="size-full motion-safe:animate-peek">
          <MagazineObj className="size-full" />
        </div>
      </div>
      <svg viewBox="0 0 200 240" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id={id("glow")}>
            <stop offset="0" stopColor={ACCENT} stopOpacity=".6" />
            <stop offset="1" stopColor={ACCENT} stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="100" cy="238" rx="90" ry="6" fill={INK} opacity=".14" />
        <rect x="6" y="140" width="188" height="96" rx="10" fill={CREAM} stroke={INK} strokeWidth="2.5" />
        <path d="M8 234 L86 184 M192 234 L114 184" stroke={INK} strokeWidth="2" strokeLinecap="round" opacity=".22" />
        <path
          d="M6 146 Q6 140 12 140 H188 Q194 140 194 146 L104 198 Q100 200 96 198 Z"
          fill={CREAM}
          stroke={INK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="100" cy="194" r="40" fill={`url(#${id("glow")})`} className="motion-safe:animate-breathe" />
        <circle cx="100" cy="194" r="17" fill={ACCENT} stroke={INK} strokeWidth="2.5" />
        <text x="100" y="199" textAnchor="middle" fontFamily="inherit" fontWeight="900" fontSize="14" letterSpacing="-0.6" fill="#FFFFFF">
          pp
        </text>
      </svg>
    </div>
  );
}
