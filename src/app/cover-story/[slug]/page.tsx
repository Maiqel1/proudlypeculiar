import type { Metadata } from "next";
import { Suspense } from "react";
import { StepBar } from "@/components/ui/StepBar";
import { CoverStoryGate } from "@/features/cover-story/Gate";
import { Organiser } from "@/features/cover-story/Organiser";
import { ToolShell } from "@/features/home/ToolShell";

export const metadata: Metadata = { title: "Your issue", robots: { index: false, follow: false } };

export default function IssuePage({ params }: PageProps<"/cover-story/[slug]">) {
  return (
    <CoverStoryGate>
      <ToolShell current="cover-story">
        <StepBar backHref="/cover-story" label="YOUR ISSUE" inset={false} />
        <div className="mx-auto flex w-full max-w-[880px] flex-1 flex-col">
          <Suspense fallback={<div className="mt-4 h-40 animate-pulse rounded-[22px] bg-card" />}>
            {params.then(({ slug }) => (
              <Organiser slug={slug} />
            ))}
          </Suspense>
        </div>
      </ToolShell>
    </CoverStoryGate>
  );
}
