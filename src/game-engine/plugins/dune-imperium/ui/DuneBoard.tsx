"use client";

import { useRef } from "react";
import Image from "next/image";
import { locationArtwork } from "./locationArtwork";
import { useScrollActiveSeatIntoView } from "@/game-engine/ui";
import { board, spaceBenefits, optionsAt, swordmasterPrice } from "../board";
import { accessNames, factions, text, type Text } from "../catalog";
import { cardById } from "../library";
import type { PublicPlayer } from "../state";
import { Portrait } from "./Portrait";
import { AgentToken, EffectIcons, ResourceIcon } from "./Resources";
import { NavigationHistory } from "./Navigation";
import { CardRow, ChoiceList, type TableControls } from "./DuneCards";

const resourceLabels = ["spice","solari","water","agents","garrison","persuasion","points","strength","swords","commanders"] as const;
export function Supplies({player,language}:{player:PublicPlayer;language:keyof Text}) {
  return <div className="flex flex-wrap items-center gap-3 font-bold">
    {resourceLabels.map(kind => <ResourceIcon key={kind} kind={kind} language={language} value={player[kind]}/>)}
    <ResourceIcon kind="sandworm" language={language} value={player.sandworms}/>
    <ResourceIcon kind="spy" language={language} value={player.spies.length}/>
  </div>;
}

