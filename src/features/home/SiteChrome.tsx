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
      <span className="text-[12px] font-semibold text-muted lg:text-[13px]">
        {SITE.domain}
      </span>
    </footer>
  );
}
