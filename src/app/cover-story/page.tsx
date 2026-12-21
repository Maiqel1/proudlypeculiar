import { MagazineObj } from "@/components/objects/MagazineObj";
import { ButtonLink } from "@/components/ui/Button";
import { CoverStoryGate } from "@/features/cover-story/Gate";
import { MyIssues } from "@/features/cover-story/MyIssues";
import { ToolShell } from "@/features/home/ToolShell";
import { publishLine } from "@/lib/payments";

const STEPS = [
  { title: "Start an issue", body: "You set the cover. The invite link prints out like a ticket." },
  { title: "Friends write in", body: "No account needed. A letter, up to 3 photos, send. It drops into the press tray." },
  { title: "The flipbook", body: "Pages lay themselves out. Grab a corner and it curls; let go and it turns." },
];

export default function CoverStoryPage() {
  return (
    <CoverStoryGate>
      <ToolShell current="cover-story" dark>
        <section className="grid gap-6 pt-4 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-16 lg:pt-10">
          <div>
            <h1 className="display text-[40px] sm:text-[52px] lg:text-[72px] xl:text-[84px]">
              A magazine about one person, written by everyone who loves them.
            </h1>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/cover-story/new" variant="white" arrow>
                Start an issue
              </ButtonLink>
              <ButtonLink href="/cover-story/sample" variant="outline-dark">
                See a sample issue
              </ButtonLink>
            </div>
            <p className="mt-3 text-[13px] font-semibold text-white/60">{publishLine()}</p>
          </div>
          <div className="grid h-[260px] place-items-center lg:h-[520px]">
            <div className="h-full motion-safe:animate-bob">
              <MagazineObj className="h-full w-auto" />
            </div>
          </div>
        </section>
        <ol className="mt-10 grid gap-5 sm:grid-cols-3 lg:mt-16 lg:gap-10">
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
        <div className="pt-10 pb-[max(32px,env(safe-area-inset-bottom))] lg:pt-16">
          <MyIssues />
        </div>
      </ToolShell>
    </CoverStoryGate>
  );
}
