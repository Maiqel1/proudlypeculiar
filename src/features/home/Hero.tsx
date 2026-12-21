import { ButtonLink } from "@/components/ui/Button";
import { NightPanel } from "@/components/ui/Surfaces";
import { HopC } from "@/components/ui/Wordmark";
import { SITE } from "@/lib/site";

export function Hero({ boardYear }: { boardYear: number }) {
  return (
    <NightPanel className="-mx-2 mt-1 rounded-card px-[22px] pt-[46px] pb-[30px] lg:mx-0 lg:mt-0 lg:rounded-panel lg:px-[clamp(24px,5vw,72px)] lg:pt-[clamp(48px,7vw,96px)] lg:pb-[clamp(40px,5vw,64px)]">
      <div className="flex flex-wrap items-end justify-between gap-10">
        <div className="min-w-0 flex-[1_1_560px]">
          <h1 className="text-[52px] leading-[0.92] font-black tracking-[-0.055em] lg:text-[clamp(64px,9vw,164px)] lg:leading-[0.88] lg:tracking-[-0.06em]">
            Proudly
            <br />
            Pe
            <HopC animated onDark />
            uliar
            <span className="mt-1 block text-[15px] font-bold tracking-[0.5em] text-white/60 lg:mt-[18px] lg:text-[14px] lg:tracking-[0.6em] lg:text-white/55">
              PLACE
            </span>
          </h1>
        </div>
        <div className="flex min-w-0 flex-[0_1_400px] flex-col gap-6">
          <p className="text-[16px] leading-relaxed font-medium text-white/80 lg:text-[clamp(17px,1.6vw,20px)] lg:text-white/[.82]">
            {SITE.intro}
            <span className="mt-3 block text-[14px] font-semibold text-white/55 lg:text-[15px]">
              For the peculiar people, {SITE.verse}.
            </span>
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/board" variant="white" arrow className="w-full lg:w-auto">
              Make your {boardYear} board
            </ButtonLink>
            <div className="hidden lg:block">
              <ButtonLink href="/jar" variant="outline-dark">
                Open the jar
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </NightPanel>
  );
}
