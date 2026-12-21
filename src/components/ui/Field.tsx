import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

const control =
  "w-full rounded-[14px] border border-line bg-page px-3.5 text-[15px] font-semibold tracking-normal text-ink placeholder:text-faint focus:border-accent focus:outline-none";

export function Label({ children, className, ...rest }: ComponentProps<"label"> & { children: ReactNode }) {
  return (
    <label className={cn("flex flex-col gap-1.5 text-[11px] font-bold tracking-[0.14em] text-muted uppercase", className)} {...rest}>
      {children}
    </label>
  );
}

export function Input({ className, ...rest }: ComponentProps<"input">) {
  return <input className={cn(control, "min-h-12", className)} {...rest} />;
}

export function Textarea({ className, ...rest }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "resize-none py-3 leading-relaxed", className)} {...rest} />;
}

export function Select({ className, children, ...rest }: ComponentProps<"select">) {
  return (
    <select className={cn(control, "min-h-12 px-3 text-[14px]", className)} {...rest}>
      {children}
    </select>
  );
}

export function PaperTextarea({ className, ...rest }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "lined-paper w-full resize-none border-0 bg-transparent text-[18px] font-bold tracking-[-0.01em] text-ink placeholder:text-ink/40 focus:outline-none",
        className,
      )}
      {...rest}
    />
  );
}
