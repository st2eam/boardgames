"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ComputerMode, LobbyState } from "@/game-engine/runtime";
import { enabledExpansions, type ExpansionOptions } from "./lobby-options";
import { usePlayPresentation } from "./PlayPresentation";

export type LobbyEditionOption = {
  id: string;
  label: string;
  hint?: string;
};

interface Props {
  locale: string;
  lobby: LobbyState | null;
  shareUrl: string;
  roomStatus?: "connecting" | "open" | "disconnected" | "failed" | "offline";
  roomStatusDetail?: string;
  lan?: boolean;
  displayName: string;
  onDisplayName: (v: string) => void;
  onDisplayNameCommit?: () => void;
  onAddAi: () => string | undefined;
  onAddHotseat?: () => string | undefined;
  onComputerModeChange?: (id: string, mode: ComputerMode) => void;
  onModelSettings?: () => void;
  expansions?: ExpansionOptions;
  onExpansionsChange?: (selected: string[]) => void;
  onStart: () => void;
  startBlockedReason?: string;
  startError?: string | null;
  starting?: boolean;
  onReady: () => void;
  /** Host: reorder turn order (seat index = action order) */
  onMoveSeat?: (id: string, delta: -1 | 1) => void;
  onShuffleSeats?: () => void;
  /** Host-only edition picker (e.g. Love Letter) */
  editions?: LobbyEditionOption[];
  edition?: string;
  onEditionChange?: (id: string) => void;
  /** Texas Hold'em stakes (lobby customizable) */
  stakes?: { smallBlind: number; bigBlind: number; startingStack: number };
  onStakesChange?: (patch: {
    smallBlind?: number;
    bigBlind?: number;
    startingStack?: number;
  }) => void;
  maxSeats?: number;
  onRemoveSeat?: (id: string) => void;
  banner?: { title: string; image: string };
  lobbyNotice?: string;
}

