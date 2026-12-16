"use client";

import { useMemo } from "react";
import { GoTable, type GoView } from "@/game-engine/plugins/go";
import type { PluginTableProps } from "@/game-engine/ui";
import { GoTutorPanel } from "@/features/chat/GoTutorPanel";
import {
  formatGoPlayContext,
  goTutorSuggestedPrompts,
} from "@/lib/go/boardContext";

function GameTutor({ locale, view }: { locale: string; view: GoView }) {
  const boardContext = useMemo(() => {
    const blackCap =
      view.seats.find((s) => s.color === "black")?.captures ?? 0;
    const whiteCap =
      view.seats.find((s) => s.color === "white")?.captures ?? 0;
    return formatGoPlayContext({
      size: view.size,
      boardAscii: view.boardAscii,
      toActColor: view.toActColor,
      lastMoveLabel: view.lastMoveLabel,
      captures: { black: blackCap, white: whiteCap },
      komi: view.komi,
      phase: view.phase,
      scores: view.scores,
      locale,
    });
  }, [view, locale]);

  const suggestedPrompts = useMemo(
    () => goTutorSuggestedPrompts(locale, "play"),
    [locale],
  );

  return (
    <GoTutorPanel
      locale={locale}
      boardContext={boardContext}
      suggestedPrompts={suggestedPrompts}
    />
  );
}

export function GoTableWithTutor(props: PluginTableProps) {
  return <GoTable {...props} TutorPanel={GameTutor} />;
}
