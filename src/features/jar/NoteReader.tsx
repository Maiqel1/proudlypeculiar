"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/Button";
import { unfoldIn } from "@/lib/motion";
import { PAPER } from "@/lib/palette";
import { noteDate, type Category, type JarNote } from "./model";

type NoteReaderProps = {
  note: JarNote | null;
  categories: Category[];
  onClose: () => void;
  onAnother?: () => void;
};

function bodySize(text: string) {
  if (text.length > 320) return "text-[17px]";
  if (text.length > 160) return "text-[21px]";
  return "text-[26px]";
}

export function NoteReader({ note, categories, onClose, onAnother }: NoteReaderProps) {
  const cat = note ? categories.find((c) => c.id === note.categoryId) : undefined;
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
                <div className="relative mx-auto w-full max-w-[520px] flex-1 px-6 pt-[max(90px,14dvh)] pb-10" style={{ perspective: 600 }}>
                  <motion.article
                    key={note.id}
                    variants={unfoldIn}
                    initial="hidden"
                    animate="shown"
                    style={{
                      transformOrigin: "50% 0",
                      backgroundColor: PAPER[cat?.color ?? "cream"],
                      backgroundImage: "linear-gradient(170deg, transparent 49.6%, rgba(11,16,38,.1) 50%, transparent 50.6%)",
                    }}
                    className="px-5 pt-[22px] pb-7 text-ink shadow-deep"
                  >
                    <div className="flex justify-between gap-3 text-[11px] font-extrabold tracking-[0.12em]">
                      <span className="uppercase">{cat?.label ?? "A good thing"}</span>
                      <span className="shrink-0">{noteDate(note.createdAt, true)}</span>
                    </div>
                    <p className={`mt-[18px] leading-[1.2] font-extrabold tracking-[-0.03em] break-words whitespace-pre-line ${bodySize(note.body)}`}>
                      {note.body}
                    </p>
                  </motion.article>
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
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
