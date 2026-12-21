import type { Metadata } from "next";
import { DraftSync } from "@/features/auth/DraftSync";

export const metadata: Metadata = {
  title: "Gratitude Board",
  description: "Your year, in one story-sized board. Pick a layout, fill it with photos, save it and share it.",
};

export default function BoardLayout({ children }: LayoutProps<"/board">) {
  return (
    <>
      <DraftSync />
      {children}
    </>
  );
}
