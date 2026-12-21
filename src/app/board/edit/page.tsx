import type { Metadata } from "next";
import { Suspense } from "react";
import { Editor } from "@/features/board/Editor";
import { getSiteClock } from "@/lib/site-clock";

export const metadata: Metadata = { title: "Fill your board" };

export default async function EditBoardPage() {
  const { boardYear } = await getSiteClock();
  return (
    <Suspense fallback={<div className="h-dvh bg-ink" />}>
      <Editor currentYear={boardYear} />
    </Suspense>
  );
}