export function Seats({ controls }: { controls: TableControls }) {
  const { language, view, inspect, name, myId } = controls;
  const chinese = language === "zh";
  const rail = useRef<HTMLDivElement>(null);
  useScrollActiveSeatIntoView({ activeSeatId: view.currentPlayerId, roots: [rail], smooth: false });
  return (
    <div ref={rail} className="dune-seats">
      {view.players.map((player,index) => (
        <button type="button" key={player.id} data-seat-id={player.id} data-self={myId === player.id} data-house={index}
          aria-current={view.currentPlayerId === player.id ? "step" : undefined}
          onClick={() => inspect({ kind: "player", id: player.id })}>
          {player.leader && <Portrait id={player.leader} className="seat-portrait"/>}
          <span className="seat-id truncate">
            <span className="truncate">{myId === player.id && (chinese ? "你 · " : "You · ")}{name(player.id)}</span>
            {player.leader && <span className="seat-leader truncate">{cardById(player.leader).name[language]}</span>}
            <span className="seat-score">
              <ResourceIcon kind="points" value={player.points} language={language}/>
              <ResourceIcon kind="strength" value={player.strength} language={language}/>
              {player.id === view.firstPlayerId && <span className="first-player" title={chinese ? "首玩家":"First player"}>
                <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                  <path d="M3 2H5V4L12 2 21 4V15L12 13 5 15V22H3Z"/>
                </svg>
                <span className="sr-only">{chinese?"首玩家":"First player"}</span>
              </span>}
            </span>
          </span>
          <span className="seat-agents" title={(chinese?"剩余特工 ":"Available agents ") + player.agents}>
            <span className="sr-only">{chinese?"剩余特工 ":"Available agents "}{player.agents}</span>
            {Array.from({length:player.swordmaster ? 3 : 2}, (_,i) =>
              <AgentToken key={i} seat={index} state={i < player.agents ? "available" : "spent"}/>)}
          </span>
          <span className="inventory">
            {(["spice","solari","water","agents","garrison","handCount"] as const).map(kind =>
              <ResourceIcon key={kind} kind={kind} language={language} value={player[kind]}/>)}
            <ResourceIcon kind="intrigue" value={player.intrigueCount} language={language}/>
          </span>
          <span className="seat-turn">{view.currentPlayerId===player.id ? (chinese?"行动中":"Active") :
            player.revealed ? (chinese?"已揭示":"Revealed") : (chinese?"待行动":"Waiting")}</span>
          {player.id === myId && <span className="seat-deck">
            <ResourceIcon kind="deckCount" language={language} value={player.deckCount}/>
            <ResourceIcon kind="discardCount" language={language} value={player.discard.length}/>
            {view.enabledExpansions.includes("choam") && <span title={chinese?"持有契约 / 已完成契约":"Active / fulfilled contracts"}>
              <ResourceIcon kind="contract" language={language} value={player.contracts.length}/> / {player.completedContracts}
            </span>}
            {player.hooks && <ResourceIcon kind="hooks" language={language}/>}
            {player.council && <ResourceIcon kind="council" language={language}/>}
          </span>}
        </button>
      ))}
    </div>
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
      {player.leader === "186" && <NavigationHistory controls={controls} id={id} />}
      {player.memories > 0 && <p>{chinese ? "记忆 " : "Memories "}{player.memories}</p>}
      {player.training > 0 && <p>{chinese ? "个人轨道 " : "Personal track "}{player.training}</p>}
      {id === myId && view.topCard && <CardRow controls={controls} title={chinese ? "牌库顶" : "Deck top"} cards={[view.topCard]} />}
      {id === myId && view.reservedTechnology && <CardRow controls={controls} title={chinese ? "预留技术" : "Reserved technology"} cards={[view.reservedTechnology]} />}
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
        {conflict.rewards.map((reward, index) => <li key={index}><EffectIcons effect={reward} language={language}/></li>)}
      </ol>
      <p className="text-xs leading-relaxed">
        {players.length === 3 && (chinese ? "三人局中，只有并列第二的玩家能获得第三档奖励。" : "In a 3-player game, only players tied for second get the third prize. ")}
        {chinese ? "若你有沙虫参战，本次冲突奖励翻倍。多条沙虫也只翻倍一次。" : "If you have sandworms in combat, double your reward only once."}
      </p>
      {conflict.location && <p>{chinese ? "控制 " : "Control "}{board[conflict.location]?.name[language]}</p>}
      {view.firstPlayerId && <p>{chinese?"首玩家":"First player"} · {name(view.firstPlayerId)}</p>}
      <p>{view.shieldWall
        ? (chinese ? "盾墙完好，保护香料精炼厂、厄拉奇恩和帝国盆地。" : "The intact Shield Wall protects Spice Refinery, Arrakeen and Imperial Basin.")
        : (chinese ? "盾墙已摧毁。本局剩余冲突都不受盾墙保护。" : "The Shield Wall no longer protects any space this game.")}</p>
      {view.shieldWall && conflict.location && <p className="font-semibold">{chinese?"本次冲突受盾墙保护。先摧毁盾墙，才能召唤沙虫。":"To summon sandworms in this conflict, first breach the Shield Wall."}</p>}
      <table className="w-full table-fixed text-center text-xs tabular-nums">
        <caption className="py-2 text-left text-sm font-bold">{chinese ? "战场" : "Conflict forces"}</caption>
        <thead>
          <tr>{(chinese ? ["玩家", "部队", "指挥官", "沙虫", "剑", "战力"] : ["Player", "Troops", "Commanders", "Worms", "Swords", "Strength"]).map(label =>
            <th scope="col" className="wrap-anywhere p-1" key={label}>{label}</th>
          )}</tr>
        </thead>
        <tbody>
          {players.map(player => (
            <tr key={player.id} className="border-t border-border">
              <th className="wrap-anywhere py-2" scope="row">{player.strength>0 && "#"+(1+players.findIndex(seat=>seat.strength===player.strength))+" "}{name(player.id)}</th>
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
      {!!view.heldMarket?.length && <CardRow controls={controls} title={chinese ? "预留牌 · 少付1说服力" : "Reserved · 1 less persuasion"} cards={view.heldMarket} />}
      <CardRow controls={controls} title={chinese ? "常备牌" : "Reserve"} cards={view.reserve} />
      <CardRow controls={controls} title={chinese ? "契约" : "Contracts"} cards={view.contracts} wide />
      <CardRow controls={controls} title={chinese ? "技术" : "Technology"} cards={view.technologies} wide />
      <CardRow controls={controls} title={chinese ? "技能" : "Skills"} cards={view.skills} wide />
    </div>
  );
}

export function WormNotice({controls}:{controls:TableControls}) {
  const {view,myId,language} = controls;
  const player = view.players.find(seat=>seat.id===myId);
  const zh = language === "zh";
  const location = view.conflict.location;
  return <p className="rounded-lg border border-border bg-white p-2 text-sm text-primary-dark">
    <ResourceIcon kind="sandworm" language={language}/> {player?.leader === "193"
      ? (zh ? "凯恩斯每次要召唤1条沙虫时，改为获得1香料和1张阴谋，还可销毁1张牌。":"Kynes gains 1 spice and 1 intrigue instead of each sandworm. He may also trash 1 card per sandworm.")
      : view.shieldWall && location
        ? (zh ? "盾墙保护" + board[location].name.zh + "，本场冲突无法召唤沙虫。" : "The Shield Wall protects " + board[location].name.en + ". You cannot summon sandworms here.")
        : (zh ? "每条参战沙虫提供3战力。冲突奖励只翻倍一次。":"Each sandworm adds 3 strength. Double your reward only once.")}
    {!player?.hooks && (zh ? " 在这里召唤需要制造者钩。":" Maker hooks required here.")}
  </p>;
}

export function unavailableLocation(id: string, controls: TableControls) {
  const { view } = controls;
  const place = board[id];
  const occupants = view.occupants[id] ?? [];
  const self = view.players.find(seat => seat.id === controls.myId);
  const alternative = view.legal.find(move => move.type === "sendAgent" && move.location === id);
  if (alternative?.card) {
    const name = cardById(alternative.card).name;
    return text(`这张牌不能派遣特工到此处。可改用「${name.zh}」。`, `This card does not give access to this space. Try ${name.en}.`);
  }
  if (!self || !view.legal.some(move => move.type === "reveal")) return view.prompt;
  if (!self.agents) return text("本轮已无可用特工。", "No agents remaining this round.");
  if (occupants.includes(self.id)) return text("你的特工已在此处。", "You already have an agent here.");
  if (occupants.length && !place.posts.some(post => self.spies.includes(post)))
    return text("此处已有特工。召回相邻哨站的间谍才能渗透。", "An agent occupies this space. To infiltrate, recall a spy from a linked post.");
  if (id === "swordmaster" && self.swordmaster) return text("你已拥有剑术大师。", "You already have a Swordmaster.");
  if (place.threshold && self.influence[place.threshold] < 2 && !view.hand.includes("28") &&
      !(id === "sietchTabr" && self.leader === "193")) {
    const faction = accessNames[place.threshold];
    return text(faction.zh + "影响力需至少为2。", "You need at least 2 influence with " + faction.en + ".");
  }
  if (!optionsAt(view,self,place).length) {
    const [,effect]=spaceBenefits(view,self,place)[0];
    const key=(["water","spice","solari"] as const).find(k=>self[k]+(effect[k] ?? 0)<0);
    if (key) {
      const missing=-effect[key]!-self[key];
      return text("还差 "+missing+" "+({water:"水",spice:"香料",solari:"索拉里"})[key], "Need "+missing+" more "+key);
    }
  }
  return text("你没有能派遣特工到此处的手牌。", "No card in hand grants access to this space.");
}

export function LocationDetails({ id, controls }: { id: string; controls: TableControls }) {
  const { language, view, name } = controls;
  const chinese = language === "zh";
  const place = board[id];
  const { src, width, height } = locationArtwork(id);
  const occupants = view.occupants[id] ?? [];
  const choices = view.legal.filter(choice => choice.location === id);
  const self = view.players.find(seat => seat.id === controls.myId);
  return (
    <div className="space-y-3 text-sm">
      <p className="font-semibold">
        {accessNames[place.access][language]}
        {place.combat && (chinese ? " · 可参战" : " · Combat space")}
        {view.commanders.includes(id) && (chinese ? " · 指挥官" : " · Commander")}
      </p>
      {id === "tueksSietch" ? <>
        <div className="relative aspect-video overflow-hidden rounded-xl bg-black">
          <Image fill unoptimized src={src} alt={place.name[language]}
            className="scale-[1.85] rotate-[4.6deg] object-contain" />
        </div>
        <p>{chinese ? "埃斯马·图克派遣特工到此处时，获得1索拉里。其他玩家派遣特工到此处时，图克获得1张阴谋。" :
          "Esmar Tuek gains 1 Solari for visiting or 1 intrigue when another player visits."}</p>
      </> : (
        <Image unoptimized src={src} alt={place.name[language]} width={width} height={height}
          className="mx-auto max-h-[36dvh] w-auto max-w-full rounded-lg object-contain"/>
      )}
      <p>{place.description[language]}</p>
      {place.worms && <WormNotice controls={controls}/>}
      {id === "swordmaster" && self && !self.swordmaster && (
        <p>{chinese ? "当前费用 " : "Your cost "}{swordmasterPrice(view.players, self)} {chinese ? "索拉里" : "Solari"}</p>
      )}
      {view.spiceBonus[id] > 0 && <p>{chinese ? "额外香料 " : "Bonus spice "}{view.spiceBonus[id]}</p>}
      {occupants.length > 0 && <p>{chinese ? "特工 " : "Agents "}{occupants.map(name).join(" · ")}</p>}
      {view.control[id] && <p>{chinese ? "控制者 " : "Controlled by "}{name(view.control[id])}</p>}
      {place.posts.map(post => (
        <p key={post}>
          {chinese ? "哨站 " : "Post "}{post} · {view.players.filter(player => player.spies.includes(post)).map(player => name(player.id)).join(" / ") || (chinese ? "空闲" : "Empty")}
        </p>
      ))}
      {choices.length ? <ChoiceList controls={controls} choices={choices} /> : (
        <p className="text-muted-foreground">{unavailableLocation(id,controls)[language]}</p>
      )}
    </div>
  );
}
