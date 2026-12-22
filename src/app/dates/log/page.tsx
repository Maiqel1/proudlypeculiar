import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DateJarObj } from "@/components/objects/DateJarObj";
import { StepBar } from "@/components/ui/StepBar";
import { SignedInOnly } from "@/features/auth/Gate";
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
      <SignedInOnly
        title="Your dates"
        reason="Sign in to see the dates you've said yes to and log how they went."
        object={<DateJarObj className="h-auto w-full" />}
      >
        <DatesLog />
      </SignedInOnly>
    </ToolShell>
  );
}
