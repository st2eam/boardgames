"use client";

import { useEffect, useId, useState } from "react";
import { PlayModal } from "@/game-engine/ui";
import { board } from "../board";
import { cardById } from "../library";
import { EffectIcons, ResourceIcon } from "./Resources";
import { Portrait } from "./Portrait";
import type { TableControls } from "./DuneCards";
import { ConflictDetails } from "./DuneBoard";
import { LastConflict } from "./ActionDialog";

export function ConflictIntro({controls, dismiss}: {controls:TableControls; dismiss:(round:number)=>void}) {
  const {view:{conflict, round, firstPlayerId, players}, language, name} = controls;
  const zh = language === "zh";
  const location = conflict.location && board[conflict.location];
  const first = players.findIndex(seat=>seat.id===firstPlayerId);
  useEffect(()=>{
    const timer = setTimeout(()=>dismiss(round), 2800);
    return ()=>clearTimeout(timer);
  },[round,dismiss]);
  return <PlayModal testId="dune-conflict-intro" label={conflict.name[language]} onDismiss={()=>dismiss(round)}>
    <button type="button" className="conflict-intro" onClick={()=>dismiss(round)}>
      <strong>{zh?"已揭示冲突牌":"Conflict revealed"}</strong>
      <span className="intro-title">{conflict.name[language]}</span>
      <span className="conflict-card">
        {conflict.rewards.map((reward,i)=><span key={i}>
          <b>{zh ? (i+1)+" 名" : "#"+(i+1)}</b>
          {i===0 && <span className="conflict-symbol">{conflict.symbol}</span>}
          <EffectIcons effect={reward} language={language}/>
        </span>)}
      </span>
      <strong className="conflict-level">{["","I","II","III"][conflict.level]}</strong>
      <span className="conflict-meta">
        <span data-house={first}><ResourceIcon kind="agents" language={language}/>{zh?"首玩家":"First player"} · {name(firstPlayerId)}</span>
        {location && <span><ResourceIcon kind="strength" language={language}/>{zh?"争夺 ":"Control "}{location.name[language]}</span>}
      </span>
      <small>{zh?"点击跳过":"Click to skip"}</small>
    </button>
  </PlayModal>;
}

export function ConflictResult({controls, close}: {controls:TableControls; close:()=>void}) {
  const {view,language,name} = controls;
  const zh = language === "zh";
  const result = view.previousRound!;
  const winner = result.standings.find(row=>row.rank===0);
  const leader = view.players.find(seat=>seat.id===winner?.id)?.leader;
  const title = result.conflict.name[language];
  return <PlayModal label={title} onDismiss={close} testId="dune-result">
    <section className="conflict-result">
      <div className="result-standings">
        <h2>{title}</h2>
        <p>{zh ? "第 " + result.round + " 轮 · 冲突结果" : "Round " + result.round + " · Conflict results"}</p>
        <ol>
          {result.standings.map(row=>{
            const seat = view.players.findIndex(player=>player.id===row.id);
            const portrait = view.players[seat].leader;
            const rank = 1 + result.standings.findIndex(entry=>entry.power===row.power);
            const tied = result.standings.some(entry=>entry.id!==row.id && entry.power===row.power);
            return <li key={row.id} data-house={seat}>
              <strong>{tied && (zh?"并列 ":"Tie ")}{zh ? rank+" 名" : "#"+rank}</strong>
              {portrait && <Portrait id={portrait} className="result-portrait"/>}
              <span className="result-player">{portrait ? cardById(portrait).name[language] : name(row.id)}
                {portrait && <small>{name(row.id)}</small>}</span>
              <ResourceIcon kind="strength" language={language} value={row.power}/>
              <span className="result-prize">
                {row.rank===0 && <b className="conflict-symbol">{result.conflict.symbol}</b>}
                {row.reward ? <><EffectIcons effect={row.reward} language={language}/>{row.multiplier>1 && " ×2"}</> :
                  (zh?"无奖励":"No prize")}
              </span>
            </li>;
          })}
        </ol>
      </div>
      <div className="result-winner">
        {leader && <Portrait id={leader} className="winner-portrait"/>}
        <div className="winner-banner">
          {winner ? <><h3>{leader ? cardById(leader).name[language] : name(winner.id)}</h3>
            <p>{zh?"赢得冲突！":"Wins the conflict!"}</p></> :
            <h3>{result.standings.length ? (zh?"并列第一，无人获胜":"Tie for first · No winner") : (zh?"无人参战":"No participants")}</h3>}
        </div>
      </div>
      <button type="button" onClick={close}>{zh?"继续游戏":"Continue"}</button>
    </section>
  </PlayModal>;
}

export function ConflictReport({ controls }: { controls: TableControls }) {
  const id = useId();
  const [selected, setSelected] = useState(0);
  const zh = controls.language === "zh";
  const labels = zh ? ["当前冲突", "上轮结算"] : ["Current conflict", "Last round"];
  if (!controls.view.previousRound) return <ConflictDetails controls={controls}/>;
  return <>
    <div className="conflict-tabs" role="tablist" aria-label={zh ? "冲突详情" : "Conflict details"}>
      {labels.map((label,index) => <button type="button" key={index} role="tab"
        id={id+"-tab-"+index} aria-selected={selected===index} tabIndex={selected===index?0:-1}
        onClick={()=>setSelected(index)} onKeyDown={event=>{
          const target = event.key==="Home" ? 0 : event.key==="End" ? 1 :
            ["ArrowLeft","ArrowRight"].includes(event.key) ? 1-index : undefined;
          if (target===undefined) return;
          event.preventDefault();
          setSelected(target);
          document.getElementById(id+"-tab-"+target)?.focus();
        }}>{label}</button>)}
    </div>
    <div role="tabpanel" tabIndex={0} aria-labelledby={id+"-tab-"+selected}>
      {selected===0 ? <ConflictDetails controls={controls}/> : <LastConflict controls={controls}/>}
    </div>
  </>;
}
