import { useSvgIds } from "@/lib/svg";
import { YearNow } from "./YearNow";

type BoardObjProps = { year?: number | string; className?: string };

export function BoardObj({ year, className }: BoardObjProps) {
  const id = useSvgIds();
  return (
    <svg
      viewBox="0 0 200 240"
      className={className}
      style={{ overflow: "visible", display: "block" }}
      role="img"
      aria-label="Mini photo-collage gratitude board taped down, with a loose photo print"
    >
      <defs>
        <pattern id={id("tape")} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="#fff" opacity=".75" />
          <rect width="4" height="8" fill="#3B5BFF" opacity=".55" />
        </pattern>
      </defs>
      <ellipse cx="102" cy="226" rx="62" ry="6" fill="#0B1026" opacity=".14" />
      <g transform="rotate(-5 100 120)">
        <rect x="50" y="14" width="100" height="204" fill="#fff" stroke="#0B1026" strokeWidth="3" />
        <rect x="55" y="19" width="31" height="38" fill="#7FA0FF" />
        <rect x="87" y="19" width="29" height="38" fill="#FFD84D" />
        <rect x="117" y="19" width="28" height="38" fill="#FF7AC6" />
        <rect x="55" y="58" width="45" height="46" fill="#4FD9A0" />
        <path d="M55 92 Q70 80 84 88 Q92 82 100 86 V104 H55 Z" fill="#FFD84D" opacity=".8" />
        <rect x="101" y="58" width="44" height="46" fill="#9FD3FF" />
        <circle cx="130" cy="72" r="7" fill="#FFD84D" />
        <rect x="55" y="105" width="22" height="53" fill="#FFD84D" />
        <rect x="123" y="105" width="22" height="53" fill="#FFB4DC" />
        <rect x="78" y="105" width="44" height="53" fill="#CFE8FF" />
        <circle cx="100" cy="131" r="26" fill="#0B1026" stroke="#fff" strokeWidth="2" />
        <path d="M86 124 H114 M84 131 H116 M88 138 H112" stroke="#FFF8EA" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="55" y="159" width="40" height="30" fill="#9FD3FF" />
        <rect x="96" y="159" width="49" height="30" fill="#F4D7A8" />
        <rect x="55" y="190" width="48" height="24" fill="#fff" />
        <text x="58" y="206" fontFamily="inherit" fontWeight="900" fontSize="10" letterSpacing="-.3" fill="#0B1026">
          My {typeof year === "string" ? year : <YearNow fallback={year} board />}
        </text>
        <rect x="104" y="190" width="41" height="24" fill="#7FA0FF" />
        <rect x="78" y="6" width="44" height="14" fill={`url(#${id("tape")})`} transform="rotate(4 100 13)" />
      </g>
      <g transform="translate(138 150) rotate(14)">
        <rect x="0" y="0" width="50" height="58" fill="#fff" stroke="#0B1026" strokeWidth="2.5" />
        <rect x="5" y="5" width="40" height="38" fill="#FF7AC6" />
        <path d="M5 36 Q18 26 28 32 Q36 27 45 32 V43 H5 Z" fill="#4FD9A0" />
      </g>
    </svg>
  );
}
