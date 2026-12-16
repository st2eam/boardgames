"use client";

import { useRef } from "react";
import { PlayHorizontalRail, useScrollActiveSeatIntoView } from "@/game-engine/ui";
import { gameImageUrl } from "@/game-engine/ui/gameImageUrl";
import { board, locations } from "../board";
import { accessNames, factions, type Access, type Text } from "../catalog";
import { cardById, describeEffect } from "../library";
import type { PublicPlayer } from "../state";
import { CardArt, CardRow, ChoiceList, type TableControls } from "./DuneCards";

const districts: Access[] = [...factions, "landsraad", "city", "spiceTrade"];
const resourceLabels = {
  spice: ["香料", "Spice"],
  water: ["水", "Water"],
  solari: ["索拉里", "Solari"],
  agents: ["特工", "Agents"],
  garrison: ["驻军", "Garrison"],
  persuasion: ["说服力", "Persuasion"],
};

export function Supplies({ player, language }: { player: PublicPlayer; language: keyof Text }) {
  const keys = Object.keys(resourceLabels) as (keyof typeof resourceLabels)[];
  return (
    <dl className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold tabular-nums">
      {keys.map(key => (
        <div key={key} className="flex items-baseline gap-1">
          <dt className="text-primary">{resourceLabels[key][language === "zh" ? 0 : 1]}</dt>
          <dd className="font-heading text-base font-bold">{player[key]}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Seats({ controls }: { controls: TableControls }) {
  const { language, view, inspect, name, myId } = controls;
  const chinese = language === "zh";
  const rail = useRef<HTMLDivElement>(null);
  useScrollActiveSeatIntoView({ activeSeatId: view.currentPlayerId, roots: [rail], smooth: false });
  return (
    <PlayHorizontalRail ref={rail} className="shrink-0 lg:flex-nowrap!">
      {view.players.map(player => {
        const active = view.currentPlayerId === player.id;
        return (
          <button
            key={player.id}
            data-seat-id={player.id}
            aria-current={active ? "step" : undefined}
            type="button"
            aria-haspopup="dialog"
            onClick={() => inspect({ kind: "player", id: player.id })}
            className={`flex min-h-11 min-w-36 shrink-0 grow cursor-pointer items-center gap-2 rounded-lg border px-2 py-1 text-left tabular-nums hover:border-primary lg:min-w-0 lg:flex-1 ${active ? "border-primary bg-primary text-white" : "border-border bg-surface text-primary-dark"}`}
          >
            {player.leader && <CardArt card={cardById(player.leader)} language={language} className="aspect-[3/2] h-8 short-table:hidden" />}
            <span className="min-w-0 flex-1">
              <span className="block max-w-32 truncate text-sm font-bold lg:max-w-full">
                {player.id === myId && (chinese ? "你 · " : "You · ")}{name(player.id)}
              </span>
              <span className="block text-xs">
                {chinese ? "战力 " : "Power "}{player.strength}
                {view.firstPlayerId === player.id && (chinese ? " · 首家" : " · First")}
                {player.revealed && (chinese ? " · 已揭示" : " · Revealed")}
              </span>
            </span>
            <span className="font-heading font-bold">{player.points} <span className="text-xs">{chinese ? "分" : "VP"}</span></span>
          </button>
        );
      })}
    </PlayHorizontalRail>
  );
}

export function PlayerDetails({ id, controls }: { id: string; controls: TableControls }) {
  const { language, view, myId } = controls;
  const chinese = language === "zh";
  const player = view.players.find(entry => entry.id === id);
  if (!player) return null;
  const abilities = [
    player.council && (chinese ? "最高委员会" : "High Council"),
    player.swordmaster && (chinese ? "剑术大师" : "Swordmaster"),
    player.hooks && (chinese ? "制造者钩" : "Maker hooks"),
  ].filter(Boolean);
  return (
    <div className="space-y-4 text-sm">
      {player.leader && (
        <button type="button" className="shelf-button" onClick={() => controls.inspect({ kind: "card", id: player.leader! })}>
          {cardById(player.leader).name[language]}
        </button>
      )}
      <Supplies player={player} language={language} />
      <p>{chinese
        ? `胜利点 ${player.points} · 战力 ${player.strength} · 战场部队 ${player.deployed} · 沙虫 ${player.sandworms} · 剑 ${player.swords}`
        : `${player.points} VP · ${player.strength} strength · ${player.deployed} troops in combat · ${player.sandworms} sandworms · ${player.swords} swords`}</p>
      {abilities.length > 0 && <p>{abilities.join(" · ")}</p>}
      {player.symbols.length > 0 && <p>{chinese ? "战斗图标 " : "Battle icons "}{player.symbols.join(" ")}</p>}
      {player.spies.length > 0 && <p>{chinese ? "间谍哨站 " : "Spy posts "}{player.spies.join(" · ")}</p>}
      {view.enabledExpansions.includes("bloodlines") && (
        <p>{chinese
          ? `指挥官 · 驻军 ${player.commanders} · 战场 ${player.deployedCommanders} · 后备 ${player.reserveCommanders}`
          : `Commanders · ${player.commanders} in garrison · ${player.deployedCommanders} in combat · ${player.reserveCommanders} in reserve`}</p>
      )}
      <dl className="grid grid-cols-2 gap-2 border-y border-border py-3">
        {factions.map(faction => (
          <div key={faction} className="flex items-baseline justify-between gap-1">
            <dt>{accessNames[faction][language]}</dt>
            <dd className="font-bold">{view.alliances[faction] === id && (chinese ? "同盟 " : "Ally ")}{player.influence[faction]}</dd>
          </div>
        ))}
      </dl>
      <p>{chinese
        ? `牌库 ${player.deckCount} · 手牌 ${player.handCount} · 阴谋 ${player.intrigueCount} · 弃牌 ${player.discard.length}`
        : `Deck ${player.deckCount} · Hand ${player.handCount} · Intrigues ${player.intrigueCount} · Discard ${player.discard.length}`}</p>
      {id === myId && <CardRow controls={controls} title={chinese ? "手牌" : "Hand"} cards={view.hand} />}
      {id === myId && <CardRow controls={controls} title={chinese ? "阴谋" : "Intrigues"} cards={view.intrigues} />}
      <CardRow controls={controls} title={chinese ? "本轮出牌" : "Played this round"} cards={player.played} />
      <CardRow controls={controls} title={chinese ? "弃牌堆" : "Discard pile"} cards={player.discard} />
      {view.enabledExpansions.includes("choam") && (
        <p>{chinese ? "完成契约 " : "Contracts completed "}{player.completedContracts}</p>
      )}
      <CardRow controls={controls} title={chinese ? "契约" : "Contracts"} cards={player.contracts} wide />
      <CardRow controls={controls} title={chinese ? "技术" : "Technology"} cards={player.technologies} wide />
      <CardRow controls={controls} title={chinese ? "技能" : "Skills"} cards={player.skills} wide />
    </div>
  );
}

export function ConflictDetails({ controls }: { controls: TableControls }) {
  const { language, view, name } = controls;
  const chinese = language === "zh";
  const { conflict } = view;
  const players = [...view.players].sort((left, right) => right.strength - left.strength);
  return (
    <div className="space-y-4 text-sm">
      <h3 className="font-heading text-lg font-bold">
        {conflict.name[language]} {conflict.symbol} · {chinese ? "等级 " : "Level "}{conflict.level}
      </h3>
      <ol className="list-decimal space-y-1 pl-6">
        {conflict.rewards.map((reward, index) => <li key={index}>{describeEffect(reward, language)}</li>)}
      </ol>
      <p className="text-xs leading-relaxed">
        {players.length === 3 && (chinese ? "三人局仅在并列第二时发放第三档奖励。" : "In a three-seat game, only a tie for second pays the third prize. ")}
        {chinese ? "沙虫让本次奖励翻倍，多条沙虫只翻倍一次。" : "One or more sandworms double your prize once."}
      </p>
      {conflict.location && <p>{chinese ? "控制 " : "Control "}{board[conflict.location]?.name[language]}</p>}
      <p>{view.shieldWall ? (chinese ? "屏障墙完好" : "Shield Wall intact") : (chinese ? "屏障墙已破坏" : "Shield Wall breached")}</p>
      <table className="w-full table-fixed text-center text-xs tabular-nums">
        <caption className="py-2 text-left text-sm font-bold">{chinese ? "战场" : "Conflict forces"}</caption>
        <thead>
          <tr>{(chinese ? ["玩家", "部队", "指挥官", "沙虫", "剑", "战力"] : ["Player", "Troops", "Commanders", "Worms", "Swords", "Power"]).map(label =>
            <th scope="col" className="wrap-anywhere p-1" key={label}>{label}</th>
          )}</tr>
        </thead>
        <tbody>
          {players.map(player => (
            <tr key={player.id} className="border-t border-border">
              <th className="wrap-anywhere py-2" scope="row">{name(player.id)}</th>
              <td>{player.deployed}</td><td>{player.deployedCommanders}</td><td>{player.sandworms}</td>
              <td>{player.swords}</td><td className="font-bold">{player.strength}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Market({ controls }: { controls: TableControls }) {
  const { view, language } = controls;
  const chinese = language === "zh";
  return (
    <div className="space-y-3">
      <CardRow controls={controls} title={chinese ? "帝国牌列" : "Imperium row"} cards={view.market} />
      <CardRow controls={controls} title={chinese ? "常备牌" : "Reserve"} cards={view.reserve} />
      <CardRow controls={controls} title={chinese ? "契约" : "Contracts"} cards={view.contracts} wide />
      <CardRow controls={controls} title={chinese ? "技术" : "Technology"} cards={view.technologies} wide />
      <CardRow controls={controls} title={chinese ? "技能" : "Skills"} cards={view.skills} wide />
    </div>
  );
}

export function LocationDetails({ id, controls }: { id: string; controls: TableControls }) {
  const { language, view, name } = controls;
  const chinese = language === "zh";
  const place = board[id];
  const occupants = view.occupants[id] ?? [];
  const choices = view.legal.filter(choice => choice.location === id);
  return (
    <div className="space-y-3 text-sm">
      <p className="font-semibold">
        {accessNames[place.access][language]}
        {place.combat && (chinese ? " · 可参战" : " · Combat space")}
        {view.commanders.includes(id) && (chinese ? " · 指挥官" : " · Commander")}
      </p>
      <p>{place.description[language]}</p>
      {view.spiceBonus[id] > 0 && <p>{chinese ? "额外香料 " : "Bonus spice "}{view.spiceBonus[id]}</p>}
      {occupants.length > 0 && <p>{chinese ? "特工 " : "Agents "}{occupants.map(name).join(" · ")}</p>}
      {view.control[id] && <p>{chinese ? "控制者 " : "Controlled by "}{name(view.control[id])}</p>}
      {place.posts.map(post => (
        <p key={post}>
          {chinese ? "哨站 " : "Post "}{post} · {view.players.filter(player => player.spies.includes(post)).map(player => name(player.id)).join(" / ") || (chinese ? "空闲" : "Empty")}
        </p>
      ))}
      {choices.length ? <ChoiceList controls={controls} choices={choices} /> : (
        <p className="text-muted-foreground">{chinese ? "当前没有可用行动" : "No actions here right now."}</p>
      )}
    </div>
  );
}

export function LocationMap({ controls }: { controls: TableControls }) {
  const { language, view, inspect, name } = controls;
  const chinese = language === "zh";
  const available = new Set(view.legal.map(choice => choice.location));
  return (
    <div data-testid="dune-map" className="grid grid-cols-2 items-start gap-2 p-2 sm:grid-cols-4 sm:gap-3 sm:p-3">
      {districts.map((district, index) => (
        <section key={district} className="rounded-xl bg-table-cream/95 text-primary-dark">
          <h3 className="relative isolate flex min-h-12 items-end gap-1 overflow-hidden rounded-t-xl bg-table-rail px-2 py-1.5 font-heading text-sm font-bold text-white">
            <span aria-hidden="true" className="absolute inset-x-0 top-1/2 -z-10 aspect-square -translate-y-1/2"
              style={{
                backgroundImage: `linear-gradient(90deg, rgb(0 0 0 / 80%), rgb(0 0 0 / 20%)), url("${gameImageUrl("dune-imperium", "districts.webp")}")`,
                backgroundSize: "100% 100%, 300% 300%",
                backgroundPosition: `center, ${index % 3 * 50}% ${Math.floor(index / 3) * 50}%`,
              }} />
            {accessNames[district][language]}
            {index < factions.length && <span className="shrink-0 text-xs">+1</span>}
          </h3>
          <div className="divide-y divide-primary/20">
            {locations.filter(place => place.access === district).map(place => {
              const id = place.id;
              const occupants = view.occupants[id] ?? [];
              return (
                <button key={id} type="button"
                  data-testid={`dune-location-${id}`}
                  onClick={() => inspect({ kind: "location", id })} aria-haspopup="dialog"
                  className={`block min-h-11 w-full cursor-pointer px-2 py-2 text-left text-xs leading-snug last:rounded-b-xl hover:bg-white ${available.has(id) ? "bg-accent-light" : ""}`}
                >
                  <span className="flex items-center justify-between gap-1 font-bold">
                    {place.name[language]}
                    {available.has(id) && <span className="shrink-0 rounded bg-primary px-1 py-0.5 text-white">{chinese ? "可选" : "Open"}</span>}
                  </span>
                  <span className="mt-1 block text-primary">{place.description[language]}</span>
                  {place.combat && <span className="mr-1 font-bold">{chinese ? "参战" : "Combat"}</span>}
                  {view.spiceBonus[id] > 0 && <span className="mr-1">{chinese ? "香料" : "Spice"} +{view.spiceBonus[id]}</span>}
                  {view.commanders.includes(id) && <span className="mr-1">{chinese ? "指挥官" : "Commander"}</span>}
                  {occupants.length > 0 && <span className="mt-1 block truncate font-bold">{chinese ? "驻留 " : "Agents "}{occupants.map(name).join(" · ")}</span>}
                  {view.control[id] && <span className="block truncate">{chinese ? "控制 " : "Control "}{name(view.control[id])}</span>}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
