import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StepBar } from "@/components/ui/StepBar";
import { DatesLog } from "@/features/dates/DatesLog";
import { ToolShell } from "@/features/home/ToolShell";
import { getSiteClock } from "@/lib/site-clock";

export const metadata: Metadata = { title: "Your dates" };

export default async function DatesLogPage() {
  const { launch } = await getSiteClock();
  if (!launch.dates.open) redirect("/dates");
  return (
    <ToolShell current="dates">
      <StepBar backHref="/dates" label="YOUR DATES" inset={false} />
      <DatesLog />
    </ToolShell>
  );
}
