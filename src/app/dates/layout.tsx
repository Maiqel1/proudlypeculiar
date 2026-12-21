import type { Metadata } from "next";
import { DraftSync } from "@/features/auth/DraftSync";

export const metadata: Metadata = {
  title: "Solo Date Jar",
  description: "Take yourself out. Shake the jar and it picks where.",
};

export default function DatesLayout({ children }: LayoutProps<"/dates">) {
  return (
    <>
      <DraftSync />
      {children}
    </>
  );
}
