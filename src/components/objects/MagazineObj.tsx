export function MagazineObj({ className, name = "Ada" }: { className?: string; name?: string }) {
  return (
    <svg
      viewBox="0 0 200 240"
      className={className}
      style={{ overflow: "visible", display: "block" }}
      role="img"
      aria-label="Open magazine with a blue ribbon bookmark"
    >
      <ellipse cx="100" cy="212" rx="86" ry="7" fill="#0B1026" opacity=".14" />
      <path d="M100 86 C80 78 48 78 18 84 L14 204 C46 198 78 198 100 208 Z" fill="#E4DCC8" stroke="#0B1026" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M100 86 C120 78 152 78 182 84 L186 204 C154 198 122 198 100 208 Z" fill="#E4DCC8" stroke="#0B1026" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M100 80 C80 72 50 72 22 78 L18 198 C48 192 78 192 100 202 Z" fill="#fff" stroke="#0B1026" strokeWidth="3" strokeLinejoin="round" />
      <path d="M100 80 C120 72 150 72 178 78 L182 198 C152 192 122 192 100 202 Z" fill="#fff" stroke="#0B1026" strokeWidth="3" strokeLinejoin="round" />
      <text x="30" y="102" fontFamily="inherit" fontWeight="900" fontSize="15" letterSpacing="-.6" fill="#3B5BFF" transform="rotate(-3 30 102)">
        Cover
      </text>
      <text x="32" y="119" fontFamily="inherit" fontWeight="900" fontSize="15" letterSpacing="-.6" fill="#3B5BFF" transform="rotate(-3 32 119)">
        Story
      </text>
      <text x="32" y="144" fontFamily="inherit" fontWeight="800" fontStyle="italic" fontSize="12" fill="#0B1026">
        for {name}
      </text>
      <path d="M32 160 H88 M32 168 H84 M32 176 H90 M32 184 H72" stroke="#0B1026" strokeWidth="2" strokeLinecap="round" opacity=".35" />
      <path d="M112 90 L170 88 L172 146 L113 148 Z" fill="#7FD4FF" stroke="#0B1026" strokeWidth="2" />
      <circle cx="152" cy="106" r="8" fill="#FFF8EA" />
      <path d="M113 140 Q128 120 142 132 Q152 124 172 136 L172 146 L113 148 Z" fill="#4FD9A0" />
      <path d="M114 160 H170 M114 168 H166 M114 176 H170 M114 184 H150" stroke="#0B1026" strokeWidth="2" strokeLinecap="round" opacity=".35" />
      <path d="M97 82 V226 L101 219 L105 226 V82 Z" fill="#3B5BFF" stroke="#0B1026" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
