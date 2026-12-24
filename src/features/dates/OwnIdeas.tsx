"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { ColorChip } from "@/components/ui/Chips";
import { Input, Label, Textarea } from "@/components/ui/Field";
import { Sheet } from "@/components/ui/Sheet";
import { TwoTap } from "@/components/ui/TwoTap";
import { PAPER } from "@/lib/palette";
import { DATE_CATEGORIES, DATE_CATEGORY_IDS, IDEA_MAX, type DateCategory, type DateIdea } from "./model";

type OwnIdeasProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ideas: DateIdea[];
  onAdd: (input: { category: DateCategory; idea: string; tip: string }) => Promise<void>;
  onRemove: (idea: DateIdea) => Promise<void>;
};

export function OwnIdeasSheet({ open, onOpenChange, ideas, onAdd, onRemove }: OwnIdeasProps) {
  const [category, setCategory] = useState<DateCategory>("indoor");
  const [idea, setIdea] = useState("");
  const [tip, setTip] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mine = ideas.filter((i) => i.own);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const text = idea.trim();
    if (!text) return;
    setBusy(true);
    setError(null);
    try {
      await onAdd({ category, idea: text, tip: tip.trim() });
      setIdea("");
      setTip("");
    } catch {
      setError("Couldn't add it. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(i: DateIdea) {
    setError(null);
    await onRemove(i).catch(() => setError("Couldn't remove it. Try again."));
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Add your own" description="Your ideas go in the jar with ours. Only you can pull them.">
      <form onSubmit={submit} className="flex flex-col gap-5">
        <fieldset>
          <legend className="eyebrow mb-2.5 text-muted">WHAT KIND</legend>
          <div className="grid grid-cols-2 gap-2">
            {DATE_CATEGORY_IDS.map((id) => (
              <ColorChip
                key={id}
                color={PAPER[DATE_CATEGORIES[id].color]}
                label={DATE_CATEGORIES[id].label}
                selected={id === category}
                onClick={() => setCategory(id)}
              />
            ))}
          </div>
        </fieldset>
        <Label>
          The idea
          <Textarea
            rows={3}
            value={idea}
            maxLength={IDEA_MAX}
            required
            placeholder="Go to the cinema alone on a weekday afternoon."
            onChange={(e) => setIdea(e.target.value)}
          />
        </Label>
        <Label>
          A little tip, if you like
          <Input value={tip} maxLength={IDEA_MAX} placeholder="Get the big popcorn." onChange={(e) => setTip(e.target.value)} />
        </Label>
        {error && (
          <p role="alert" className="text-[13px] font-bold">
            {error}
          </p>
        )}
        <Button type="submit" variant="blue" block disabled={busy || !idea.trim()}>
          {busy ? "Adding…" : "Put it in the jar"}
        </Button>
      </form>

      {mine.length > 0 && (
        <div className="mt-8">
          <h3 className="text-[17px] font-extrabold tracking-[-0.02em]">Your ideas in the jar</h3>
          <ul className="mt-3 flex flex-col gap-2">
            {mine.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 rounded-[16px] bg-page py-2 pr-2 pl-4">
                <span className="flex min-w-0 items-center gap-2.5 text-[14px] font-bold">
                  <span className="size-[18px] shrink-0 rounded-full" style={{ background: PAPER[DATE_CATEGORIES[i.category].color] }} />
                  <span className="min-w-0 break-words">{i.idea}</span>
                </span>
                <TwoTap label="Remove" confirm="Sure?" variant="outline" className="shrink-0" onConfirm={() => void remove(i)} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </Sheet>
  );
}
