import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";
import { StepBar } from "@/components/ui/StepBar";
import { Flipbook } from "@/features/cover-story/Flipbook";
import { CoverStoryGate } from "@/features/cover-story/Gate";
import { PdfButton } from "@/features/cover-story/PdfButton";
import { buildPages, issueMeta } from "@/features/cover-story/pages";
import { SAMPLE, SAMPLE_URLS } from "@/features/cover-story/sample";
import { ToolShell } from "@/features/home/ToolShell";

export const metadata: Metadata = { title: "A sample issue" };

export default function SampleIssuePage() {
  const pages = buildPages(SAMPLE);
  const meta = issueMeta(SAMPLE.issue);
  return (
    <CoverStoryGate>
      <ToolShell current="cover-story" dark>
        <StepBar backHref="/cover-story" label="SAMPLE ISSUE" onDark inset={false} />
        <div className="flex flex-col gap-5 pt-2 pb-[max(28px,env(safe-area-inset-bottom))]">
          <Flipbook pages={pages} meta={meta} urls={SAMPLE_URLS} />
          <div className="flex flex-col items-center gap-3">
            <div className="flex flex-wrap justify-center gap-2">
              <ButtonLink href="/cover-story#ways" variant="white" arrow>
                Get one like this
              </ButtonLink>
              <PdfButton
                pages={pages}
                meta={meta}
                urls={SAMPLE_URLS}
                watermark={false}
                label="Sample PDF"
                variant="outline-dark"
                className="min-h-14"
              />
            </div>
            <p className="text-[13px] font-semibold text-white/60">Made-up letters, photos from Unsplash.</p>
          </div>
        </div>
      </ToolShell>
    </CoverStoryGate>
  );
}
