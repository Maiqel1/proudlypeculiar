type NoteProps = {
  color: string;
  width?: number;
  className?: string;
};

export function Note({ color, width = 48, className }: NoteProps) {
  return (
    <svg viewBox="0 0 64 40" width={width} height={(width * 40) / 64} className={className} aria-hidden="true">
      <rect x="2" y="2" width="60" height="36" rx="3" fill={color} stroke="#0B1026" strokeWidth="2.5" />
      <path d="M2 2 L32 24 L62 2" fill="none" stroke="#0B1026" strokeWidth="2" opacity=".4" />
    </svg>
  );
}

export function NoteChip({ color, className }: { color: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={className}
      style={{
        display: "inline-block",
        width: 34,
        height: 22,
        flex: "none",
        background: color,
        clipPath: "polygon(0 0, 50% 55%, 100% 0, 100% 100%, 0 100%)",
      }}
    />
  );
}
