import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { rgba } from "@/lib/color";

type GlowProps = {
  color?: string;
  strength?: number;
  drift?: boolean | "slow";
  className?: string;
  style?: CSSProperties;
};

export function Glow({ color = "#3B5BFF", strength = 0.6, drift = false, className, style }: GlowProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute rounded-full",
        drift === true && "motion-safe:animate-drift",
        drift === "slow" && "motion-safe:animate-drift-slow",
        className,
      )}
      style={{
        background: `radial-gradient(closest-side, ${rgba(color, strength)} 0%, ${rgba(color, strength * 0.55)} 45%, ${rgba(color, 0)} 100%)`,
        ...style,
      }}
    />
  );
}

type PanelProps = { children: ReactNode; className?: string; as?: "section" | "div" };

export function NightPanel({ children, className, as: Tag = "section" }: PanelProps) {
  return (
    <Tag className={cn("relative isolate overflow-hidden bg-ink text-white", className)}>
      <Glow color="#3B5BFF" strength={0.75} drift className="-top-48 left-[8%] -z-10 h-[420px] w-[560px]" />
      <Glow color="#2E7DFF" strength={0.35} drift="slow" className="-right-32 -bottom-40 -z-10 h-[340px] w-[440px]" />
      {children}
    </Tag>
  );
}

export function Tile({ children, className, dark = false }: { children: ReactNode; className?: string; dark?: boolean }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-tile p-3.5",
        dark ? "bg-ink text-white" : "border border-line bg-card text-ink",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Eyebrow({ children, className, tone = "muted" }: { children: ReactNode; className?: string; tone?: "muted" | "accent" | "dark" }) {
  return (
    <p
      className={cn(
        "eyebrow",
        tone === "muted" && "text-muted",
        tone === "accent" && "text-accent",
        tone === "dark" && "text-white/60",
        className,
      )}
    >
      {children}
    </p>
  );
}
