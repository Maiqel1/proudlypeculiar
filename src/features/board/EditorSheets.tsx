"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Field";
import { Sheet } from "@/components/ui/Sheet";
import { cn } from "@/lib/cn";
import { BoardView } from "./BoardView";
import { emptyBoard } from "./model";
import { TEMPLATES } from "./templates";

type TextSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  label: string;
  value: string;
  max: number;
  placeholder: string;
  onSave: (value: string) => void;
};

function TextForm({ label, value, max, placeholder, onSave }: Omit<TextSheetProps, "open" | "onOpenChange" | "title" | "description">) {
  const [text, setText] = useState(value);
  function submit(e: FormEvent) {
    e.preventDefault();
    onSave(text.trim());
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Label>
        <span className="flex justify-between">
          {label}
          <span aria-hidden="true">
            {text.length} / {max}
          </span>
        </span>
        <Input
          autoFocus
          value={text}
          maxLength={max}
          placeholder={placeholder}
          onChange={(e) => setText(e.target.value)}
          className="text-[20px] font-black tracking-[-0.03em]"
        />
      </Label>
      <Button type="submit" variant="blue" block>
        Save
      </Button>
    </form>
  );
}

export function TextSheet({ open, onOpenChange, title, description, ...form }: TextSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={title} description={description}>
      <TextForm key={String(open)} {...form} />
    </Sheet>
  );
}

type LayoutSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  current: string;
  year: number;
  onPick: (id: string) => void;
};

export function LayoutSheet({ open, onOpenChange, current, year, onPick }: LayoutSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Change layout" description="Your photos move across in the same order.">
      <div className="grid grid-cols-3 gap-3">
        {TEMPLATES.map((t) => {
          const on = t.id === current;
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(t.id)}
              className="flex flex-col items-center gap-2 text-center transition-transform duration-200 ease-spring active:scale-95"
            >
              <span
                className={cn("block w-full bg-white p-1", on ? "shadow-[0_0_0_3px_#3B5BFF]" : "shadow-[0_6px_16px_rgba(11,16,38,.14)]")}
              >
                <BoardView data={emptyBoard(t.id, year)} year={year} demo shadow={false} />
              </span>
              <span className="text-[12px] leading-tight font-bold">{t.name}</span>
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
