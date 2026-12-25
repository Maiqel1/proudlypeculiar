import type { ReactNode } from "react";
import { NotifyMe } from "@/components/ui/NotifyMe";
import { ToolShell } from "@/features/home/ToolShell";
import { cn } from "@/lib/cn";
import type { Feature } from "@/lib/launch";

type ComingSoonProps = {
  feature: Feature & { id: "dates" | "cover-story" };
  daysLeft: number;
  object: ReactNode;
  dark?: boolean;
  countdown?: boolean;
};

export function ComingSoon({ feature, daysLeft, object, dark = false, countdown = true }: ComingSoonProps) {
  return (
    <ToolShell current={feature.id} dark={dark}>
      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-16 lg:pb-12">
        <div className="pt-2 lg:order-1">
          <h1 className="display text-[40px] sm:text-[52px] lg:text-[72px]">{feature.teaser}</h1>
          <div className="mt-6 hidden max-w-[520px] flex-col gap-3 lg:flex">
            <p className={cn("text-[16px] leading-relaxed font-medium", dark ? "text-white/75" : "text-muted")}>
              It opens {feature.opensPhrase}. Leave your email and we&apos;ll tell you the day it does.
            </p>
            <NotifyMe feature={feature.id} featureName={feature.name} opensPhrase={feature.opensPhrase} onDark={dark} />
          </div>
        </div>
        <div className="relative mt-6 grid flex-1 place-items-center lg:order-2 lg:mt-0 lg:h-[min(620px,calc(100dvh_-_170px))]">
          <div className="h-[min(300px,38dvh)] lg:h-[min(520px,calc(100dvh_-_240px))]">{object}</div>
          {countdown && (
            <div
              className={cn(
                "absolute top-4 right-2 origin-top rounded-[12px] px-3 py-2 text-center motion-safe:animate-swing lg:right-[8%] lg:px-4 lg:py-3",
                dark ? "bg-white text-ink" : "bg-ink text-white",
              )}
            >
              <strong className="block text-[28px] leading-none font-black lg:text-[40px]">{daysLeft}</strong>
              <span className="text-[10px] font-bold tracking-[0.14em]">{daysLeft === 1 ? "DAY" : "DAYS"}</span>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-3 pt-6 pb-[max(24px,env(safe-area-inset-bottom))] lg:hidden">
          <p className={cn("text-[15px] leading-relaxed font-medium", dark ? "text-white/75" : "text-muted")}>
            It opens {feature.opensPhrase}. Leave your email and we&apos;ll tell you the day it does.
          </p>
          <NotifyMe feature={feature.id} featureName={feature.name} opensPhrase={feature.opensPhrase} onDark={dark} />
        </div>
      </div>
    </ToolShell>
  );
}
