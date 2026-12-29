"use client";

import Link from "next/link";
import { Sheet } from "@/components/ui/Sheet";
import { cn } from "@/lib/cn";
import { boardHref, FIRST_YEAR } from "./params";

type YearSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentYear: number;
  made?: ReadonlySet<number>;
};

export function YearSheet({ open, onOpenChange, currentYear, made }: YearSheetProps) {
  const years = Array.from({ length: currentYear - FIRST_YEAR + 1 }, (_, i) => currentYear - i);
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Which year?"
      description={made?.size ? "Pick any year to make its board. The dark ones are already made: tap to open them." : "Pick any year to make its board."}
    >
      <ul className="grid grid-cols-4 gap-2 sm:grid-cols-5">
        {years.map((y) => {
          const done = made?.has(y) ?? false;
          return (
            <li key={y}>
              <Link
                href={boardHref(done ? "/board/edit" : "/board", y, currentYear)}
                onClick={() => onOpenChange(false)}
                aria-label={done ? `Open your ${y} board` : `Make a board for ${y}`}
                className={cn(
                  "grid min-h-12 place-items-center rounded-full text-[15px] font-extrabold transition-transform duration-200 ease-spring active:scale-95",
                  done ? "bg-ink text-white" : "border border-line bg-white text-ink hover:border-ink",
                )}
              >
                {y}
              </Link>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
