import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type ColorChipProps = Omit<ComponentProps<"button">, "children"> & {
  color: string;
  label: ReactNode;
  selected: boolean;
  onDark?: boolean;
};

export function ColorChip({ color, label, selected, onDark = false, className, ...rest }: ColorChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "flex min-h-12 items-center gap-2.5 rounded-full px-3 py-1.5 text-left text-[12px] font-bold",
        "transition-transform duration-200 ease-spring hover:-translate-y-[3px] active:scale-95",
        onDark
          ? selected
            ? "bg-white text-ink shadow-[0_0_0_2px_var(--color-accent-soft)]"
            : "bg-white/10 text-white"
          : selected
            ? "bg-white text-ink shadow-[0_0_0_2px_var(--color-ink)]"
            : "bg-page text-ink",
        className,
      )}
      {...rest}
    >
      <span className="size-[18px] shrink-0 rounded-full" style={{ background: color }} />
      {label}
    </button>
  );
}

export type FilterOption = { id: string; label: string; dot?: string };

type FilterTabsProps = {
  options: FilterOption[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  className?: string;
};

export function FilterTabs({ options, value, onChange, label, className }: FilterTabsProps) {
  return (
    <div role="group" aria-label={label} className={cn("no-scrollbar flex gap-1.5 overflow-x-auto", className)}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className={cn(
              "flex min-h-10 shrink-0 items-center gap-[7px] rounded-full border border-line px-3.5 text-[12px] font-bold",
              "transition-transform duration-200 ease-spring active:scale-95",
              on ? "bg-ink text-white" : "bg-white text-ink",
            )}
          >
            {o.dot && <span className="size-2.5 rounded-full" style={{ background: o.dot }} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
