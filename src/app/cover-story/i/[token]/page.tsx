import type { Metadata } from "next";
import { Suspense } from "react";
import { Wordmark } from "@/components/ui/Wordmark";
import { Contribute } from "@/features/cover-story/Contribute";
import { CoverStoryGate } from "@/features/cover-story/Gate";

export const metadata: Metadata = {
  title: "Write a letter",
  description: "You're invited to write for a Cover Story issue. No account needed.",
  robots: { index: false, follow: false },
};

export default function ContributePage({ params }: PageProps<"/cover-story/i/[token]">) {
  return (
    <CoverStoryGate>
      <main className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col bg-card sm:border-x sm:border-line">
        <div className="flex min-h-[60px] items-center px-6 pt-4">
          <Wordmark />
        </div>
        <Suspense fallback={<div className="mx-6 mt-4 h-64 animate-pulse rounded-[14px] bg-page" />}>
          {params.then(({ token }) => (
            <Contribute token={token} />
          ))}
        </Suspense>
      </main>
    </CoverStoryGate>
  );
}
