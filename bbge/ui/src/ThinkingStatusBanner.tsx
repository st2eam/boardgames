"use client";

import { useId, useState } from "react";

export type ThinkingStatusTone = "idle" | "you" | "wait" | "done";

export type ThinkingStatusBannerProps = {
  locale: string;
  text: string;
  tone?: ThinkingStatusTone;
  /** AI thinking stream — tap to expand. */
  detail?: string | null;
  /** Dark felt tables (e.g. CABO). */
  inverse?: boolean;
  className?: string;
};

/**
 * Compact status strip with optional expandable LLM thinking.
 */
export function ThinkingStatusBanner({
  locale,
  text,
  tone = "idle",
  detail,
  inverse = false,
  className,
}: ThinkingStatusBannerProps) {
  const zh = locale === "zh";
  const [open, setOpen] = useState(false);
  const detailId = useId();
  const bar = inverse
    ? tone === "you"
      ? "border-amber-300/50 bg-amber-950/55 text-amber-50"
      : tone === "wait"
        ? "border-sky-300/40 bg-sky-950/50 text-sky-50"
        : tone === "done"
          ? "border-emerald-300/40 bg-emerald-950/50 text-emerald-50"
          : "border-white/20 bg-black/30 text-white"
    : tone === "you"
      ? "border-accent bg-amber-50 text-amber-950"
      : tone === "wait"
        ? "border-sky-200 bg-sky-50 text-sky-950"
        : tone === "done"
          ? "border-emerald-200 bg-emerald-50 text-emerald-950"
          : "border-border bg-white/90 text-primary-dark";

  return (
    <div
      className={[
        "relative flex min-h-11 shrink-0 flex-col justify-center rounded-xl border px-3 py-1.5 sm:px-4 sm:py-2",
        bar,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <div role="status" className="flex min-w-0 flex-1 items-center gap-2">
          <span
            aria-hidden="true"
            className={[
              "h-2.5 w-2.5 shrink-0 rounded-full",
              tone === "you" ? "bg-accent" :
                tone === "wait" ? "bg-sky-500" :
                tone === "done" ? "bg-emerald-500" :
                inverse ? "bg-white/50" : "bg-stone-400",
            ].join(" ")}
          />
          <p className="min-w-0 break-words font-heading text-sm font-semibold leading-tight">{text}</p>
        </div>
        {detail && (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={open ? detailId : undefined}
            onClick={() => setOpen((visible) => !visible)}
            className="min-h-11 shrink-0 cursor-pointer rounded-lg px-2 text-xs font-semibold underline underline-offset-4"
          >
            {open ? (zh ? "收起思路" : "Hide thoughts") : (zh ? "查看思路" : "Show thoughts")}
          </button>
        )}
      </div>

      {detail && open ? (
        <div
          id={detailId}
          className={[
            "mt-1.5 max-h-[min(10rem,25dvh)] overflow-auto overscroll-contain rounded-lg p-2.5 text-left shadow-sm",
            inverse
              ? "border border-white/15 bg-black/40"
              : "border border-sky-200/80 bg-white",
          ].join(" ")}
        >
          <p
            className={[
              "mb-1 font-heading text-[10px] font-bold uppercase tracking-wide",
              inverse ? "text-sky-200" : "text-sky-700",
            ].join(" ")}
          >
            {zh ? "当前思路" : "Current thoughts"}
          </p>
          <pre
            className={[
              "whitespace-pre-wrap break-words font-sans text-xs leading-relaxed",
              inverse ? "text-white/85" : "text-stone-700",
            ].join(" ")}
          >
            {detail}
          </pre>
        </div>
      ) : null}
    </div>
  );
}
