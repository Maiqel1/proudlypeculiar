import type { Metadata } from "next";
import { DraftSync } from "@/features/auth/DraftSync";

export const metadata: Metadata = {
  title: "Gratitude Jar",
  description: "Write down one good thing, fold it and drop it in. Shake the jar to look back.",
};

export default function JarLayout({ children }: LayoutProps<"/jar">) {
  return (
    <>
      <DraftSync />
      {children}
    </>
  );
}
