import { Glow } from "@/components/ui/Surfaces";
import { Hero } from "@/features/home/Hero";
import { SiteFooter, SiteHeader } from "@/features/home/SiteChrome";
import { Tiles } from "@/features/home/Tiles";
import { WhoWeAre } from "@/features/home/WhoWeAre";
import { getSiteClock } from "@/lib/site-clock";

export default async function Home() {
  const { boardYear, launch } = await getSiteClock();
  return (
    <div className="relative isolate overflow-x-clip">
      <Glow color="#CFDAFF" strength={0.85} drift className="top-[600px] -left-40 -z-10 h-[440px] w-[520px] lg:top-[860px] lg:-left-[10%] lg:h-[600px] lg:w-[820px]" />
      <div className="mx-auto max-w-[1600px] px-[18px] sm:px-8 lg:px-[clamp(40px,4vw,72px)]">
        <SiteHeader />
        <main>
          <Hero boardYear={boardYear} />
          <Tiles launch={launch} year={boardYear} />
          <WhoWeAre />
        </main>
        <SiteFooter />
      </div>
    </div>
  );
}
