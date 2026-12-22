import Link from "next/link";
import { MagazineObj } from "@/components/objects/MagazineObj";
import { ButtonLink } from "@/components/ui/Button";
import { ArrowRight } from "@/components/ui/icons";
import { CoverStoryGate } from "@/features/cover-story/Gate";
import { MyIssues } from "@/features/cover-story/MyIssues";
import { ToolShell } from "@/features/home/ToolShell";
import { ORDER_LINK, ORDER_OPTIONS, type OrderOption } from "@/lib/payments";

const STEPS = [
  { title: "Start an issue", body: "You set the cover. The invite link prints out like a ticket." },
  { title: "Friends write in", body: "No account needed. A letter, up to 3 photos, send. It drops into the press tray." },
  { title: "The flipbook", body: "Pages lay themselves out. Grab a corner and it curls; let go and it turns." },
];

function OptionCard({ option }: { option: OrderOption }) {
  return (
    <li className="flex flex-col gap-3 rounded-card border border-white/15 p-6 lg:p-8">
      <h3 className="text-[24px] leading-[1.05] font-black tracking-[-0.04em] lg:text-[30px]">{option.name}</h3>
      <p className="text-[16px] font-extrabold tracking-[-0.01em] text-white lg:text-[18px]">{option.line}</p>
      <p className="text-[14px] leading-[1.55] font-medium text-white/75 lg:text-[16px]">{option.body}</p>
      {(option.price || option.id === "diy") && (
        <div className="mt-auto flex flex-col items-start gap-1 pt-2">
          {option.price && <p className="text-[20px] font-black tracking-[-0.03em] text-[#8FA4FF]">{option.price}</p>}
          {option.id === "diy" && (
            <Link
              href="/cover-story/new"
              className="inline-flex min-h-11 items-center gap-2 text-[15px] font-extrabold text-[#8FA4FF] underline-offset-4 hover:underline lg:text-[16px]"
            >
              Start your DIY issue
              <ArrowRight size={16} />
            </Link>
          )}
        </div>
      )}
    </li>
  );
}

export default function CoverStoryPage() {
  return (
    <CoverStoryGate>
      <ToolShell current="cover-story" dark>
        <section className="grid gap-6 pt-4 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-16 lg:pt-10">
          <div>
            <h1 className="display text-[40px] leading-[0.98] sm:text-[52px] lg:text-[64px] xl:text-[76px]">
              A magazine about one person, written by everyone who loves them.
            </h1>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/cover-story/sample" variant="white" arrow block="sm">
                See a sample issue
              </ButtonLink>
              <ButtonLink href="#ways" variant="outline-dark" block="sm">
                Ways to get one
              </ButtonLink>
            </div>
          </div>
          <div className="grid h-[260px] place-items-center lg:h-[520px]">
            <div className="h-full motion-safe:animate-bob">
              <MagazineObj className="h-full w-auto" />
            </div>
          </div>
        </section>

        <section id="ways" aria-labelledby="ways-heading" className="scroll-mt-6 pt-12 lg:pt-20">
          <h2 id="ways-heading" className="display text-[34px] leading-[0.98] sm:text-[44px] lg:text-[56px]">
            Three ways to get yours.
          </h2>
          <ul className="mt-6 grid gap-4 lg:mt-10 lg:grid-cols-3 lg:gap-6">
            {ORDER_OPTIONS.map((o) => (
              <OptionCard key={o.id} option={o} />
            ))}
          </ul>
          <ButtonLink href={ORDER_LINK} target="_blank" rel="noopener noreferrer" variant="blue" block="sm" className="mt-6 lg:mt-8">
            Get your Cover Story
          </ButtonLink>
        </section>

        <section aria-labelledby="diy-heading" className="pt-12 lg:pt-20">
          <h2 id="diy-heading" className="text-[22px] font-black tracking-[-0.03em] lg:text-[28px]">
            Making it yourself
          </h2>
          <ol className="mt-5 grid gap-5 sm:grid-cols-3 lg:mt-8 lg:gap-10">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <div className="flex items-center gap-2.5">
                  <span className="grid size-[26px] place-items-center rounded-full bg-white text-[12px] font-extrabold text-ink">
                    {i + 1}
                  </span>
                  <span className="text-[18px] font-extrabold tracking-[-0.02em] lg:text-[22px]">{s.title}</span>
                </div>
                <p className="mt-1.5 text-[14px] leading-[1.5] font-medium text-white/75 lg:text-[16px]">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="pt-10 pb-[max(32px,env(safe-area-inset-bottom))] lg:pt-16">
          <MyIssues />
        </div>
      </ToolShell>
    </CoverStoryGate>
  );
}
