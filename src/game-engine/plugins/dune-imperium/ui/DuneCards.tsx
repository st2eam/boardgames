"use client";

import Image from "next/image";
import { useState } from "react";
import { PlayHorizontalRail } from "@/game-engine/ui";
import { isTwistedIntrigue } from "../twistedIntrigues";
import { board } from "../board";
import type { Card, Text } from "../catalog";
import { cardById, describeCard, imageForCard, starterPosition } from "../library";
import type { Choice, DuneView } from "../state";

export type Inspection =
  | { kind: "player" | "location" | "card"; id: string }
  | { kind: "market" | "conflict" | "actions" };

export interface TableControls {
  language: keyof Text;
  view: DuneView;
  myId: string;
  disabled: boolean;
  manual: boolean;
  setManual: (enabled: boolean) => void;
  name: (id: string) => string;
  inspect: (inspection: Inspection) => void;
  submit: (choice: Choice) => void;
}

/** Some cards use a single cell from the starter sheet. All card text is also available in the inspector. */
export function CardArt({ card, language, className }: {
  card: Card;
  language: keyof Text;
  className: string;
}) {
  const [failedImage, setFailedImage] = useState<string>();
  const source = imageForCard(card);
  const position = starterPosition(card);
  if (isTwistedIntrigue(card.id)) {
    return (
      <span aria-hidden="true" className={`relative block shrink-0 overflow-hidden rounded-md bg-table-rail text-table-cream ${className}`}>
        <Image fill unoptimized alt="" src={imageForCard(cardById("187"))!}
          className="scale-[1.7] object-cover object-[62%_center] origin-[50%_30%]" />
        <span className="absolute inset-x-0 bottom-0 truncate border-t border-accent bg-table-rail px-0.5 py-0.5 text-center font-heading text-xs font-bold">
          {card.name[language]}
        </span>
      </span>
    );
  }
  return (
    <span aria-hidden="true" className={`relative block shrink-0 overflow-hidden rounded-md bg-table-rail text-center text-accent-light ${className}`}>
      {!source || failedImage === source ? (
        <span className="absolute inset-0 grid place-items-center overflow-hidden p-1 font-heading text-xs font-bold">
          {card.name[language]}
        </span>
      ) : position ? (
        <span
          className="absolute inset-x-0 top-1/2 aspect-square -translate-y-1/2 bg-no-repeat [background-size:300%_300%]"
          style={{ backgroundImage: `url("${source}")`, backgroundPosition: position }}
        />
      ) : (
        <Image fill unoptimized alt="" src={source} className="object-contain" onError={() => setFailedImage(source)} />
      )}
    </span>
  );
}

export function ChoiceButton({ controls, choice, primary = false, preview = false }: {
  controls: TableControls;
  choice: Choice;
  primary?: boolean;
  preview?: boolean;
}) {
  const label = choice.label[controls.language];
  const inTwistedDetails = preview && choice.type === "playIntrigue" && choice.card && isTwistedIntrigue(choice.card);
  const place = preview && choice.type === "sendAgent" && choice.location ? board[choice.location] : null;
  return (
    <button
      type="button"
      disabled={controls.disabled}
      data-testid="dune-choice"
      data-action={choice.type}
      onClick={() => controls.submit(choice)}
      className={`shelf-button w-full rounded-xl px-3 py-2 leading-snug ${primary ? "shelf-button-primary" : ""} ${place ? "flex-col gap-1" : ""}`}
    >
      {inTwistedDetails ? label.replace(cardById(choice.card!).name[controls.language] + " · ", "") : label}
      {place && <span className="text-xs font-normal">
        {place.description[controls.language]}
        {place.combat && (controls.language === "zh" ? " · 可参战" : " · Combat")}
      </span>}
    </button>
  );
}

