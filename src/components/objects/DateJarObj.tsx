import { PAPER, type PaperColor } from "@/lib/palette";
import { useSvgIds } from "@/lib/svg";

const BODY =
  "M60 64 C36 72 30 94 30 122 L30 202 C30 222 44 232 66 232 L134 232 C156 232 170 222 170 202 L170 122 C170 94 164 72 140 64 Z";

const SCROLLS: Array<[PaperColor, number, number, number]> = [
  ["pink", 48, 224, -10], ["yellow", 78, 225, 8], ["green", 108, 224, -4], ["pink", 138, 225, 12], ["green", 160, 223, -20],
  ["green", 56, 212, 18], ["pink", 86, 212, -14], ["yellow", 116, 212, 6], ["yellow", 146, 211, -8],
  ["yellow", 44, 199, -24], ["pink", 72, 199, 4], ["green", 102, 199, -12], ["green", 130, 199, 16], ["pink", 158, 199, -6],
  ["pink", 60, 186, 10], ["green", 90, 186, -18], ["yellow", 120, 186, 8], ["yellow", 148, 187, -12],
];

export function DateJarObj({ className }: { className?: string }) {
  const id = useSvgIds();
  return (
    <svg
      viewBox="0 0 200 240"
      className={className}
      style={{ overflow: "visible", display: "block" }}
      role="img"
      aria-label="Glass jar with a blue lid, full of rolled-up date ideas, with a heart label"
    >
      <defs>
        <clipPath id={id("body")}>
          <path d={BODY} />
        </clipPath>
      </defs>
      <ellipse cx="100" cy="234" rx="72" ry="6" fill="#0B1026" opacity=".14" />
      <path d={BODY} fill="#E6F4FF" opacity=".92" />
      <g clipPath={`url(#${id("body")})`}>
        {SCROLLS.map(([c, x, y, r], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
            <rect x="-14" y="-5" width="28" height="10" rx="5" fill={PAPER[c]} stroke="#0B1026" strokeWidth="1.6" />
            <circle cx="-9" cy="0" r="2.6" fill="none" stroke="#0B1026" strokeWidth="1.2" opacity=".7" />
          </g>
        ))}
      </g>
      <path d={BODY} fill="none" stroke="#0B1026" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M44 106 Q40 140 44 180" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".85" />
      <rect x="58" y="48" width="84" height="18" rx="4" fill="#CFE8FF" stroke="#0B1026" strokeWidth="3" />
      <rect x="50" y="22" width="100" height="28" rx="6" fill="#3B5BFF" stroke="#0B1026" strokeWidth="3" />
      <path
        d="M60 26 V46 M70 26 V46 M80 26 V46 M90 26 V46 M100 26 V46 M110 26 V46 M120 26 V46 M130 26 V46 M140 26 V46"
        stroke="#0B1026"
        strokeWidth="1.5"
        opacity=".35"
      />
      <path d="M56 30 H96" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".6" />
      <g transform="rotate(-6 100 140)">
        <path
          d="M100 172 C66 150 58 128 74 116 C86 107 98 114 100 124 C102 114 114 107 126 116 C142 128 134 150 100 172 Z"
          fill="#FF7AC6"
          stroke="#0B1026"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <text x="100" y="142" textAnchor="middle" fontFamily="inherit" fontWeight="800" fontStyle="italic" fontSize="12" fill="#0B1026">
          solo date
        </text>
      </g>
    </svg>
  );
}
