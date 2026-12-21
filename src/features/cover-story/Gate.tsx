import type { ReactNode } from "react";
import { ComingSoon } from "@/components/ComingSoon";
import { MagazineObj } from "@/components/objects/MagazineObj";
import { FEATURES } from "@/lib/launch";
import { getSiteClock } from "@/lib/site-clock";

export async function CoverStoryGate({ children }: { children: ReactNode }) {
  const { launch } = await getSiteClock();
  if (!launch["cover-story"].open) {
    return (
      <ComingSoon
        dark
        feature={{ ...FEATURES["cover-story"], id: "cover-story" }}
        daysLeft={launch["cover-story"].daysLeft}
        object={<MagazineObj className="h-full w-auto" />}
      />
    );
  }
  return children;
}
