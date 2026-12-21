"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Field";
import { Sheet } from "@/components/ui/Sheet";
import { cn } from "@/lib/cn";
import { PAPER, PAPER_COLORS, type PaperColor } from "@/lib/palette";
import { COLOR_NAMES, LABEL_MAX, type Category } from "./model";

type NewProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taken: PaperColor[];
  onCreate: (label: string, color: PaperColor) => Promise<void>;
};

function NewForm({ taken, onCreate }: Pick<NewProps, "taken" | "onCreate">) {
  const [label, setLabel] = useState("");
  const [color, setColor] = useState<PaperColor>(PAPER_COLORS.find((c) => !taken.includes(c)) ?? "blue");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const name = label.trim();
    if (!name) return;
    setBusy(true);
    setError(null);
    try {
      await onCreate(name, color);
    } catch {
      setError("Couldn't add it. You can have up to 6 of your own.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Label>
        Name
        <Input value={label} maxLength={LABEL_MAX} required autoFocus placeholder="Answered prayer" onChange={(e) => setLabel(e.target.value)} />
      </Label>
      <fieldset>
        <legend className="eyebrow mb-2.5 text-muted">PAPER COLOUR</legend>
        <div className="flex flex-wrap gap-3">
          {PAPER_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={c === color}
              aria-label={COLOR_NAMES[c]}
              onClick={() => setColor(c)}
              className={cn(
                "grid size-12 place-items-center rounded-full border border-line transition-transform duration-200 ease-spring active:scale-90",
                c === color && "shadow-[0_0_0_3px_#fff,0_0_0_5px_#0B1026]",
              )}
              style={{ background: PAPER[c] }}
            />
          ))}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="text-[13px] font-bold">
          {error}
        </p>
      )}
      <Button type="submit" variant="blue" block disabled={busy || !label.trim()}>
        {busy ? "Adding…" : "Add colour"}
      </Button>
    </form>
  );
}

export function NewCategorySheet({ open, onOpenChange, taken, onCreate }: NewProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="New colour" description="Name a kind of good thing and give it a paper colour.">
      <NewForm taken={taken} onCreate={onCreate} />
    </Sheet>
  );
}

type ManageProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  onRemove: (cat: Category) => Promise<void>;
};

export function ManageCategoriesSheet({ open, onOpenChange, categories, onRemove }: ManageProps) {
  const mine = categories.filter((c) => c.custom && !c.hidden);
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Your colours" description="Removing one hides it here. Old notes keep their colour.">
      <ul className="flex flex-col gap-2">
        {mine.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-3 rounded-[16px] bg-page py-2 pr-2 pl-4">
            <span className="flex items-center gap-2.5 text-[14px] font-bold">
              <span className="size-[18px] shrink-0 rounded-full" style={{ background: PAPER[c.color] }} />
              {c.label}
            </span>
            <Button variant="outline" size="sm" onClick={() => void onRemove(c)}>
              Remove
            </Button>
          </li>
        ))}
        {mine.length === 0 && <li className="text-[14px] font-semibold text-muted">No colours of your own yet.</li>}
      </ul>
    </Sheet>
  );
}
