import type { Metadata } from "next";
import { StepBar } from "@/components/ui/StepBar";
import { CoverStoryGate } from "@/features/cover-story/Gate";
import { NewIssue } from "@/features/cover-story/NewIssue";
import { ToolShell } from "@/features/home/ToolShell";

export const metadata: Metadata = { title: "New issue" };

export default function NewIssuePage() {
  return (
    <CoverStoryGate>
      <ToolShell current="cover-story">
        <StepBar backHref="/cover-story" label="STEP 1 OF 3" inset={false} />
        <NewIssue />
      </ToolShell>
    </CoverStoryGate>
  );
}
