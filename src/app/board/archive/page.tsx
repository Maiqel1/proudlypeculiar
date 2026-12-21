import type { Metadata } from "next";
import { StepBar } from "@/components/ui/StepBar";
import { Archive } from "@/features/board/Archive";
import { ToolShell } from "@/features/home/ToolShell";
import { getSiteClock } from "@/lib/site-clock";

export const metadata: Metadata = { title: "Your boards" };

export default async function BoardArchivePage() {
  const { boardYear } = await getSiteClock();
  return (
    <ToolShell current="board">
      <StepBar backHref="/board" label="ARCHIVE" inset={false} />
      <Archive currentYear={boardYear} />
    </ToolShell>
  );
}
