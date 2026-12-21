"use client";

import { useId } from "react";

type SealProps = {
  size?: number;
  color?: string;
  label?: string;
  className?: string;
};

export function Seal({ size = 120, color = "#FFFFFF", label = "PROUDLY PECULIAR PLACE • A PECULIAR PEOPLE •", className }: SealProps) {
  const ring = `seal-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={className} role="img" aria-label="Proudly Peculiar Place stamp">
      <defs>
        <path id={ring} d="M100,100 m-73,0 a73,73 0 1,1 146,0 a73,73 0 1,1 -146,0" />
      </defs>
      <circle cx="100" cy="100" r="95" fill="none" stroke={color} strokeWidth="3" />
      <circle cx="100" cy="100" r="57" fill="none" stroke={color} strokeWidth="2" />
      <text fontFamily="inherit" fontWeight="700" fontSize="12" letterSpacing="3" fill={color}>
        <textPath href={`#${ring}`}>{label}</textPath>
      </text>
      <text x="100" y="116" textAnchor="middle" fontFamily="inherit" fontWeight="900" fontSize="46" letterSpacing="-2" fill={color}>
        pp
      </text>
    </svg>
  );
}
