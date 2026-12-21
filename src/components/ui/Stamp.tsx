"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { stampIn } from "@/lib/motion";

type StampProps = {
  children: ReactNode;
  onDark?: boolean;
  className?: string;
};

export function Stamp({ children, onDark = false, className }: StampProps) {
  return (
    <motion.span
      role="status"
      variants={stampIn}
      initial="hidden"
      animate="shown"
      className={cn(
        "inline-block rounded-full border-2 px-3 py-2.5 text-[12px] font-extrabold",
        onDark ? "border-accent-soft text-accent-soft" : "border-accent text-accent",
        className,
      )}
    >
      {children}
    </motion.span>
  );
}
