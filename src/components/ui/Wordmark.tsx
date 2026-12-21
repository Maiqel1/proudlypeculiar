import { cn } from "@/lib/cn";

type WordmarkProps = {
  size?: "sm" | "md" | "lg";
  withPlace?: boolean;
  animated?: boolean;
  onDark?: boolean;
  className?: string;
};

const SIZES = {
  sm: "text-[17px] tracking-[-0.04em]",
  md: "text-[20px] tracking-[-0.045em]",
  lg: "text-[18px] tracking-[-0.045em]",
};

export function HopC({ animated = false, onDark = false }: { animated?: boolean; onDark?: boolean }) {
  return (
    <span
      className={cn(
        "hop-c",
        onDark ? "text-accent-soft" : "text-accent",
        animated && "motion-safe:animate-hop",
      )}
    >
      c
    </span>
  );
}

export function Wordmark({ size = "sm", withPlace = false, animated = false, onDark = false, className }: WordmarkProps) {
  return (
    <span className={cn("font-black whitespace-nowrap", SIZES[size], className)}>
      Proudly Pe
      <HopC animated={animated} onDark={onDark} />
      uliar{withPlace ? " Place" : ""}
    </span>
  );
}
