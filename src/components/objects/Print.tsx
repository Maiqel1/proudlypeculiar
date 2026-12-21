import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

type PrintProps = {
  rotate?: number;
  aspect?: string;
  tape?: boolean;
  caption?: ReactNode;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  placeholder?: string;
};

export function Print({ rotate = 0, aspect = "1 / 1", tape = false, caption, className, style, children, placeholder = "Photo" }: PrintProps) {
  return (
    <figure
      className={cn("m-0 bg-white p-2 pb-7 shadow-print", className?.includes("absolute") ? undefined : "relative", className)}
      style={{ transform: `rotate(${rotate}deg)`, ...style }}
    >
      {tape && (
        <span
          aria-hidden="true"
          className="absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 rotate-2 bg-white/75 shadow-[0_1px_2px_rgba(11,16,38,.12)]"
        />
      )}
      <div className="relative grid w-full place-items-center overflow-hidden bg-haze/60 text-[12px] font-bold text-muted" style={{ aspectRatio: aspect }}>
        {children ?? placeholder}
      </div>
      {caption && <figcaption className="absolute inset-x-2 bottom-1.5 truncate text-[11px] font-bold">{caption}</figcaption>}
    </figure>
  );
}
