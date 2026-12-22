import type { Metadata } from "next";
import { JarObj } from "@/components/objects/JarObj";
import { StepBar } from "@/components/ui/StepBar";
import { SignedInOnly } from "@/features/auth/Gate";
import { ToolShell } from "@/features/home/ToolShell";
import { JarArchive } from "@/features/jar/JarArchive";
import { getSiteClock } from "@/lib/site-clock";

export const metadata: Metadata = { title: "Look back" };

export default async function JarArchivePage() {
  const { now } = await getSiteClock();
  return (
    <ToolShell current="jar">
      <StepBar backHref="/jar" label="LOOK BACK" inset={false} />
      <SignedInOnly
        title="Your notes, all in one place"
        reason="Sign in to read back every note you've dropped in your jar, sorted by colour."
        object={<JarObj year={new Date(now).getFullYear()} className="h-auto w-full" />}
      >
        <JarArchive year={new Date(now).getFullYear()} />
      </SignedInOnly>
    </ToolShell>
  );
}
