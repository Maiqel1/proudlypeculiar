"use client";

import { useGesture } from "@use-gesture/react";
import type { RefObject } from "react";
import { Plus } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { FillImage, SlotFrame } from "./BoardView";
import { clampFill, type Fill } from "./fit";
import type { SlotFill } from "./model";
import { CANVAS_W, type Slot } from "./templates";

type EditorSlotProps = {
  slot: Slot;
  index: number;
  fill?: SlotFill;
  url?: string;
  selected: boolean;
  animate: boolean;
  boardRef: RefObject<HTMLDivElement | null>;
  pinching: RefObject<boolean>;
  onSelect: () => void;
  onChange: (fill: SlotFill) => void;
};

type Memo = { x: number; y: number; px: number };

export function nudgeFill(slot: Slot, fill: SlotFill, next: Partial<Fill>): SlotFill {
  return { ...fill, ...clampFill(slot.w, slot.h, fill.pw, fill.ph, { ...fill, ...next }) };
}

export function EditorSlot({ slot, index, fill, url, selected, animate, boardRef, pinching, onSelect, onChange }: EditorSlotProps) {
  const bind = useGesture(
    {
      onDrag: ({ movement: [mx, my], tap, memo, cancel }) => {
        if (tap) {
          onSelect();
          return memo;
        }
        if (!fill) return memo;
        if (pinching.current) {
          cancel();
          return memo;
        }
        const m: Memo = memo ?? {
          x: fill.x,
          y: fill.y,
          px: (boardRef.current?.getBoundingClientRect().width ?? CANVAS_W) / CANVAS_W,
        };
        const a = (-(slot.rotate ?? 0) * Math.PI) / 180;
        const dx = mx * Math.cos(a) - my * Math.sin(a);
        const dy = mx * Math.sin(a) + my * Math.cos(a);
        onChange(nudgeFill(slot, fill, { x: m.x + dx / (slot.w * m.px), y: m.y + dy / (slot.h * m.px) }));
        return m;
      },
      onDragStart: () => {
        if (fill && !selected) onSelect();
      },
    },
    { drag: { filterTaps: true, pointer: { keys: false } } },
  );

  const n = index + 1;
  return (
    <SlotFrame
      slot={slot}
      {...bind()}
      data-slot={slot.id}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={fill ? `Photo ${n}. Drag to move it.` : `Empty spot ${n}`}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
          return;
        }
        if (!fill || !selected) return;
        const step = 0.03;
        const moves: Record<string, Partial<Fill>> = {
          ArrowLeft: { x: fill.x - step },
          ArrowRight: { x: fill.x + step },
          ArrowUp: { y: fill.y - step },
          ArrowDown: { y: fill.y + step },
          "+": { scale: fill.scale + 0.15 },
          "=": { scale: fill.scale + 0.15 },
          "-": { scale: fill.scale - 0.15 },
        };
        const mv = moves[e.key];
        if (mv) {
          e.preventDefault();
          onChange(nudgeFill(slot, fill, mv));
        }
      }}
      className={cn("touch-none", fill ? "cursor-grab active:cursor-grabbing" : "cursor-pointer", selected && "z-10")}
      innerClassName={cn(
        selected && "ring-[3px] ring-accent",
        !fill && "border-[1.5px] border-dashed border-line-strong bg-page",
        !fill && selected && "border-accent bg-accent-soft/40",
      )}
    >
      {fill ? (
        <FillImage fill={fill} slot={slot} url={url} animate={animate} />
      ) : (
        <span className="absolute inset-0 grid place-items-center text-faint">
          <Plus size={18} strokeWidth={2} />
        </span>
      )}
    </SlotFrame>
  );
}