export function ChoiceList({ controls, choices, inspectCards = false, preview = false }: {
  controls: TableControls;
  choices: Choice[];
  inspectCards?: boolean;
  preview?: boolean;
}) {
  return (
    <div className={preview && choices.length >= 4 && choices.every(choice => choice.card && isTwistedIntrigue(choice.card))
      ? "grid gap-2 sm:grid-cols-2 sm:[&>div:last-child:nth-child(odd)]:col-span-2"
      : "grid gap-2"}>
      {choices.map((choice, index) => {
        const card = inspectCards && choice.card && cardById(choice.card);
        const details = controls.language === "zh" ? "详情" : "Details";
        return (
          <div key={index} className="flex items-center gap-2">
            <ChoiceButton controls={controls} choice={choice} primary={choices.length === 1} preview={preview} />
            {card && (
              <button type="button" className="shelf-link min-w-11 shrink-0 justify-center"
                aria-label={`${details} · ${card.name[controls.language]}`} aria-haspopup="dialog"
                onClick={() => controls.inspect({ kind: "card", id: card.id })}>
                {details}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function CardRow({ controls, cards, title, wide = false, compact = false }: {
  controls: TableControls;
  cards: string[];
  title: string;
  wide?: boolean;
  compact?: boolean;
}) {
  if (!cards.length) return null;
  const { language, inspect, view } = controls;
  return (
    <section className="min-w-0">
      <h3 className="mb-1 font-heading text-sm font-bold text-primary-dark">{title} · {cards.length}</h3>
      <PlayHorizontalRail className="lg:justify-start!">
        {cards.map((id, index) => {
          const card = cardById(id);
          const playable = view.legal.some(choice => choice.card === id);
          return (
            <button
              key={`${id}-${index}`}
              data-testid={`dune-card-${id}`}
              type="button"
              aria-haspopup="dialog"
              aria-label={card.name[language]}
              onClick={() => inspect({ kind: "card", id })}
              className={`group shrink-0 cursor-pointer rounded-lg border-2 p-1 text-xs hover:border-primary ${wide ? "w-32" : compact ? "w-[4.75rem]" : "w-24"} ${playable ? "border-accent bg-accent-light" : "border-transparent"}`}
            >
              <CardArt card={card} language={language} className={wide ? "aspect-[3/2]" : "aspect-[5/7]"} />
              <span className="mt-1 block truncate font-semibold group-hover:underline">{card.name[language]}</span>
            </button>
          );
        })}
      </PlayHorizontalRail>
    </section>
  );
}

export function CardDetails({ controls, id }: { controls: TableControls; id: string }) {
  const { view, language } = controls;
  const card = cardById(id);
  const choices = view.legal.filter(choice => choice.card === id);
  const source = imageForCard(card);
  const chinese = language === "zh";
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start short-table:flex-row short-table:items-start">
      {(source || isTwistedIntrigue(id)) && (
        <div className="w-[min(40%,12rem)] shrink-0 short-table:w-28">
          <CardArt card={card} language={language} className="aspect-[5/7] w-full" />
          {source && !starterPosition(card) && (
            <p className="mt-1 text-center text-xs text-muted-foreground">
              {chinese ? "英文牌图，效果以本局说明为准" : "Reference art. Use the effects shown here."}
            </p>
          )}
        </div>
      )}
      <div className="w-full min-w-0 space-y-3">
        {card.cost !== undefined && (
          <p className="font-semibold text-primary">{chinese ? "基础费用 " : "Base cost "}{card.cost}</p>
        )}
        <p className="whitespace-pre-line text-sm leading-relaxed">{describeCard(card, language)}</p>
        <ChoiceList controls={controls} choices={choices} preview />
      </div>
    </div>
  );
}

export function LeaderDraft({ controls }: { controls: TableControls }) {
  const { language, view } = controls;
  const choices = view.legal.filter(choice => choice.type === "chooseLeader");
  if (!choices.length) return null;
  return (
    <div data-testid="dune-leaders" className="grid gap-3 p-3 sm:grid-cols-2 xl:grid-cols-3">
      {choices.map((choice, index) => {
        const card = choice.card && cardById(choice.card);
        return (
          <div key={index} className="flex flex-col gap-2 rounded-xl bg-surface p-3 text-primary-dark">
            {card && (
              <>
                <button
                  type="button" aria-haspopup="dialog" aria-label={card.name[language]}
                  onClick={() => controls.inspect({ kind: "card", id: card.id })}
                  className="cursor-zoom-in rounded-md"
                >
                  <CardArt card={card} language={language} className="mx-auto aspect-[3/2] w-full max-w-64" />
                </button>
                <p className="flex-1 whitespace-pre-line text-sm leading-relaxed">{describeCard(card, language)}</p>
              </>
            )}
            <ChoiceButton controls={controls} choice={choice} primary />
          </div>
        );
      })}
    </div>
  );
}
