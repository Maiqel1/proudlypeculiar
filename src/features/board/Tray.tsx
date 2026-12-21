"use client";

import { motion } from "motion/react";
import { useRef, type ReactNode } from "react";
import { Plus } from "@/components/ui/icons";
import { refKey, type PhotoItem } from "@/features/photos/store";
import { cn } from "@/lib/cn";
import { pop } from "@/lib/motion";

const ROTS = [-4, 3, -2, 5, -3, 2];

type TrayProps = {
  items: PhotoItem[] | null;
  urls: Record<string, string>;
  used: Map<string, number>;
  adding: number;
  heading: ReactNode;
  hint: ReactNode;
  onPick: (item: PhotoItem) => void;
  onFiles: (files: File[]) => void;
  children: ReactNode;
};

export function Tray({ items, urls, used, adding, heading, hint, onPick, onFiles, children }: TrayProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="relative flex flex-col gap-2.5 rounded-t-[24px] bg-white px-3.5 pt-3.5 pb-[max(18px,env(safe-area-inset-bottom))] text-ink lg:rounded-[28px] lg:pb-4">
      <div className="flex min-h-6 items-center justify-between gap-3">
        <strong className="text-[13px] font-extrabold">{heading}</strong>
        <span className="text-right text-[12px] font-semibold text-muted">{hint}</span>
      </div>
      <div className="no-scrollbar -mx-3.5 flex gap-2 overflow-x-auto px-3.5 py-2.5 lg:flex-wrap lg:overflow-visible">
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={adding > 0}
          className="flex h-14 w-16 flex-none flex-col items-center justify-center gap-0.5 rounded-[6px] border-[1.5px] border-dashed border-line-strong bg-page text-ink transition-transform duration-200 ease-spring hover:-translate-y-1 active:scale-95 disabled:opacity-60"
          aria-label="Add photos from your phone"
        >
          {adding > 0 ? (
            <span className="text-[11px] font-bold">Adding…</span>
          ) : (
            <>
              <Plus size={18} strokeWidth={2.4} />
              <span className="text-[10px] font-extrabold">Add</span>
            </>
          )}
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            onFiles(files);
          }}
        />
        {items === null
          ? Array.from({ length: 4 }, (_, i) => <span key={i} className="h-14 w-16 flex-none rounded-[4px] bg-page" />)
          : items.map((item, i) => {
              const k = refKey(item.ref);
              const url = urls[k];
              const spot = used.get(k);
              return (
                <motion.button
                  key={k}
                  type="button"
                  layout
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1, rotate: ROTS[i % ROTS.length] }}
                  whileHover={{ y: -6, rotate: -4 }}
                  whileTap={{ scale: 0.92 }}
                  transition={pop}
                  onClick={() => onPick(item)}
                  aria-label={spot ? `Photo ${i + 1}, in spot ${spot} on your board` : `Photo ${i + 1}, add it to your board`}
                  className="relative h-14 w-16 flex-none overflow-hidden border-[3px] border-white bg-haze shadow-[0_2px_8px_rgba(11,16,38,.2)]"
                >
                  {url && <img src={url} alt="" draggable={false} className="size-full object-cover" />}
                  {spot && (
                    <span className="absolute inset-x-0 bottom-0 bg-ink/80 py-px text-center text-[9px] font-extrabold tracking-[0.1em] text-white">
                      SPOT {spot}
                    </span>
                  )}
                </motion.button>
              );
            })}
      </div>
      <div className={cn("flex gap-2")}>{children}</div>
    </div>
  );
}
