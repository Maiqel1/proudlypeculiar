import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { FeatureId } from "@/lib/launch";
import { SiteBar } from "./SiteBar";

type ToolShellProps = {
  current?: FeatureId;
  dark?: boolean;
  inAdmin?: boolean;
  children: ReactNode;
  className?: string;
};

const GLOW = {
  dark: "radial-gradient(closest-side, rgba(59,91,255,.5), rgba(59,91,255,.26) 45%, rgba(59,91,255,0))",
  light: "radial-gradient(closest-side, rgba(211,220,255,.95), rgba(211,220,255,0))",
};

export function ToolShell({ current, dark = false, inAdmin = false, children, className }: ToolShellProps) {
  return (
    <main className={cn("relative isolate min-h-dvh overflow-x-clip", dark ? "bg-ink text-white" : "bg-page text-ink")}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-72 left-[12%] -z-10 h-[620px] w-[900px] max-w-[160vw] rounded-full motion-safe:animate-drift"
        style={{ background: dark ? GLOW.dark : GLOW.light }}
      />
      <div className={cn("mx-auto flex min-h-dvh w-full max-w-[1600px] flex-col px-[18px] sm:px-8 lg:px-[clamp(40px,4vw,72px)]", className)}>
        <SiteBar current={current} dark={dark} inAdmin={inAdmin} />
        {children}
      </div>
    </main>
  );
}
