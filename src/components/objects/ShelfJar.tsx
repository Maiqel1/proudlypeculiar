"use client";

import { motion } from "motion/react";
import { pop } from "@/lib/motion";
import { useSvgIds } from "@/lib/svg";
import { JAR_BODY, JAR_LID } from "./JarObj";

const ROWS: Array<[number, number[]]> = [
  [221, [44, 72, 100, 128, 156]],
  [206, [52, 80, 110, 138, 162]],
  [191, [42, 68, 96, 124, 152]],
  [176, [56, 86, 114, 144]],
  [161, [44, 72, 102, 130, 158]],
  [146, [46, 74, 102, 130, 156]],
  [131, [56, 84, 112, 140]],
  [116, [44, 72, 100, 128, 156]],
  [101, [48, 76, 104, 132, 154]],
  [86, [54, 82, 110, 138]],
  [71, [70, 98, 126]],
];

const SLOTS = ROWS.flatMap(([y, xs], r) =>
  xs
    .map((x, i) => ({ x, y, rot: ((r * 7 + i * 13) % 29) - 14 }))
    .sort((a, b) => Math.abs(a.x - 100) - Math.abs(b.x - 100)),
);

function spread(papers: string[]) {
  if (papers.length <= SLOTS.length) return papers;
  return SLOTS.map((_, i) => papers[Math.floor((i * papers.length) / SLOTS.length)]);
}

type ShelfJarProps = { year: number; papers: string[]; open?: boolean; className?: string };

export function ShelfJar({ year, papers, open = false, className }: ShelfJarProps) {
  const id = useSvgIds();
  const shown = spread(papers);
  return (
    <svg viewBox="0 0 200 226" className={className} style={{ overflow: "visible", display: "block" }} aria-hidden="true">
      <defs>
        <pattern id={id("ging")} width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill="#fff" />
          <rect width="10" height="5" fill="#3B5BFF" opacity=".55" />
          <rect width="5" height="10" fill="#3B5BFF" opacity=".55" />
        </pattern>
        <clipPath id={id("body")}>
          <path d={JAR_BODY} />
        </clipPath>
      </defs>
      <path d={JAR_BODY} fill="#E6F4FF" opacity=".92" />
      <g clipPath={`url(#${id("body")})`}>
        {shown.map((color, i) => {
          const s = SLOTS[i];
          return (
            <g key={i} transform={`translate(${s.x} ${s.y}) rotate(${s.rot})`}>
              <rect x="-13" y="-8.5" width="26" height="17" rx="2" fill={color} stroke="#0B1026" strokeWidth="1.6" />
              <path d="M-13 -8.5 L0 1.5 L13 -8.5" fill="none" stroke="#0B1026" strokeWidth="1.3" opacity=".5" />
            </g>
          );
        })}
      </g>
      <path d={JAR_BODY} fill="none" stroke="#0B1026" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M40 104 Q36 140 40 186" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".85" />
      <path d="M50 84 Q47 89 47 95" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".85" />
      <g transform="rotate(-3 100 153)">
        <rect x="54" y="132" width="92" height="42" rx="5" fill="#FFF8EA" stroke="#0B1026" strokeWidth="2.5" />
        <text x="100" y="163" textAnchor="middle" fontFamily="inherit" fontWeight="900" fontSize="28" letterSpacing="-1.4" fill="#0B1026">
          {year}
        </text>
      </g>
      <rect x="58" y="46" width="84" height="18" rx="4" fill="#CFE8FF" stroke="#0B1026" strokeWidth="3" />
      <motion.g
        initial={false}
        animate={open ? { y: -30, rotate: -16 } : { y: 0, rotate: 0 }}
        transition={pop}
        style={{ transformBox: "fill-box", transformOrigin: "0% 100%" }}
      >
        <path d={JAR_LID} fill={`url(#${id("ging")})`} stroke="#0B1026" strokeWidth="3" strokeLinejoin="round" />
        <path d="M52 52 Q100 62 148 52" fill="none" stroke="#C99A62" strokeWidth="4" strokeLinecap="round" />
      </motion.g>
    </svg>
  );
}
