"use client";

import { motion } from "motion/react";
import { unfurlIn } from "@/lib/motion";
import { PAPER } from "@/lib/palette";
import { DATE_CATEGORIES, type DateCategory } from "./model";

type ScrollCardProps = { category: DateCategory; idea: string; tip?: string | null; drawKey?: string | number };

export function ScrollCard({ category, idea, tip, drawKey }: ScrollCardProps) {
  const cat = DATE_CATEGORIES[category];
  const color = PAPER[cat.color];
  const roller = { background: color, boxShadow: "inset 0 -3px 0 rgba(11,16,38,.15)" };
  return (
    <motion.div
      key={drawKey}
      variants={unfurlIn}
      initial="hidden"
      animate="shown"
      style={{ transformOrigin: "50% 0" }}
      className="relative bg-white px-[22px] pt-[34px] pb-[30px] text-ink shadow-deep"
    >
      <span aria-hidden="true" className="absolute -inset-x-2.5 -top-3 h-5 rounded-[10px]" style={roller} />
      <span aria-hidden="true" className="absolute -inset-x-2.5 -bottom-3 h-5 rounded-[10px]" style={roller} />
      <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-[0.14em] text-muted uppercase">
        <span className="size-[9px] rounded-full shadow-[0_0_0_1.5px_#0B1026]" style={{ background: color }} />
        {cat.label}
      </span>
      <p className="mt-3.5 text-[27px] leading-[1.1] font-black tracking-[-0.045em]">{idea}</p>
      {tip && <p className="mt-3 text-[14px] font-semibold text-accent">{tip}</p>}
    </motion.div>
  );
}
