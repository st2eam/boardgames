"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "motion/react";

interface Props {
  value: number;
  className?: string;
}

export function AnimatedNumber({ value, className }: Props) {
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const prev = useRef(value);

  useEffect(() => {
    const controls = animate(prev.current, value, {
      duration: reduceMotion ? 0 : 0.45,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    prev.current = value;
    return () => controls.stop();
  }, [value, reduceMotion]);

  return (
    <span className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {reduceMotion ? value : display}
    </span>
  );
}
