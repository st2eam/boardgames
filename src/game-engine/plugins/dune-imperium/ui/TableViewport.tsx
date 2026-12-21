"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

// Scale only the game surface. Native dialogs use the top layer, outside the
// transformed board, so apply the same factor to their contents in CSS.
export function TableViewport({ size, speed, expanded, fast, children, cancel }: {
  size:string; speed:string; expanded: boolean; fast: boolean; children: ReactNode; cancel: () => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = frame.current!;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const scale = Math.min(width / 1920, height / 1080);
      root.style.setProperty("--table-scale", String(scale));
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={frame} data-size={size} data-speed={speed} data-testid="dune-table" data-fast={fast || undefined} data-expanded={expanded}
      onKeyDown={event => {
        if (event.key === "Escape" && !event.currentTarget.querySelector("dialog[open]")) cancel();
      }}
      className={`min-h-0 text-primary-dark [&_button:focus-visible]:outline-2 [&_button:focus-visible]:-outline-offset-2 [&_button:focus-visible]:outline-accent ${expanded
        ? "fixed inset-0 z-50 bg-surface pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]"
        : "relative h-full"}`}>
      {children}
    </div>
  );
}
