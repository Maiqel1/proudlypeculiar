import type { Metadata } from "next";
import { Suspense } from "react";
import { ToolShell } from "@/features/home/ToolShell";
import { HelpForm } from "@/features/help/HelpForm";

export const metadata: Metadata = { title: "Get help", description: "Something not working, a question or an idea? Write to us." };

export default function HelpPage() {
  return (
    <ToolShell>
      <section className="mx-auto flex w-full max-w-[560px] flex-col gap-6 pt-6 pb-16 lg:pt-14">
        <div className="flex flex-col gap-3">
          <h1 className="display text-[44px] sm:text-[56px] lg:text-[72px]">Need a hand?</h1>
          <p className="text-[16px] leading-[1.55] font-medium text-muted lg:text-[18px]">
            Something not working, a question, or an idea? Write to us and we&apos;ll reply by email.
          </p>
        </div>
        <Suspense fallback={<div className="min-h-[360px]" />}>
          <HelpForm />
        </Suspense>
      </section>
    </ToolShell>
  );
}
