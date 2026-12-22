import type { ReactNode } from "react";
import { SiteFooter } from "@/features/home/SiteChrome";
import { ToolShell } from "@/features/home/ToolShell";
import { SITE } from "@/lib/site";

type LegalPageProps = {
  title: string;
  intro: string;
  updated: string;
  children: ReactNode;
};

export function LegalPage({ title, intro, updated, children }: LegalPageProps) {
  return (
    <ToolShell>
      <article className="grid gap-10 pt-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:pt-16">
        <header className="lg:sticky lg:top-12 lg:self-start">
          <h1 className="display text-[52px] sm:text-[72px] lg:text-[clamp(72px,7vw,120px)]">{title}</h1>
          <p className="mt-5 max-w-[440px] text-[17px] leading-[1.5] font-medium text-muted lg:text-[20px]">{intro}</p>
          <p className="mt-4 text-[13px] font-semibold text-muted">{updated}</p>
        </header>
        <div className="flex max-w-[680px] flex-col gap-9 lg:gap-11">{children}</div>
      </article>
      <SiteFooter />
    </ToolShell>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 text-[15px] leading-[1.65] font-medium text-muted lg:text-[17px]">
      <h2 className="text-[22px] leading-[1.1] font-black tracking-[-0.035em] text-ink lg:text-[28px]">{title}</h2>
      {children}
    </section>
  );
}

export function ContactLine() {
  return (
    <p>
      Email{" "}
      <a href={`mailto:${SITE.email}`} className="font-bold text-accent underline decoration-2 underline-offset-4">
        {SITE.email}
      </a>
      .
    </p>
  );
}
