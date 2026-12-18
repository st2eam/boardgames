"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PlayActionDock, type PluginTableProps } from "@/game-engine/ui";
import type { projectHoldemView } from "../projectView";
import styles from "./BettingDock.module.css";

type View = ReturnType<typeof projectHoldemView>;
type Props = Pick<PluginTableProps, "locale" | "onAction" | "onRematch" | "disabled"> & {
  view: View;
  summary: string;
  detail: string;
  portrait: ReactNode;
};

const fractions = [1 / 3, 1 / 2, 3 / 4, 1] as const;
const chips = new Intl.NumberFormat("en-US");

export function BettingDock({
  view, locale, onAction, onRematch, disabled, summary, detail, portrait,
}: Props) {
  const finished = view.phase === "finished";
  const zh = locale === "zh";
  const funded = view.seats.filter((seat) => seat.stack > 0).length >= 2;
  return (
    <PlayActionDock className={styles.dock}>
      <div className={styles.inner} data-finished={finished}>
        <div role="status" aria-atomic="true" className={styles.status}>
          {portrait && <div className={styles.portrait} aria-hidden="true">{portrait}</div>}
          <div className={styles.copy}>
            <strong title={summary}>{summary}</strong>
            {detail && <span title={detail}>{detail}</span>}
          </div>
        </div>
        {finished ? (
          !funded ? null : onRematch ? (
            <button type="button" className={styles.gold} disabled={disabled} onClick={onRematch}>
              {zh ? "下一手" : "Next hand"}
            </button>
          ) : (
            <span className={styles.wait}>
              {zh ? "等待房主发牌" : "Waiting for host"}
            </span>
          )
        ) : (
          <BettingControls
            key={[view.handNumber, view.street, view.you?.id, view.currentBet, view.you?.streetBet].join("/")}
            view={view} locale={locale} disabled={disabled} onAction={onAction}
          />
        )}
      </div>
    </PlayActionDock>
  );
}

function BettingControls({
  view, locale, disabled, onAction,
}: Pick<Props, "view" | "locale" | "disabled" | "onAction">) {
  const zh = locale === "zh";
  const { you, legal, potTotal, currentBet } = view;
  const wager = currentBet ? (zh ? "加注至" : "Raise to") : (zh ? "下注" : "Bet");
  const active = !disabled && !!you && view.currentPlayerId === you.id;
  const raise = legal.find((action) => action.type === "raise");
  const canRaise = active && !!raise;
  const toCall = you?.toCall ?? 0;
  const max = (you?.stack ?? 0) + (you?.streetBet ?? 0);
  const min = Math.min(max, raise?.toAmount ?? view.minRaiseTo);
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.floor(n)));
  const [draft, setDraft] = useState(String(min));
  const amount = clamp(Number(draft));
  const valid = draft !== "" && Number(draft) === amount;
  const adjust = (n: number) => setDraft(String(clamp(n)));

  // A pot-sized raise first covers the call, then adds the pot after calling.
  // The engine accepts total street commitments, including any posted blind.
  const labels = zh ? ["⅓ 池", "½ 池", "¾ 池", "满池", "全下"] : ["⅓ Pot", "½ Pot", "¾ Pot", "Pot", "All-in"];
  const presets = fractions.map((f) => clamp(currentBet + Math.round((potTotal + toCall) * f)));
  presets.push(max);
  const call = toCall ? "call" : "check";
  const lastAction = useRef(-Infinity);
  const actions = useRef<HTMLDivElement>(null);

  function submit(now: number, type: "fold" | "check" | "call" | "raise") {
    if (!you || !active || !legal.some((move) => move.type === type)) return;
    if (type === "raise" && !valid) return;
    if (now - lastAction.current < 400) return;
    lastAction.current = now;
    onAction({ type, playerId: you.id, payload: type === "raise" ? { toAmount: amount } : {} });
  }

  useEffect(() => {
    if (!active) return;
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.isComposing ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const key = event.key.toUpperCase();
      if (key !== "F" && key !== "C" && key !== "R") return;
      if (event.target instanceof HTMLElement &&
          (event.target.isContentEditable ||
           event.target.closest('input,textarea,select,[role="textbox"],[role="dialog"]'))) return;
      if (document.querySelector('dialog[open],[aria-modal="true"]:not([hidden])')) return;
      const button = actions.current?.querySelector<HTMLButtonElement>('[aria-keyshortcuts="' + key + '"]');
      if (button && !button.disabled) {
        event.preventDefault();
        button.click();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [active]);

  return (
    <>
      <div className={styles.sizing}>
        <div className={styles.presets}>
          {labels.map((label, i) => (
            <button
              key={label} type="button" disabled={!canRaise}
              aria-pressed={canRaise && valid && amount === presets[i] &&
                (amount === max ? i === 4 : i === presets.indexOf(amount))}
              onClick={() => adjust(presets[i])}
            ><span>{label}</span></button>
          ))}
        </div>
        <div className={styles.adjust}>
          <select
            className={styles.compact} aria-label={zh ? "快捷加注" : "Bet size"}
            disabled={!canRaise} value="" onChange={(event) => adjust(Number(event.target.value))}
          >
            <option value="" disabled>{zh ? "快捷" : "Size"}</option>
            {labels.map((label, i) => <option key={label} value={presets[i]}>{label}</option>)}
          </select>
          <button
            type="button" aria-label={zh ? "减少一颗松果" : "Decrease by one pine cone"}
            disabled={!canRaise || amount <= min} onClick={() => adjust(amount - 1)}
          >
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
              <path d="M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
          <input
            className={styles.slider} type="range" aria-label={wager}
            min={min} max={max} step={1} value={amount}
            disabled={!canRaise || min === max}
            onChange={(event) => adjust(event.target.valueAsNumber)}
          />
          <button
            type="button" aria-label={zh ? "增加一颗松果" : "Increase by one pine cone"}
            disabled={!canRaise || amount >= max} onClick={() => adjust(amount + 1)}
          >
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
              <path d="M3 8h10M8 3v10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
          <input
            className={styles.amount} type="number" aria-label={zh ? "加至" : "To"}
            inputMode="numeric" min={min} max={max} step={1} value={draft} disabled={!canRaise}
            aria-invalid={!valid} onFocus={(e) => e.target.select()}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => adjust(amount)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) e.currentTarget.blur();
            }}
          />
        </div>
      </div>
      <div className={styles.actions} ref={actions}>
        <button
          type="button" aria-keyshortcuts="F"
          disabled={!active || !legal.some((move) => move.type === "fold")}
          onClick={(event) => submit(event.timeStamp, "fold")}
        >{zh ? "弃牌" : "Fold"}<kbd aria-hidden="true">F</kbd></button>
        <button
          type="button" aria-keyshortcuts="C" className={styles.call}
          disabled={!active || !legal.some((move) => move.type === call)}
          onClick={(event) => submit(event.timeStamp, call)}
        >
          <span>{toCall ? (zh ? "跟注 " : "Call ") + chips.format(toCall) : zh ? "过牌" : "Check"}</span>
          <kbd aria-hidden="true">C</kbd>
        </button>
        <button
          type="button" aria-keyshortcuts="R" className={styles.gold}
          disabled={!canRaise || !valid}
          onClick={(event) => submit(event.timeStamp, "raise")}
        >
          <span>{canRaise && valid
            ? (amount === max ? (zh ? "全下" : "All-in") : wager) + " " + chips.format(amount)
            : currentBet ? (zh ? "加注" : "Raise") : wager}</span>
          <kbd aria-hidden="true">R</kbd>
        </button>
      </div>
    </>
  );
}
