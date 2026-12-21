import { Print } from "@/components/objects/Print";
import { Instagram } from "@/components/ui/icons";
import { SITE, instagramLabel, instagramUrl } from "@/lib/site";

const FILLS = [
  "linear-gradient(160deg,#7FA0FF,#D3DCFF)",
  "linear-gradient(160deg,#FFD84D,#FFB4DC)",
  "linear-gradient(160deg,#4FD9A0,#D7F7EA)",
];

function Fill({ i }: { i: number }) {
  return <span aria-hidden="true" className="absolute inset-0" style={{ backgroundImage: FILLS[i % FILLS.length] }} />;
}

export function WhoWeAre() {
  return (
    <section aria-labelledby="who" className="flex flex-wrap items-center gap-16 pt-16 lg:pt-[120px]">
      <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-2.5 lg:gap-[18px]">
        <h2 id="who" className="text-[34px] leading-none font-black tracking-[-0.05em] lg:text-[clamp(40px,4.6vw,64px)] lg:leading-[0.95] lg:tracking-[-0.055em]">
          Grateful,<br className="hidden lg:block" /> out loud.
        </h2>
        <div className="relative my-4 h-[236px] lg:hidden">
          <Print rotate={-4} className="absolute top-2.5 left-0 w-[186px]" placeholder="">
            <Fill i={0} />
          </Print>
          <Print rotate={5} className="absolute top-9 right-0 w-[168px]" placeholder="">
            <Fill i={1} />
          </Print>
        </div>
        <p className="max-w-[520px] text-[16px] leading-[1.65] font-medium text-muted lg:text-[18px]">{SITE.about}</p>
        <a
          href={instagramUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex min-h-[50px] items-center gap-2.5 self-start rounded-full bg-ink px-5 text-[14px] font-extrabold text-white transition-transform duration-200 ease-spring hover:-translate-y-0.5 lg:min-h-[54px] lg:px-[22px] lg:text-[15px]"
        >
          <Instagram size={20} />
          {instagramLabel()}
        </a>
      </div>
      <div className="relative hidden h-[400px] min-w-0 flex-[1_1_460px] lg:block">
        <Print rotate={-5} aspect="4 / 3" className="absolute top-[30px] left-0 w-[54%] p-2.5 pb-[38px]" placeholder="">
          <Fill i={0} />
        </Print>
        <Print rotate={5} className="absolute top-0 right-0 w-[42%] p-2.5 pb-[38px]" placeholder="">
          <Fill i={1} />
        </Print>
        <Print rotate={2} aspect="4 / 3" className="absolute bottom-0 left-[30%] w-[40%] p-2.5 pb-[38px]" placeholder="">
          <Fill i={2} />
        </Print>
      </div>
    </section>
  );
}
