import { ComingSoon } from "@/components/ComingSoon";
import { WrappedJar } from "@/components/objects/Locked";
import { DatesHome } from "@/features/dates/DatesHome";
import { ToolShell } from "@/features/home/ToolShell";
import { FEATURES } from "@/lib/launch";
import { getSiteClock } from "@/lib/site-clock";

export default async function DatesPage() {
  const { launch } = await getSiteClock();
  if (!launch.dates.open) {
    return (
      <ComingSoon
        feature={{ ...FEATURES.dates, id: "dates" }}
        daysLeft={launch.dates.daysLeft}
        countdown={false}
        object={<WrappedJar daysLeft={launch.dates.daysLeft} className="h-full" />}
      />
    );
  }
  return (
    <ToolShell current="dates">
      <DatesHome />
    </ToolShell>
  );
}
