"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useDragControls } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { settle } from "@/lib/motion";

type SheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  overlayClassName?: string;
};

export function Sheet({ open, onOpenChange, title, description, children, className, overlayClassName }: SheetProps) {
  const drag = useDragControls();
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className={cn("fixed inset-0 z-40 data-[state=closed]:pointer-events-none", overlayClassName ?? "bg-ink/55")}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount>
              <motion.div
                className={cn(
                  "fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-lg flex-col overflow-y-auto rounded-t-[28px] bg-white px-6 pt-2 text-ink",
                  "pb-[max(24px,env(safe-area-inset-bottom))] focus:outline-none data-[state=closed]:pointer-events-none",
                  className,
                )}
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={settle}
                drag="y"
                dragListener={false}
                dragControls={drag}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.7 }}
                onDragEnd={(_, info) => {
                  if (info.offset.y > 110 || info.velocity.y > 600) onOpenChange(false);
                }}
              >
                <div
                  className="flex h-8 shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
                  onPointerDown={(e) => drag.start(e)}
                >
                  <span className="h-1.5 w-10 rounded-full bg-line" />
                </div>
                <Dialog.Title className="display text-[28px]">{title}</Dialog.Title>
                {description ? (
                  <Dialog.Description className="mt-2 text-[14px] leading-relaxed text-muted">{description}</Dialog.Description>
                ) : (
                  <Dialog.Description className="sr-only">{typeof title === "string" ? title : "Dialog"}</Dialog.Description>
                )}
                <div className="mt-5">{children}</div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
