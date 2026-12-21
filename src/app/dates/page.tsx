import { ComingSoon } from "@/components/ComingSoon";
import { DateJarObj } from "@/components/objects/DateJarObj";
import { DatesHome } from "@/features/dates/DatesHome";
import { ToolShell } from "@/features/home/ToolShell";
import { FEATURES } from "@/lib/launch";
import { getSiteClock } from "@/lib/site-clock";

export default async function DatesPage() {
  const { launch } = await getSiteClock();
  if (!launch.dates.open) {
    return (
      <ComingSoon feature={{ ...FEATURES.dates, id: "dates" }} daysLeft={launch.dates.daysLeft} object={<DateJarObj className="h-full w-auto" />} />
    );
  }
  return (
    <ToolShell current="dates">
      <DatesHome />
    </ToolShell>
  );
}
