import type { Metadata } from "next";
import { Suspense } from "react";
import { CoverStoryGate } from "@/features/cover-story/Gate";
import { Reader } from "@/features/cover-story/Reader";
import { ToolShell } from "@/features/home/ToolShell";

export const metadata: Metadata = { title: "Read the issue", robots: { index: false, follow: false } };

export default function ReadIssuePage({ params }: PageProps<"/cover-story/[slug]/read">) {
  return (
    <CoverStoryGate>
      <ToolShell current="cover-story" dark>
        <Suspense fallback={<div className="mx-auto mt-24 aspect-[148/210] w-[min(78vw,340px)] animate-pulse rounded-[4px] bg-ink-2" />}>
          {params.then(({ slug }) => (
            <Reader slug={slug} />
          ))}
        </Suspense>
      </ToolShell>
    </CoverStoryGate>
  );
}
