"use client";

import { useRef } from "react";
import { Plus } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { OCCASIONS, type Occasion } from "./model";

export function OccasionChips({ value, onChange }: { value: Occasion; onChange: (o: Occasion) => void }) {
  return (
    <div role="group" aria-label="The occasion" className="flex flex-wrap gap-1.5">
      {OCCASIONS.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className={cn(
              "min-h-11 rounded-full px-3.5 text-[13px] transition-transform duration-200 ease-spring active:scale-95",
              on ? "bg-ink font-bold text-white" : "bg-page font-semibold text-ink",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function CoverPicker({ url, onPick, className }: { url: string | null; onPick: (file: File) => void; className?: string }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => input.current?.click()}
        aria-label={url ? "Change the cover photo" : "Add a cover photo"}
        className={cn(
          "relative grid aspect-[3/4] w-[108px] shrink-0 place-items-center overflow-hidden rounded-[12px] bg-haze/60 text-center text-[11px] font-bold text-muted",
          "transition-transform duration-200 ease-spring active:scale-95",
          className,
        )}
      >
        {url ? (
          <img src={url} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1.5">
            <Plus size={18} />
            Cover photo
          </span>
        )}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(f);
          e.target.value = "";
        }}
      />
    </>
  );
}
