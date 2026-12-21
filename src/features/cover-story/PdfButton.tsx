"use client";

import { useState } from "react";
import { Button, type ButtonVariant } from "@/components/ui/Button";
import { Download } from "@/components/ui/icons";
import { downloadBlob } from "@/lib/images";
import type { IssueMeta, Page } from "./pages";

type PdfButtonProps = {
  pages: Page[];
  meta: IssueMeta;
  urls: Record<string, string>;
  watermark: boolean;
  label: string;
  variant?: ButtonVariant;
  className?: string;
};

export function PdfButton({ pages, meta, urls, watermark, label, variant = "outline", className }: PdfButtonProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const { issuePdf, pdfName } = await import("./pdf");
      const blob = await issuePdf(pages, meta, urls, watermark);
      downloadBlob(blob, pdfName(meta, watermark));
    } catch {
      setError("The PDF didn't build. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col gap-1.5">
      <Button variant={variant} size="md" onClick={run} disabled={busy} className={className}>
        <Download size={18} />
        {busy ? "Printing…" : label}
      </Button>
      {error && (
        <span role="alert" className="text-[12px] font-bold text-pop">
          {error}
        </span>
      )}
    </span>
  );
}
