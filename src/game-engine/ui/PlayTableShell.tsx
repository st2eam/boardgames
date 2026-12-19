"use client";

import type { ReactNode } from "react";

export type PlayTableShellProps = {
  locale: string;
  title: ReactNode;
  /** Right-side meta chips / log button in the brown toolbar. */
  toolbarExtra?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Show mobile “Log” control when provided. */
  onOpenLog?: () => void;
  logLabel?: string;
};

/**
 * Shared cream table chrome + brown toolbar used by most Game Engine plugins.
 */
export function PlayTableShell({
  locale,
  title,
  toolbarExtra,
  children,
  className,
  onOpenLog,
  logLabel,
}: PlayTableShellProps) {
  const zh = locale === "zh";
  return (
    <div
      data-testid="play-table-shell"
      className={[
        "play-table-shell flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-primary-dark/25 bg-table-cream shadow-card",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="flex shrink-0 items-center gap-2 border-b border-primary-dark/15 bg-primary px-3 py-1.5 text-amber-50 sm:px-4 short-table:py-0.5">
        <p className="min-w-0 max-w-[45%] truncate font-heading text-sm font-bold">{title}</p>
        <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2 overflow-x-auto whitespace-nowrap text-xs text-amber-100/85 [scrollbar-width:none] sm:gap-3">
            {toolbarExtra}
          </div>
          {onOpenLog ? (
            <button
              type="button"
              onClick={onOpenLog}
              aria-haspopup="dialog"
              className="min-h-11 min-w-11 shrink-0 cursor-pointer touch-manipulation rounded-lg bg-white/15 px-2.5 font-heading text-xs font-bold text-amber-50 hover:bg-white/25 active:scale-[0.98]"
            >
              {logLabel ?? (zh ? "战报" : "Log")}
            </button>
          ) : null}
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-hidden p-1.5 sm:gap-2 sm:p-3 short-table:gap-1 short-table:p-1.5">
        {children}
      </div>
    </div>
  );
}

/** Felt / board frame used inside {@link PlayTableShell}. */
export function PlayFeltFrame({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={[
        "relative min-h-0 overflow-hidden rounded-xl border-[4px] border-[#4E342E] shadow-inner sm:rounded-2xl sm:border-[6px]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}
