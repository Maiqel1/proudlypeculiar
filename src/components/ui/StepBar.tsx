import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ArrowLeft } from "./icons";

type StepBarProps = {
  backHref?: string;
  label: ReactNode;
  right?: ReactNode;
  onDark?: boolean;
  inset?: boolean;
  className?: string;
};

export function StepBar({ backHref, label, right, onDark = false, inset = true, className }: StepBarProps) {
  if (!inset) {
    return (
      <div className={cn("flex min-h-11 items-center gap-1", className)}>
        {backHref && (
          <Link
            href={backHref}
            aria-label="Back"
            className={cn("-ml-3 grid size-11 place-items-center rounded-full", onDark ? "text-white" : "text-ink")}
          >
            <ArrowLeft />
          </Link>
        )}
        <span className={cn("eyebrow", onDark ? "text-white/70" : "text-muted")}>{label}</span>
        {right && <span className="ml-auto flex justify-end">{right}</span>}
      </div>
    );
  }
  return (
    <div className={cn("flex items-center justify-between px-4 pt-4", className)}>
      {backHref ? (
        <Link
          href={backHref}
          aria-label="Back"
          className={cn("grid size-11 place-items-center rounded-full", onDark ? "text-white" : "text-ink")}
        >
          <ArrowLeft />
        </Link>
      ) : (
        <span className="size-11" />
      )}
      <span className={cn("eyebrow", onDark ? "text-white/80" : "text-muted")}>{label}</span>
      <span className="flex min-w-11 justify-end">{right}</span>
    </div>
  );
}
