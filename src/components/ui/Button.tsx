import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ArrowRight } from "./icons";

export type ButtonVariant = "ink" | "white" | "blue" | "outline" | "outline-dark" | "soft" | "link" | "link-dark";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANTS: Record<ButtonVariant, string> = {
  ink: "bg-ink text-white",
  white: "bg-white text-ink",
  blue: "bg-accent text-white",
  outline: "border border-line bg-white text-ink",
  "outline-dark": "border border-white/35 text-white",
  soft: "bg-page text-ink font-bold",
  link: "text-ink underline underline-offset-4 font-bold",
  "link-dark": "text-white underline underline-offset-4 font-bold",
};

const HEIGHTS: Record<ButtonSize, string> = {
  sm: "min-h-10 text-[13px]",
  md: "min-h-12 text-[14px]",
  lg: "min-h-14 text-[15px]",
};

const PADDING: Record<ButtonSize, string> = {
  sm: "px-4",
  md: "px-5",
  lg: "px-6",
};

type StyleProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  arrow?: boolean;
  className?: string;
};

export function buttonClass({ variant = "ink", size = "lg", block, arrow, className }: StyleProps) {
  return cn(
    "inline-flex shrink-0 items-center rounded-full font-extrabold whitespace-nowrap select-none",
    "transition-transform duration-200 ease-spring hover:-translate-y-0.5 active:scale-[0.97] active:translate-y-0",
    "disabled:pointer-events-none disabled:opacity-50",
    arrow ? "justify-between gap-3.5 pl-6 pr-2" : cn("justify-center gap-2", PADDING[size]),
    VARIANTS[variant],
    HEIGHTS[size],
    block && "w-full",
    className,
  );
}

function ArrowBadge() {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-white">
      <ArrowRight size={18} />
    </span>
  );
}

type ButtonProps = ComponentProps<"button"> & StyleProps & { children: ReactNode };

export function Button({ variant, size, block, arrow, className, children, type = "button", ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass({ variant, size, block, arrow, className })} {...rest}>
      {children}
      {arrow && <ArrowBadge />}
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & StyleProps & { children: ReactNode };

export function ButtonLink({ variant, size, block, arrow, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClass({ variant, size, block, arrow, className })} {...rest}>
      {children}
      {arrow && <ArrowBadge />}
    </Link>
  );
}

type IconButtonProps = ComponentProps<"button"> & { label: string; onDark?: boolean };

export function IconButton({ label, onDark, className, children, type = "button", ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        "grid size-11 place-items-center rounded-full transition-transform duration-200 ease-spring active:scale-90",
        onDark ? "text-white" : "text-ink",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
