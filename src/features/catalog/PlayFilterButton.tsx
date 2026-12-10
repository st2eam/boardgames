"use client";

import { motion, useReducedMotion } from "motion/react";
import { shelfPress } from "@/shared/ui/shelf-motion";

function PlayIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14Z" />
    </svg>
  );
}

interface Props {
  label: string;
  selected: boolean;
  onToggle: () => void;
  layout?: "block" | "pill";
}

export function PlayFilterButton({
  label,
  selected,
  onToggle,
  layout = "block",
}: Props) {
  const reduceMotion = useReducedMotion();
  const layoutClass = layout === "pill" ? "shrink-0" : "w-full";

  return (
    <motion.button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className={`shelf-button ${layoutClass}`}
      whileTap={reduceMotion ? undefined : { scale: 0.97 }}
      transition={shelfPress}
    >
      <PlayIcon className={layout === "pill" ? "h-3 w-3" : "h-3.5 w-3.5"} />
      {label}
    </motion.button>
  );
}
