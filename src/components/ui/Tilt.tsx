"use client";

import { motion, useReducedMotion, useSpring } from "motion/react";
import type { PointerEvent, ReactNode } from "react";

type TiltProps = { children: ReactNode; className?: string; max?: number };

export function Tilt({ children, className, max = 6 }: TiltProps) {
  const reduce = useReducedMotion();
  const rx = useSpring(0, { stiffness: 260, damping: 20 });
  const ry = useSpring(0, { stiffness: 260, damping: 20 });

  function move(e: PointerEvent<HTMLDivElement>) {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * max * 2);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * max * 2);
  }

  function leave() {
    rx.set(0);
    ry.set(0);
  }

  return (
    <motion.div className={className} style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }} onPointerMove={move} onPointerLeave={leave}>
      {children}
    </motion.div>
  );
}
