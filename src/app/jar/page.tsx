import { Suspense } from "react";
import { ToolShell } from "@/features/home/ToolShell";
import { JarHome } from "@/features/jar/JarHome";
import { getSiteClock } from "@/lib/site-clock";

export default async function JarPage() {
  const { now } = await getSiteClock();
  const year = new Date(now).getFullYear();
  return (
    <ToolShell current="jar" dark>
      <Suspense fallback={<div className="flex-1" />}>
        <JarHome year={year} />
      </Suspense>
    </ToolShell>
  );
}
