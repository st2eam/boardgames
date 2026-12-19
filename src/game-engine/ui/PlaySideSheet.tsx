"use client";

import { useEffect, useId, useRef, type PointerEvent, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { shelfEaseOut, shelfPanel } from "@/shared/ui/shelf-motion";

export type PlaySideSheetProps = {
  locale: string;
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
};

function isBackdrop(event: PointerEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX > right ||
    event.clientY < top || event.clientY > bottom;
}

export function PlaySideSheet({ locale, open, onClose, title, children }: PlaySideSheetProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const backdropPressed = useRef(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      closeRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <motion.dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      closedby="any"
      initial={{ opacity: 0, y: reduce ? 0 : 32 }}
      animate={{ opacity: open ? 1 : 0, y: open || reduce ? 0 : 32 }}
      transition={reduce ? { duration: 0.15, ease: shelfEaseOut } : shelfPanel}
      onClose={(event) => {
        if (open && !event.currentTarget.open) onClose();
      }}
      onPointerDown={(event) => {
        backdropPressed.current = isBackdrop(event);
      }}
      onPointerUp={(event) => {
        const dismiss = backdropPressed.current && isBackdrop(event);
        backdropPressed.current = false;
        if (dismiss && !("closedBy" in HTMLDialogElement.prototype)) {
          event.currentTarget.close();
        }
      }}
      className="play-side-sheet engine-panel-surface fixed inset-x-0 top-auto bottom-0 mx-auto h-[70dvh] max-h-[70dvh] w-full max-w-none overscroll-contain overflow-hidden rounded-t-2xl border border-border bg-table-cream text-primary-dark shadow-dialog backdrop:overflow-hidden backdrop:overscroll-contain backdrop:bg-black/45 lg:bottom-4 lg:max-w-lg lg:rounded-2xl"
    >
      <div className="flex h-full min-h-0 flex-col pb-[env(safe-area-inset-bottom)]">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-1">
          <h2 id={titleId} className="font-heading text-base font-bold">{title}</h2>
          <button
            ref={closeRef}
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-11 min-w-11 cursor-pointer rounded-lg px-3 text-sm font-bold hover:bg-surface"
          >
            {locale === "zh" ? "关闭" : "Close"}
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain p-3">
          {open && children}
        </div>
      </div>
    </motion.dialog>
  );
}
