import { useState } from "react";
import { board } from "../board";
import { strength } from "../effects";
import type { Choice, DispatchEstimate, PublicPlayer } from "../state";
import { unavailableLocation } from "./DuneBoard";
import type { TableControls } from "./DuneCards";
import { ResourceIcon } from "./Resources";

const defaults = { speed:"normal", size:"normal", stack:false };
const storageKey = "dune.table.preferences.v2";
export function useTablePreferences() {
  const [prefs,set] = useState<typeof defaults>(()=>{
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (saved) return {...defaults,...saved};
    } catch { /* Storage may be disabled. */ }
    return defaults;
  });
  return [prefs,(change:Partial<typeof defaults>)=>{
    const next = {...prefs,...change};
    set(next);
    try {localStorage.setItem(storageKey,JSON.stringify(next));} catch { /* Session only. */ }
  }] as const;
}

export function PersonalTray({controls,player}:{controls:TableControls;player:PublicPlayer}) {
  const {language,view} = controls;
  const zh = language==="zh";
  return <div className="personal-tray">
    <b>{zh?"我的资源":"Resources"}</b>
    <div>{(["spice","solari","water","garrison","agents"] as const).map(kind=>
      <ResourceIcon kind={kind} value={player[kind]} language={language} key={kind}/>)}</div>
    <div>
      <ResourceIcon kind="deckCount" value={player.deckCount} language={language}/>
      <ResourceIcon kind="discardCount" value={player.discard.length} language={language}/>
      {view.enabledExpansions.includes("choam") && <span title={zh?"持有 / 完成契约":"Active / fulfilled"}>
        <ResourceIcon kind="contract" value={player.contracts.length} language={language}/> / {player.completedContracts}</span>}
      {player.hooks && <ResourceIcon kind="hooks" language={language}/>}
      {player.council && <ResourceIcon kind="council" language={language}/>}
    </div>
  </div>;
}

function range(values:number[]) {
  const low=Math.min(...values), high=Math.max(...values);
  return low===high ? low : low+"–"+high;
}

export function Forecast({controls,player,card,location,branch,variants,formation}:{
  controls:TableControls; player:PublicPlayer; card?:string; location?:string;
  branch?:Choice; variants?:Choice[]; formation?:{troops:number;commanders:number};
}) {
  const {language,view}=controls;
  const zh=language==="zh";
  const moves=branch ? [branch] : variants ?? (card || location ? view.legal.filter(move=>move.type==="sendAgent" &&
    (!card || move.card===card) && (!location || move.location===location)) : []);
  const estimates=moves.flatMap(move=>view.estimates?.[view.legal.indexOf(move)] ?? []);
  const power=formation ? strength({...player,deployed:player.deployed+formation.troops,
    deployedCommanders:player.deployedCommanders+formation.commanders}) : undefined;
  const current=view.persuasionOnReveal ?? player.persuasion;
  const predicted=estimates.length ? range(estimates.map(e=>e.persuasion)) : current;
  const projectedStrength=power ?? (estimates.length ? range(estimates.map(e=>e.strength)) : view.revealStrength ?? player.strength);
  const blocked=location && !moves.length;
  function resources(field:"cost"|"gain") {
    const entries=estimates.map(e=>e[field]);
    if (!entries.length || entries.some(entry=>JSON.stringify(entry)!==JSON.stringify(entries[0]))) return null;
    return (Object.keys(entries[0]) as (keyof DispatchEstimate["gain"])[]).map(key=>
      <ResourceIcon key={key} language={language} signed kind={key==="sandworms"?"sandworm":key}
        value={(entries[0] as DispatchEstimate["gain"])[key]}/>);
  }
  return <section className="forecast" aria-live="polite">
    <strong>{formation ? (zh?"预计部署":"Deployment") : location ? board[location].name[language] :
      player.revealed ? (zh?"当前可用":"Available") : (zh?"预计揭示收益":"Projected reveal")}</strong>
    <div className="dock-values">
      <span className="live-power" data-testid="dune-persuasion">
        <small>{view.persuasionOnReveal !== undefined ? (zh?"预计说服力":"Projected") : (zh?"剩余说服力":"Available")}</small>
        <ResourceIcon kind="persuasion" value={current} language={language}/>
        {predicted!==current && <b> → {predicted}</b>}
      </span>
      <span><ResourceIcon kind="strength" value={player.strength} language={language}/>
        {projectedStrength!==player.strength && <b> → {projectedStrength}</b>}</span>
    </div>
    <div className="projection" data-blocked={!!blocked} data-testid="action-preview">
      {blocked ? unavailableLocation(location,controls)[language] : formation ?
        <>{zh?"参战":"In battle"} +{formation.troops+formation.commanders}</> : <>
        {resources("cost")}{resources("gain")}
        {estimates.length>1 && <small>{zh?"按方案变化":"Varies by choice"}</small>}
        {estimates.some(e=>e.pending) && <small>{zh?"后续效果待定":"Further effects pending"}</small>}
      </>}
    </div>
  </section>;
}
