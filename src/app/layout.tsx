import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Providers } from "@/components/Providers";
import { VisitCounter } from "@/components/VisitCounter";
import { montserrat } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://proudlypeculiar.org"),
  title: {
    default: "Proudly Peculiar Place",
    template: "%s · Proudly Peculiar Place",
  },
  description: "A little corner of the internet for counting blessings, keeping memories and being kind to yourself.",
  openGraph: {
    siteName: "Proudly Peculiar Place",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0B1026",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={montserrat.variable}>
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
        <Suspense fallback={null}>
          <VisitCounter />
        </Suspense>
      </body>
    </html>
  );
}
