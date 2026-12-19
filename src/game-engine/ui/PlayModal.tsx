"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { shelfEaseOut, shelfPanel } from "@/shared/ui/shelf-motion";

interface Props {
  label: string;
  children: ReactNode;
  onDismiss?: () => void;
  testId?: string;
}

export function PlayModal({ label, children, onDismiss, testId }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <motion.dialog
      ref={ref}
      aria-label={label}
      data-testid={testId}
      initial={{ opacity: 0, y: reduce ? 0 : 20, scale: reduce ? 1 : 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={reduce ? { duration: 0.15, ease: shelfEaseOut } : shelfPanel}
      className="play-modal engine-panel-surface fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] max-w-[calc(100%-2rem)] overflow-auto rounded-2xl bg-transparent p-0 text-primary-dark backdrop:bg-primary-dark/75"
      onCancel={(event) => {
        event.preventDefault();
        onDismiss?.();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss?.();
      }}
    >
      {children}
    </motion.dialog>
  );
}
