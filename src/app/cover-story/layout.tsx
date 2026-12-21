import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cover Story",
  description: "A magazine about one person, written by everyone who loves them.",
};

export default function CoverStoryLayout({ children }: LayoutProps<"/cover-story">) {
  return children;
}
