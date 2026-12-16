"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface Props {
  label: string;
  children: ReactNode;
  onDismiss?: () => void;
  testId?: string;
}

export function PlayModal({ label, children, onDismiss, testId }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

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
    <dialog
      ref={ref}
      aria-label={label}
      data-testid={testId}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] max-w-[calc(100%-2rem)] overflow-auto rounded-2xl bg-transparent p-0 text-primary-dark backdrop:bg-primary-dark/75"
      onCancel={(event) => {
        event.preventDefault();
        onDismiss?.();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss?.();
      }}
    >
      {children}
    </dialog>
  );
}
