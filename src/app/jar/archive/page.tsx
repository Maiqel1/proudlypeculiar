import type { Metadata } from "next";
import { StepBar } from "@/components/ui/StepBar";
import { ToolShell } from "@/features/home/ToolShell";
import { JarArchive } from "@/features/jar/JarArchive";
import { getSiteClock } from "@/lib/site-clock";

export const metadata: Metadata = { title: "Look back" };

export default async function JarArchivePage() {
  const { now } = await getSiteClock();
  return (
    <ToolShell current="jar">
      <StepBar backHref="/jar" label="LOOK BACK" inset={false} />
      <JarArchive year={new Date(now).getFullYear()} />
    </ToolShell>
  );
}
