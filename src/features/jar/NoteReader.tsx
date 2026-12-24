"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ColorChip } from "@/components/ui/Chips";
import { TwoTap } from "@/components/ui/TwoTap";
import { unfoldIn } from "@/lib/motion";
import { PAPER } from "@/lib/palette";
import { NOTE_MAX, noteDate, type Category, type JarNote } from "./model";

type NoteReaderProps = {
  note: JarNote | null;
  categories: Category[];
  onClose: () => void;
  onAnother?: () => void;
  onEdit?: (body: string, categoryId: string) => Promise<void>;
  onDelete?: () => Promise<void>;
};

function bodySize(text: string) {
  if (text.length > 320) return "text-[17px]";
  if (text.length > 160) return "text-[21px]";
  return "text-[26px]";
}

export function NoteReader({ note, categories, onClose, onAnother, onEdit, onDelete }: NoteReaderProps) {
  return (
    <Dialog.Root open={note !== null} onOpenChange={(o) => !o && onClose()}>
      <AnimatePresence>
        {note && (
          <Dialog.Portal forceMount>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-ink/85 text-white focus:outline-none"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Dialog.Title className="sr-only">A note from {noteDate(note.createdAt, true)}</Dialog.Title>
                <Note key={note.id} note={note} categories={categories} onAnother={onAnother} onEdit={onEdit} onDelete={onDelete} />
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

type NoteProps = Omit<NoteReaderProps, "note" | "onClose"> & { note: JarNote };

function Note({ note, categories, onAnother, onEdit, onDelete }: NoteProps) {
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(note.body);
  const [categoryId, setCategoryId] = useState(note.categoryId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shownId = editing ? categoryId : note.categoryId;
  const cat = categories.find((c) => c.id === shownId);
  const choices = categories.filter((c) => !c.hidden || c.id === note.categoryId);

  function startEditing() {
    setBody(note.body);
    setCategoryId(note.categoryId);
    setError(null);
    setEditing(true);
  }

  async function run(task: () => Promise<void>, failed: string) {
    setBusy(true);
    setError(null);
    try {
      await task();
      return true;
    } catch {
      setError(failed);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    const text = body.trim();
    if (!text || !onEdit) return;
    if (text === note.body && categoryId === note.categoryId) {
      setEditing(false);
      return;
    }
    if (await run(() => onEdit(text, categoryId), "That didn't save. Check your connection and try again.")) setEditing(false);
  }

  return (
    <div className="relative mx-auto w-full max-w-[520px] flex-1 px-6 pt-[max(90px,14dvh)] pb-10" style={{ perspective: 600 }}>
      <motion.article
        variants={unfoldIn}
        initial="hidden"
        animate="shown"
        style={{
          transformOrigin: "50% 0",
          backgroundColor: PAPER[cat?.color ?? "cream"],
          backgroundImage: "linear-gradient(170deg, transparent 49.6%, rgba(11,16,38,.1) 50%, transparent 50.6%)",
        }}
        className="px-5 pt-[22px] pb-7 text-ink shadow-deep transition-[background-color] duration-300"
      >
        <div className="flex justify-between gap-3 text-[11px] font-extrabold tracking-[0.12em]">
          <span className="uppercase">{cat?.label ?? "A good thing"}</span>
          <span className="shrink-0">{noteDate(note.createdAt, true)}</span>
        </div>
        {editing ? (
          <>
            <label htmlFor={`${id}-body`} className="sr-only">
              Your note
            </label>
            <textarea
              id={`${id}-body`}
              rows={5}
              maxLength={NOTE_MAX}
              value={body}
              autoFocus
              onChange={(e) => setBody(e.target.value)}
              className="mt-2.5 w-full resize-none border-0 bg-transparent text-[18px] leading-[34px] font-bold tracking-[-0.01em] text-ink focus:outline-none"
              style={{ backgroundImage: "repeating-linear-gradient(transparent 0 calc(1lh - 1px), rgba(11,16,38,.14) calc(1lh - 1px) 1lh)" }}
            />
          </>
        ) : (
          <p className={`mt-[18px] leading-[1.2] font-extrabold tracking-[-0.03em] break-words whitespace-pre-line ${bodySize(note.body)}`}>{note.body}</p>
        )}
      </motion.article>

      {editing && (
        <div role="group" aria-label="Colour" className="mt-6 grid grid-cols-2 gap-2">
          {choices.map((c) => (
            <ColorChip key={c.id} color={PAPER[c.color]} label={c.label} selected={c.id === categoryId} onDark onClick={() => setCategoryId(c.id)} />
          ))}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 text-[13px] font-bold">
          {error}
        </p>
      )}

      {editing ? (
        <div className="mt-6 flex gap-2.5">
          <Button variant="white" size="md" className="flex-1" onClick={save} disabled={busy || !body.trim()}>
            {busy ? "Saving…" : "Save changes"}
          </Button>
          <Button variant="outline-dark" size="md" className="flex-1" onClick={() => setEditing(false)} disabled={busy}>
            Cancel
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-[30px] flex gap-2.5">
            <Dialog.Close asChild>
              <Button variant="white" size="md" className="flex-1">
                Fold it back
              </Button>
            </Dialog.Close>
            {onAnother && (
              <Button variant="outline-dark" size="md" className="flex-1" onClick={onAnother}>
                Another one
              </Button>
            )}
          </div>
          {(onEdit || onDelete) && (
            <div className="mt-3 flex justify-center gap-2">
              {onEdit && (
                <Button variant="link-dark" size="md" onClick={startEditing}>
                  Edit
                </Button>
              )}
              {onDelete && (
                <TwoTap
                  label="Delete"
                  confirm="Tap again to delete"
                  variant="link-dark"
                  armedVariant="white"
                  size="md"
                  disabled={busy}
                  onConfirm={() => void run(onDelete, "Couldn't delete it. Try again.")}
                />
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
