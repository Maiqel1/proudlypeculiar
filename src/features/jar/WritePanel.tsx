"use client";

import { motion, useAnimate } from "motion/react";
import { useEffect, useEffectEvent, useId, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { ColorChip } from "@/components/ui/Chips";
import { Plus } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { PAPER, type PaperColor } from "@/lib/palette";
import { useCalmMotion } from "@/lib/useCalmMotion";
import { ManageCategoriesSheet, NewCategorySheet } from "./CategorySheets";
import { CUSTOM_CAP, NOTE_MAX, noteDate, notePlaceholders, type Category, type JarNote } from "./model";

export type Draft = { body: string; categoryId: string | null };

type WritePanelProps = {
  categories: Category[];
  draft: Draft;
  onDraft: (draft: Draft) => void;
  onSave: (body: string, categoryId: string) => Promise<JarNote | null>;
  onFolded: (note: JarNote, paper: DOMRect) => void;
  onNewCategory: (label: string, color: PaperColor) => Promise<Category>;
  onRetireCategory: (cat: Category) => Promise<void>;
  dark?: boolean;
  rows?: number;
  autoFold?: number;
  className?: string;
};

const noop = () => () => {};

export function WritePanel({
  categories,
  draft,
  onDraft,
  onSave,
  onFolded,
  onNewCategory,
  onRetireCategory,
  dark = false,
  rows = 5,
  autoFold = 0,
  className,
}: WritePanelProps) {
  const id = useId();
  const calm = useCalmMotion();
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"new" | "manage" | null>(null);
  const today = useSyncExternalStore(noop, () => noteDate(new Date().toISOString()), () => "");
  const visible = categories.filter((c) => !c.hidden);
  const current = visible.find((c) => c.id === draft.categoryId) ?? visible[0];
  const custom = visible.filter((c) => c.custom);
  const examples = notePlaceholders(current?.id);
  const [turn, setTurn] = useState({ cat: "", n: 0 });
  const typing = draft.body.length > 0;
  const catId = current?.id ?? "";

  useEffect(() => {
    if (typing) return;
    const t = window.setInterval(() => setTurn((r) => ({ cat: catId, n: r.cat === catId ? r.n + 1 : 1 })), 3500);
    return () => window.clearInterval(t);
  }, [catId, typing]);

  const example = examples[(turn.cat === catId ? turn.n : 0) % examples.length];

  async function fold() {
    const text = draft.body.trim();
    const paper = scope.current;
    if (!text || !current || !paper) return;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    setBusy(true);
    setError(null);
    let note: JarNote | null;
    try {
      note = await onSave(text, current.id);
    } catch {
      setError("That didn't save. Check your connection and try again.");
      setBusy(false);
      return;
    }
    if (!note) {
      setBusy(false);
      return;
    }
    if (!calm) await animate(paper, { scaleY: 0.3, scaleX: 0.46, rotate: -10 }, { duration: 0.3, ease: [0.3, 0, 0.4, 1] });
    const rect = paper.getBoundingClientRect();
    await animate(paper, { opacity: 0 }, { duration: 0 });
    onFolded(note, rect);
    onDraft({ body: "", categoryId: current.id });
    await animate(paper, { scaleX: 1, scaleY: 1, rotate: -1.5, y: calm ? 0 : -40 }, { duration: 0 });
    await animate(paper, { opacity: 1, y: 0 }, calm ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 16, delay: 0.5 });
    setBusy(false);
  }

  const foldNow = useEffectEvent(() => void fold());
  useEffect(() => {
    if (!autoFold) return;
    const t = window.setTimeout(foldNow, 450);
    return () => window.clearTimeout(t);
  }, [autoFold]);

  return (
    <div className={cn("flex flex-col", className)}>
      <motion.div
        ref={scope}
        style={{ rotate: -1.5, backgroundColor: PAPER[current?.color ?? "cream"] }}
        className="relative origin-center px-4 pt-4 pb-2.5 text-ink shadow-[0_14px_30px_rgba(11,16,38,.22)] transition-[background-color] duration-300 lg:px-6 lg:pt-6"
      >
        <div className="flex justify-between gap-3 text-[11px] font-extrabold tracking-[0.12em] lg:text-[12px]">
          <span className="truncate uppercase">{current?.label}</span>
          <span className="shrink-0">{today}</span>
        </div>
        <label htmlFor={`${id}-text`} className="sr-only">
          Your note
        </label>
        <textarea
          id={`${id}-text`}
          rows={rows}
          maxLength={NOTE_MAX}
          value={draft.body}
          onChange={(e) => onDraft({ ...draft, body: e.target.value })}
          placeholder={example}
          className="mt-2.5 w-full resize-none border-0 bg-transparent text-[18px] leading-[34px] font-bold tracking-[-0.01em] text-ink placeholder:text-ink/45 focus:outline-none lg:text-[21px] lg:leading-[40px]"
          style={{ backgroundImage: "repeating-linear-gradient(transparent 0 calc(1lh - 1px), rgba(11,16,38,.14) calc(1lh - 1px) 1lh)" }}
        />
      </motion.div>

      <div className="mt-6 mb-2.5 flex items-center justify-between">
        <p className={cn("eyebrow", dark ? "text-white/70" : "text-muted")}>PICK A COLOUR</p>
        {custom.length > 0 && (
          <button
            type="button"
            onClick={() => setSheet("manage")}
            className={cn("min-h-9 text-[12px] font-bold", dark ? "text-accent-soft" : "text-accent")}
          >
            Edit
          </button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {visible.map((c) => (
          <ColorChip
            key={c.id}
            color={PAPER[c.color]}
            label={c.label}
            selected={c.id === current?.id}
            onDark={dark}
            onClick={() => onDraft({ ...draft, categoryId: c.id })}
          />
        ))}
        {custom.length < CUSTOM_CAP && (
          <button
            type="button"
            onClick={() => setSheet("new")}
            className={cn(
              "flex min-h-12 items-center gap-2.5 rounded-full border-[1.5px] border-dashed px-3 py-1.5 text-left text-[12px] font-bold",
              "transition-transform duration-200 ease-spring hover:-translate-y-[3px] active:scale-95",
              dark ? "border-white/30 text-white" : "border-line-strong text-ink",
            )}
          >
            <span className={cn("grid size-[18px] shrink-0 place-items-center rounded-full", dark ? "bg-white/15" : "bg-page")}>
              <Plus size={14} strokeWidth={2.4} />
            </span>
            New colour
          </button>
        )}
      </div>

      <div className="mt-6 flex flex-col gap-2">
        {error && (
          <p role="alert" className="text-[13px] font-bold">
            {error}
          </p>
        )}
        <Button variant={dark ? "white" : "ink"} size="lg" block onClick={fold} disabled={busy || !draft.body.trim()}>
          {busy ? "Folding…" : "Fold it & drop it in"}
        </Button>
      </div>

      <NewCategorySheet
        open={sheet === "new"}
        onOpenChange={(o) => setSheet(o ? "new" : null)}
        taken={visible.map((c) => c.color)}
        onCreate={async (label, color) => {
          const cat = await onNewCategory(label, color);
          onDraft({ ...draft, categoryId: cat.id });
          setSheet(null);
        }}
      />
      <ManageCategoriesSheet
        open={sheet === "manage"}
        onOpenChange={(o) => setSheet(o ? "manage" : null)}
        categories={categories}
        onRemove={async (cat) => {
          await onRetireCategory(cat).catch(() => undefined);
          if (draft.categoryId === cat.id) onDraft({ ...draft, categoryId: null });
        }}
      />
    </div>
  );
}
