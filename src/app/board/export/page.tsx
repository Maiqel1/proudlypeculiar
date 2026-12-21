import type { Metadata } from "next";
import { Suspense } from "react";
import { Exporter } from "@/features/board/Exporter";
import { getSiteClock } from "@/lib/site-clock";

export const metadata: Metadata = { title: "Save your board" };

export default async function ExportBoardPage() {
  const { boardYear } = await getSiteClock();
  return (
    <Suspense fallback={<main className="min-h-dvh bg-page" />}>
      <Exporter currentYear={boardYear} />
    </Suspense>
  );
}