export function ExpansionPicker({
  options, selected, zh, onChange,
}: {
  options: ExpansionOptions;
  selected: unknown;
  zh: boolean;
  onChange?: (selected: string[]) => void;
}) {
  const enabled = enabledExpansions(options, selected);
  const language = zh ? "zh" : "en";
  return (
    <fieldset className="min-w-0" disabled={!onChange}>
      <legend className="font-heading text-sm font-bold text-primary-dark">
        {zh ? "扩展内容" : "Expansions"}
      </legend>
      <div className="mt-1 grid gap-x-4 sm:grid-cols-2">
        {options.map(({ id, label, requires, description }) => {
          const blocked = requires && !enabled.includes(requires);
          const prerequisite = options.find((item) => item.id === requires);
          return (
            <label key={id} className={`flex min-h-11 items-center gap-2 text-sm ${onChange && !blocked ? "cursor-pointer text-primary-dark" : "text-stone-600"}`}>
              <input
                name="expansions"
                type="checkbox"
                value={id}
                checked={enabled.includes(id)}
                disabled={Boolean(blocked)}
                className="size-4 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                onChange={(event) => {
                  const next = event.target.checked ? [...enabled, id] : enabled.filter((value) => value !== id);
                  onChange?.(enabledExpansions(options, next));
                }}
              />
              <span>
                {label[language]}
                {enabled.includes(id) && description && <span className="block text-xs font-normal">{description[language]}</span>}
                {blocked && prerequisite && (
                  <span className="block text-xs">
                    {zh ? "需先启用" : "Requires "}{prerequisite.label[language]}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function SeatCard({
  id,
  added,
  index,
  name,
  kind,
  computerMode,
  onComputerModeChange,
  ready,
  host,
  zh,
  canReorder,
  onMoveUp,
  onMoveDown,
  onRemove,
}: {
  id: string;
  added: boolean;
  index: number;
  name: string;
  kind: "human" | "ai";
  computerMode?: ComputerMode;
  onComputerModeChange?: (id: string, mode: ComputerMode) => void;
  ready: boolean;
  host?: boolean;
  zh: boolean;
  canReorder?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onRemove?: () => void;
}) {
  const { LobbySeatBadge } = usePlayPresentation();
  return (
    <div
      data-testid="lobby-seat"
      data-lobby-seat-id={id}
      className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${onComputerModeChange ? "flex-wrap" : ""} ${added ? "border-accent bg-accent-light" : "border-border bg-white"}`}
    >
      {LobbySeatBadge ? <LobbySeatBadge index={index} /> : <span
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface font-heading text-xs font-bold tabular-nums text-stone-600"
        title={zh ? "行动顺序" : "Turn order"}
      >
        {index + 1}
      </span>}
      {!LobbySeatBadge && !onComputerModeChange && <div
        className={[
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-heading text-sm font-bold text-white",
          kind === "ai"
            ? "bg-emerald-800"
            : "bg-primary",
        ].join(" ")}
      >
        {kind === "ai" ? "AI" : name.slice(0, 1).toUpperCase()}
      </div>}
      <div className="min-w-0 flex-1">
        <p className="truncate font-heading text-sm font-bold text-primary-dark">
          {name}
        </p>
        <p className="text-[11px] text-stone-500">
          {host ? (zh ? "房主 · " : "Host · ") : ""}
          {kind === "ai" ? "AI" : zh ? "玩家" : "Human"}
          {ready ? (zh ? " · 就绪" : " · Ready") : ""}
        </p>
      </div>
      {canReorder && (
        <div className="flex shrink-0">
          <button
            type="button"
            disabled={!onMoveUp}
            onClick={onMoveUp}
            aria-label={zh ? "上移" : "Move up"}
            className="grid size-11 cursor-pointer place-items-center rounded-lg text-primary-dark hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-35"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m6 15 6-6 6 6" />
            </svg>
          </button>
          <button
            type="button"
            disabled={!onMoveDown}
            onClick={onMoveDown}
            aria-label={zh ? "下移" : "Move down"}
            className="grid size-11 cursor-pointer place-items-center rounded-lg text-primary-dark hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-35"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>
      )}
      {!host && onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={zh ? "移除" : "Remove"}
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-primary-dark hover:bg-red-50 hover:text-red-700"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      )}
      {kind === "ai" && onComputerModeChange && (
        <fieldset className="min-w-0 basis-full border-t border-border">
          <legend className="sr-only">
            {zh ? `${name} 的决策方式` : `Decision mode for ${name}`}
          </legend>
          <div className="flex flex-wrap justify-around gap-x-2">
            {(["local", "external"] as const).map((mode) => (
              <label key={mode} className="flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-medium text-primary-dark">
                <input
                  type="radio"
                  name={`computer-mode-${id}`}
                  value={mode}
                  checked={(computerMode ?? "local") === mode}
                  onChange={() => onComputerModeChange(id, mode)}
                  className="size-4 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                />
                {mode === "local" ? (zh ? "本地算法" : "Local") : "DeepSeek"}
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}

export function LobbyView({
  locale,
  lobby,
  shareUrl,
  roomStatus = "open",
  roomStatusDetail,
  lan = false,
  displayName,
  onDisplayName,
  onDisplayNameCommit,
  onAddAi,
  onAddHotseat,
  onComputerModeChange,
  onModelSettings,
  expansions,
  onExpansionsChange,
  onStart,
  startBlockedReason,
  startError,
  starting,
  onReady,
  onMoveSeat,
  onShuffleSeats,
  editions,
  edition,
  onEditionChange,
  stakes,
  onStakesChange,
  maxSeats,
  onRemoveSeat,
  banner,
  lobbyNotice,
}: Props) {
  const zh = locale === "zh";
  const presentation = usePlayPresentation();
  const inviteRef = useRef<HTMLInputElement>(null);
  const seatListRef = useRef<HTMLElement>(null);
  const startMessageId = useId();
  const capacityId = useId();
  const [addedSeatId, setAddedSeatId] = useState<string>();

  useEffect(() => {
    if (!addedSeatId) return;
    const added = seatListRef.current?.querySelector(
      `[data-lobby-seat-id="${CSS.escape(addedSeatId)}"]`,
    );
    added?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [addedSeatId]);
  const [copyResult, setCopyResult] = useState<{ url: string; copied: boolean }>();
  const roomReady = roomStatus === "open" && Boolean(shareUrl);
  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyResult({ url: shareUrl, copied: true });
    } catch {
      inviteRef.current?.focus();
      inviteRef.current?.select();
      setCopyResult({ url: shareUrl, copied: false });
    }
  };
  const inviteStatus = roomStatus === "connecting"
    ? (zh ? "正在创建联机房间…" : "Creating the room…")
    : roomStatus === "disconnected"
      ? (zh ? "房间连接已断开。" : "Room connection lost.")
      : roomStatus === "failed"
        ? (zh ? "联机房间不可用。" : "The room is unavailable.")
        : lan && !shareUrl
          ? (zh ? "先用启动终端上显示的局域网地址打开游戏，再把链接发给其他玩家。" : "Open the game using the LAN address printed in your terminal to share it.")
          : lan
            ? (zh ? "在同一局域网的玩家打开邀请链接即可加入。" : "Players on your local network can join through the invite link.")
            : (zh ? "其他玩家可通过邀请链接加入。" : "Players can join through the invite link.");
  const hostId = lobby?.hostPlayerId;
  const seatCount = lobby?.seats.length ?? 0;
  const atCap = maxSeats != null && seatCount >= maxSeats;
  const addedSeat = lobby?.seats.find((seat) => seat.id === addedSeatId);
  const canReorder = Boolean(onMoveSeat) && seatCount > 1;
  const canRemove = Boolean(onRemoveSeat);

  return (
    <div data-testid="play-lobby" className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-primary-dark/20 bg-table-cream">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-primary-dark/15 bg-primary px-4 py-2.5 text-amber-50 short-table:py-1.5">
        <h2 className="font-heading text-lg font-bold">
          {zh ? "准备开局" : "Ready the table"}
        </h2>
        {presentation.settings}
      </header>

      <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto overscroll-contain p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,34%)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden short-table:grid-cols-[minmax(0,1fr)_minmax(16rem,40%)] short-table:grid-rows-[minmax(0,1fr)] short-table:gap-3 short-table:overflow-hidden short-table:p-2">
        <section aria-label={zh ? "对局设置" : "Match settings"} className="min-w-0 space-y-4 rounded-xl border border-border bg-surface p-3 lg:overflow-y-auto lg:overscroll-contain short-table:overflow-y-auto short-table:overscroll-contain">
          {presentation.banner !== undefined ? presentation.banner : banner && (
            <div className="lobby-banner" style={{ backgroundImage: 'url("' + banner.image + '")' }}>
              <strong>{banner.title}</strong>
            </div>
          )}
          {lobbyNotice && (
            <p className="rounded-lg bg-accent-light px-3 py-2 text-xs font-medium text-primary-dark">
              {lobbyNotice}
            </p>
          )}
          {stakes && (
            <div className="shrink-0 rounded-xl border border-border bg-surface/80 p-3">
              <p className="mb-2 font-heading text-xs font-bold text-stone-500">
                {zh ? "盲注与起始分数" : "Blinds and starting stack"}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["smallBlind", zh ? "小盲" : "SB", stakes.smallBlind],
                    ["bigBlind", zh ? "大盲" : "BB", stakes.bigBlind],
                    [
                      "startingStack",
                      zh ? "起始分数" : "Starting stack",
                      stakes.startingStack,
                    ],
                  ] as const
                ).map(([key, label, value]) => (
                  <label key={key} className="block">
                    <span className="mb-1 block text-[11px] font-semibold text-stone-500">
                      {label}
                    </span>
                    <input
                      type="number"
                      min={1}
                      disabled={!onStakesChange}
                      className="min-h-11 w-full rounded-lg border border-border bg-white px-2.5 py-2 text-sm disabled:opacity-60"
                      value={value}
                      onChange={(e) =>
                        onStakesChange?.({
                          [key]: Math.max(1, Math.floor(Number(e.target.value) || 1)),
                        })
                      }
                    />
                  </label>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-stone-600">
                {zh
                  ? "大盲至少为小盲的 2 倍，起始分数至少为大盲的 20 倍。"
                  : "The big blind must be at least twice the small blind. Start with at least 20 big blinds."}
              </p>
            </div>
          )}

          {editions && editions.length > 1 && (
            <div className="shrink-0">
              <p className="mb-1.5 font-heading text-xs font-bold text-stone-500">
                {onEditionChange
                  ? zh
                    ? "选择版本"
                    : "Edition"
                  : zh
                    ? "版本"
                    : "Edition"}
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                {editions.map((e) => {
                  const active = e.id === edition;
                  if (!onEditionChange) {
                    return (
                      <div
                        key={e.id}
                        className={[
                          "rounded-xl border px-3 py-2.5 text-left",
                          active
                            ? "border-accent bg-amber-50 shadow-sm ring-2 ring-accent/30"
                            : "border-border bg-surface/60 opacity-50",
                        ].join(" ")}
                      >
                        <p className="font-heading text-sm font-bold text-primary-dark">
                          {e.label}
                        </p>
                        {e.hint ? (
                          <p className="mt-0.5 text-[11px] text-stone-500">
                            {e.hint}
                          </p>
                        ) : null}
                      </div>
                    );
                  }
                  return (
                    <button
                      key={e.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onEditionChange(e.id)}
                      className={[
                        "min-h-11 cursor-pointer rounded-lg border px-3 py-2 text-left transition-colors",
                        active
                          ? "border-accent bg-amber-50 shadow-sm ring-2 ring-accent/30"
                          : "border-border bg-surface hover:border-accent/40",
                      ].join(" ")}
                    >
                      <span className="flex items-start justify-between gap-1 font-heading text-sm font-bold text-primary-dark">
                        {e.label}
                        {active && (
                          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0 text-accent-dark" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="m5 12 4 4L19 6" />
                          </svg>
                        )}
                      </span>
                      {e.hint ? (
                        <p className="mt-0.5 text-[11px] text-stone-500">
                          {e.hint}
                        </p>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {expansions && (
            <ExpansionPicker
              options={expansions}
              selected={lobby?.gameConfig?.enabledExpansions}
              zh={zh}
              onChange={onExpansionsChange}
            />
          )}

          <div className={`grid shrink-0 gap-3 ${roomStatus === "offline" ? "" : "sm:grid-cols-2"}`}>
            <label className="block">
              <span className="mb-1 block font-heading text-xs font-bold text-stone-500">
                {zh ? "显示名称" : "Display name"}
              </span>
              <input
                className="min-h-11 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm"
                value={displayName}
                onChange={(e) => onDisplayName(e.target.value)}
                onBlur={onDisplayNameCommit}
              />
            </label>
            {roomStatus !== "offline" && <div>
              <span className="mb-1 block font-heading text-xs font-bold text-stone-500">
                {zh ? "邀请链接" : "Invite link"}
              </span>
              <div className="flex gap-2">
                <input
                  ref={inviteRef}
                  aria-label={zh ? "邀请链接" : "Invite link"}
                  readOnly
                  disabled={!roomReady}
                  className="min-h-11 min-w-0 flex-1 truncate rounded-lg border border-border bg-white px-3 py-2 text-xs text-stone-700"
                  value={roomReady ? shareUrl : ""}
                />
                <button
                  type="button"
                  disabled={!roomReady}
                  className="min-h-11 min-w-11 shrink-0 cursor-pointer rounded-lg border border-border bg-white px-3 text-xs font-bold text-primary-dark hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-45"
                  onClick={() => void copyInvite()}
                >
                  {zh ? "复制" : "Copy"}
                </button>
              </div>
              <p role="status" className="mt-1 text-xs text-stone-700">
                {!roomReady
                  ? [inviteStatus, roomStatusDetail].filter(Boolean).join(" ")
                  : copyResult?.url === shareUrl
                    ? copyResult.copied
                      ? (zh ? "已复制邀请链接" : "Invite copied")
                      : (zh ? "已选中链接，请手动复制。" : "Link selected. Copy it manually.")
                    : inviteStatus}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-stone-600">
                {zh ? "房主关闭页面后，房间会结束。" : "Closing the host page ends the room."}
              </p>
            </div>}
          </div>
        </section>

        <aside ref={seatListRef} className="min-w-0 rounded-xl border border-border bg-surface p-3 lg:overflow-y-auto lg:overscroll-contain short-table:overflow-y-auto short-table:overscroll-contain">
          <div className="flex min-h-11 items-center justify-between gap-2">
            <h3 className="font-heading text-sm font-bold text-primary-dark">
              {zh ? "行动顺序" : "Turn order"}
              <span className="ml-2 font-body text-xs tabular-nums text-stone-600">
                {maxSeats == null ? seatCount : `${seatCount}/${maxSeats}`}
              </span>
            </h3>
            {onShuffleSeats && seatCount > 1 && (
              <button
                type="button"
                onClick={onShuffleSeats}
                className="min-h-11 min-w-11 cursor-pointer rounded-lg px-2 text-xs font-bold text-primary-dark hover:bg-primary-light"
              >
                {zh ? "打乱" : "Shuffle"}
              </button>
            )}
          </div>
          <div className="space-y-2">
            {(lobby?.seats ?? []).map((s, i) => (
              <SeatCard
                key={s.id}
                id={s.id}
                added={s.id === addedSeat?.id}
                index={i}
                name={s.name}
                kind={s.kind}
                computerMode={s.computerMode}
                onComputerModeChange={onComputerModeChange}
                ready={s.ready}
                host={s.id === hostId}
                zh={zh}
                canReorder={canReorder}
                onMoveUp={
                  canReorder && i > 0
                    ? () => onMoveSeat?.(s.id, -1)
                    : undefined
                }
                onMoveDown={
                  canReorder && i < seatCount - 1
                    ? () => onMoveSeat?.(s.id, 1)
                    : undefined
                }
                onRemove={
                  canRemove && s.id !== hostId
                    ? () => onRemoveSeat?.(s.id)
                    : undefined
                }
              />
            ))}
          </div>
          {onModelSettings && lobby?.seats.some((seat) => seat.computerMode === "external") && (
            <div className="mt-3 text-xs leading-relaxed text-stone-700">
              <p>
                {zh
                  ? "DeepSeek 会收到该席位可见的牌和公开战报。请求失败时，本次行动改由本地算法决定。"
                  : "DeepSeek receives this seat’s visible cards and public log. If a request fails, the local opponent takes that action."}
              </p>
              <button
                type="button"
                className="min-h-11 cursor-pointer font-bold text-primary underline underline-offset-2"
                onClick={onModelSettings}
              >
                {zh ? "设置 API 密钥" : "Set API key"}
              </button>
            </div>
          )}
        </aside>
      </div>

      <div data-testid="lobby-actions" className="shrink-0 border-t border-border bg-surface px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4">
        <div className={`grid gap-1.5 sm:flex sm:gap-2 ${onAddHotseat ? "grid-cols-[1fr_1fr_1fr_1.25fr]" : "grid-cols-[1fr_1fr_1.25fr]"}`}>
          {onAddHotseat && <button
            type="button"
            onClick={() => {
              if (!atCap) setAddedSeatId(onAddHotseat());
            }}
            aria-disabled={atCap}
            aria-describedby={atCap ? capacityId : undefined}
            className="min-h-11 cursor-pointer rounded-lg border border-border bg-white px-1.5 text-xs font-bold text-primary-dark hover:bg-primary-light aria-disabled:cursor-not-allowed aria-disabled:opacity-55 sm:px-4 sm:text-sm"
          >
            {zh ? "加热座" : "Hotseat"}
          </button>}
          <button
            type="button"
            onClick={() => {
              if (!atCap) setAddedSeatId(onAddAi());
            }}
            aria-disabled={atCap}
            aria-describedby={atCap ? capacityId : undefined}
            className="min-h-11 cursor-pointer rounded-lg border border-border bg-white px-1.5 text-xs font-bold text-primary-dark hover:bg-primary-light aria-disabled:cursor-not-allowed aria-disabled:opacity-55 sm:px-4 sm:text-sm"
          >
            {zh ? "加 AI" : "Add AI"}
          </button>
          <button
            type="button"
            onClick={onReady}
            className="min-h-11 cursor-pointer rounded-lg border border-border bg-white px-1.5 text-xs font-bold text-primary-dark hover:bg-primary-light sm:px-4 sm:text-sm"
          >
            {zh ? "就绪" : "Ready"}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!startBlockedReason && !starting) onStart();
            }}
            aria-busy={starting}
            aria-disabled={Boolean(startBlockedReason) || starting}
            aria-describedby={startMessageId}
            className="min-h-11 cursor-pointer rounded-lg bg-accent px-1.5 text-xs font-bold text-primary-dark hover:bg-accent/85 aria-disabled:cursor-not-allowed aria-disabled:bg-primary-light sm:ml-auto sm:px-5 sm:text-sm"
          >
            {starting ? (zh ? "正在开局…" : "Starting…") : (zh ? "开始游戏" : "Start match")}
          </button>
        </div>
        <div className="mt-1 flex min-h-4 flex-wrap justify-between gap-x-3 text-xs leading-4 text-stone-700">
          <p id={capacityId} role="status">
            {atCap
              ? (zh ? "座位已满" : "Table is full")
              : addedSeat
                ? (zh ? `已添加 ${addedSeat.name}` : `Added ${addedSeat.name}`)
                : ""}
          </p>
          <p id={startMessageId} role="status" className={startError ? "text-red-700" : undefined}>
            {startError ?? startBlockedReason}
          </p>
        </div>
      </div>
    </div>
  );
}
