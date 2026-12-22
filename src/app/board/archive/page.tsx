import type { Metadata } from "next";
import { BoardObj } from "@/components/objects/BoardObj";
import { StepBar } from "@/components/ui/StepBar";
import { SignedInOnly } from "@/features/auth/Gate";
import { Archive } from "@/features/board/Archive";
import { ToolShell } from "@/features/home/ToolShell";
import { getSiteClock } from "@/lib/site-clock";

export const metadata: Metadata = { title: "Your boards" };

export default async function BoardArchivePage() {
  const { boardYear } = await getSiteClock();
  return (
    <ToolShell current="board">
      <StepBar backHref="/board" label="ARCHIVE" inset={false} />
      <SignedInOnly
        title="Your boards and memory bank"
        reason="Sign in to see every board you've made and the photos you're saving for the next one."
        object={<BoardObj year={boardYear} className="h-auto w-full" />}
      >
        <Archive currentYear={boardYear} />
      </SignedInOnly>
    </ToolShell>
  );
}
