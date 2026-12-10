"use client";

import { motion, useReducedMotion } from "motion/react";
import { shelfIndicator } from "./shelf-motion";

export function ShelfSelectionIndicator({ id }: { id: string }) {
  const reduceMotion = useReducedMotion();

  return reduceMotion ? (
    <span aria-hidden="true" className="shelf-segment-indicator" />
  ) : (
    <motion.span
      aria-hidden="true"
      className="shelf-segment-indicator"
      layoutId={id}
      transition={shelfIndicator}
    />
  );
}
