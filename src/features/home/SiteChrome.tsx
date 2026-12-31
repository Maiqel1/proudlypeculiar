import Link from "next/link";
import { Wordmark } from "@/components/ui/Wordmark";
import { SITE } from "@/lib/site";
import { SiteBar } from "./SiteBar";

export function SiteHeader() {
  return <SiteBar />;
}

export function SiteFooter() {
  return (
    <footer className="mt-16 flex flex-wrap items-center justify-between gap-5 border-t border-line pt-16 pb-9 lg:mt-[120px] lg:pt-8 lg:pb-11">
      <span className="text-[15px] lg:text-[18px]">
        <Wordmark className="lg:hidden" />
        <Wordmark withPlace className="hidden lg:inline" />
      </span>
      <nav aria-label="About this site" className="-my-3 flex flex-wrap items-center gap-x-6 text-[12px] font-semibold text-muted lg:text-[13px]">
        <Link href="/help" className="inline-flex min-h-11 items-center hover:text-ink">
          Help
        </Link>
        <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-ink">
          Privacy
        </Link>
        <Link href="/terms" className="inline-flex min-h-11 items-center hover:text-ink">
          Terms
        </Link>
        <span>{SITE.domain}</span>
      </nav>
    </footer>
  );
}
