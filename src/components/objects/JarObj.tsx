import { PAPER, type PaperColor } from "@/lib/palette";
import { useSvgIds } from "@/lib/svg";
import { YearNow } from "./YearNow";

export const JAR_BODY =
  "M62 62 C34 70 26 92 26 120 L26 200 C26 222 42 232 64 232 L136 232 C158 232 174 222 174 200 L174 120 C174 92 166 70 138 62 Z";

export const JAR_LID =
  "M44 32 Q100 14 156 32 L164 54 Q154 62 144 57 Q130 65 116 57 Q100 66 84 57 Q70 65 56 57 Q46 62 36 54 Z";

const PILE: Array<[PaperColor, number, number, number]> = [
  ["pink", 44, 221, -8], ["yellow", 72, 221, 6], ["green", 100, 222, -3], ["green", 128, 221, 10], ["pink", 156, 221, -6],
  ["green", 52, 206, 12], ["yellow", 80, 205, -10], ["yellow", 110, 206, 4], ["pink", 138, 205, -12], ["yellow", 162, 206, 8],
  ["yellow", 42, 191, -14], ["pink", 68, 190, 3], ["green", 96, 190, -7], ["blue", 124, 191, 15], ["green", 152, 190, -4],
  ["pink", 56, 175, 9], ["yellow", 86, 176, -15], ["pink", 114, 175, 6], ["green", 144, 176, -9],
  ["green", 72, 161, -5], ["yellow", 102, 160, 13], ["pink", 130, 161, -3],
];

type JarObjProps = { year?: number | string; className?: string; label?: string };

export function JarObj({ year, className, label = "Glass gratitude jar with a gingham lid, full of folded coloured notes" }: JarObjProps) {
  const id = useSvgIds();
  return (
    <svg viewBox="0 0 200 240" className={className} style={{ overflow: "visible", display: "block" }} role="img" aria-label={label}>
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
      <ellipse cx="100" cy="234" rx="76" ry="6" fill="#0B1026" opacity=".14" />
      <path d={JAR_BODY} fill="#E6F4FF" opacity=".92" />
      <g clipPath={`url(#${id("body")})`}>
        {PILE.map(([c, x, y, r], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
            <rect x="-13" y="-8.5" width="26" height="17" rx="2" fill={PAPER[c]} stroke="#0B1026" strokeWidth="1.6" />
            <path d="M-13 -8.5 L0 1.5 L13 -8.5" fill="none" stroke="#0B1026" strokeWidth="1.3" opacity=".5" />
          </g>
        ))}
      </g>
      <path d={JAR_BODY} fill="none" stroke="#0B1026" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M40 104 Q36 140 40 186" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".85" />
      <path d="M50 84 Q47 89 47 95" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".85" />
      <rect x="58" y="46" width="84" height="18" rx="4" fill="#CFE8FF" stroke="#0B1026" strokeWidth="3" />
      <path
        d={JAR_LID}
        fill={`url(#${id("ging")})`}
        stroke="#0B1026"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M52 52 Q100 62 148 52" fill="none" stroke="#C99A62" strokeWidth="4" strokeLinecap="round" />
      <path d="M148 52 Q160 60 162 72" fill="none" stroke="#C99A62" strokeWidth="2" />
      <g transform="translate(150 70) rotate(14)">
        <path d="M4 0 H30 L36 8 V40 H-2 V8 Z" fill="#C99A62" stroke="#0B1026" strokeWidth="2.2" />
        <circle cx="17" cy="8" r="3" fill="#FFF8EA" stroke="#0B1026" strokeWidth="1.5" />
        <text x="17" y="30" textAnchor="middle" fontFamily="inherit" fontWeight="800" fontSize="10" fill="#0B1026">
          {typeof year === "string" ? year : <YearNow fallback={year} />}
        </text>
      </g>
    </svg>
  );
}
