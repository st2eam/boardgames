import { accessNames, text, type Effect, type Text } from "../catalog";
import { describeEffect } from "../library";

const names = {
  troops: text("部队","Troops"), garrison:text("驻军","Garrison"), solari:text("索拉里","Solari"),
  water:text("水","Water"), spice:text("香料","Spice"), sandworm:text("沙虫","Sandworm"),
  spy:text("间谍","Spy"), points:text("胜利点","Victory points"), swords:text("剑","Swords"),
  strength:text("战力","Strength"), persuasion:text("说服力","Persuasion"), contract:text("契约","Contract"),
  intrigue:text("阴谋","Intrigue"), draw:text("摸牌","Draw"), agents:text("特工","Agents"),
  handCount:text("手牌","Hand"), deckCount:text("牌库","Deck"), discardCount:text("弃牌","Discard pile"),
  city:accessNames.city, landsraad:accessNames.landsraad, spiceTrade:accessNames.spiceTrade,
  commanders:text("指挥官","Commanders"), trash:text("销毁","Trash"), recall:text("召回","Recall"),
  influence:text("影响力","Influence"), hooks:text("制造者钩","Maker hooks"), council:text("议席","Council"),
  emperor:accessNames.emperor, guild:accessNames.guild, fremen:accessNames.fremen, sisterhood:accessNames.sisterhood,
};
type Resource = keyof typeof names;
const cube = <><path d="m12 1 10 5v12l-10 5-10-5V6Z"/><path d="M2 6 12 11V23L2 18Z" fill="black" fillOpacity=".3"/><path d="m12 11 10-5v12l-10 5Z" fill="black" fillOpacity=".16"/></>;
const deck = <><path d="M2 7H15L22 3V17L15 21H2Z"/><path d="M2 13 9 3H22L15 13ZM2 16H15L22 6M2 19H15L22 9" strokeLinejoin="round"/></>;
const sword = <path d="M3 19 7 15 5 13 7 11 9 13 18 3 22 2 21 6 11 15 13 17 11 19 9 17 5 21Z"/>;
const shape = (color:string, icon:React.ReactNode) => ({color,icon});
const shapes: Record<Resource,ReturnType<typeof shape>> = {
  troops:shape("text-stone-100",cube), garrison:shape("text-stone-100",cube),
  solari:shape("text-slate-200",<><circle key="rim" cx="12" cy="12" r="10"/><path key="s" fill="none" strokeWidth="2" d="M16 8 Q9 4 8 9Q8 11 12 12T16 15Q15 20 8 16M12 4v2m0 12v2"/></>),
  city:shape("text-indigo-400",<><circle cx="12" cy="12" r="11"/><path d="M4 12Q5 4 14 4" fill="none" stroke="white" opacity=".75"/></>),
  spiceTrade:shape("text-amber-400",<path d="M12 1 23 21H1Z"/>),
  landsraad:shape("text-green-500",<path d="M12 1 23 9 19 22H5L1 9Z"/>),
  handCount:shape("text-green-400",<><path d="M1 6 12 2 23 6 18 21H6Z"/><path d="M6 2H18V22H6Z"/></>),
  deckCount:shape("text-green-400",deck), discardCount:shape("text-red-400",deck),
  water:shape("text-sky-300",<><path d="M12 1Q20 11 20 15a8 8 0 1 1-16 0Q4 11 12 1Z"/><path d="M7 15Q7 19 11 20" fill="none" stroke="white" strokeWidth="2"/></>),
  spice:shape("text-orange-500",<><path d="M6 2H18L23 12 18 22H6L1 12Z"/><path d="M7 4H17L21 12 17 20H7L3 12Z" stroke="white" strokeWidth=".9" strokeOpacity=".75"/></>),
  sandworm:shape("text-amber-100",<><path d="M2 15Q2 8 13 10Q19 11 15 6L19 2Q26 10 20 17Q17 21 8 21Z"/><ellipse cx="7" cy="15" rx="5" ry="6"/><path d="m6 11 2 3 2-1-2 5-4-3Z" fill="var(--color-primary-dark)"/><path d="M10 10q6 3 4 10m0-10q6 3 4 9" fill="none"/></>),
  spy:shape("text-purple-200",<><path d="M1 12Q12-4 23 12Q12 28 1 12Z"/><circle cx="12" cy="12" r="4" fill="var(--color-primary-dark)"/></>),
  points:shape("text-amber-400",<><path d="M12 1 19 3 23 10 21 18 14 23 6 21 1 14 3 6Z"/><circle cx="12" cy="12" r="8.5" stroke="white"/><path d="M6 15Q11 2 20 11Q10 9 6 15Z" fill="white" stroke="none" opacity=".8"/></>),
  swords:shape("text-red-400",sword), strength:shape("text-red-300",<>{sword}<g transform="translate(24) scale(-1 1)">{sword}</g></>),
  persuasion:shape("text-sky-500",<><path d="M12 1 23 12 12 23 1 12Z"/><path d="M12 3 21 12 12 21 3 12Z" fill="none" stroke="white" strokeWidth=".85"/></>),
  contract:shape("text-orange-700",<><path d="M1 9 5 5H23V15L19 19H1Z" stroke="var(--sand)"/><circle cx="12" cy="12" r="5" fill="black" stroke="var(--color-red-500)" strokeWidth="2"/></>),
  intrigue:shape("text-amber-200",<><rect x="5" y="1" width="14" height="22" rx="1" fill="var(--night)" stroke="currentColor"/><path d="m12 4 1 5 5 2-5 2-1 7-1-6-5-2 5-3Z" stroke="none"/></>),
  draw:shape("text-green-400",<path d="M2 5H6V1H21V20H17V23H2ZM6 5V20H17"/>),
  agents:shape("text-stone-200",<path d="M12 1 18 9 15 12 20 21H4L9 12 6 9Z"/>),
  commanders:shape("text-amber-400",<path d="M2 5 8 10 12 2 16 10 22 5 19 19H5ZM6 22H18"/>),
  trash:shape("text-red-300",<path d="M4 6H20L18 22H6ZM2 3H22M9 1H15M10 10V18M14 10V18"/>),
  recall:shape("text-amber-200",<path d="M1 10 10 1V7Q24 7 21 22Q19 13 10 13V19Z"/>),
  influence:shape("text-amber-200",<path d="M1 12 12 1 23 12H16V22H8V12Z"/>),
  hooks:shape("text-stone-200",<path d="M11 2H15V16A7 7 0 0 1 1 16L6 11V16A3 3 0 0 0 12 16Z"/>),
  council:shape("text-green-300",<path d="M12 1 23 9 19 22H5L1 9Z"/>),
  emperor:shape("text-stone-100",<path d="M2 12A10 10 0 0 1 22 12H15V22H9V12Z"/>),
  guild:shape("text-red-400",<path d="M12 12C-2-7-2 31 12 12S26 31 12 12Z" fill="none" stroke="currentColor" strokeWidth="4"/>),
  sisterhood:shape("text-purple-300",<path d="M2 8 8 2 12 7 16 2 22 8 16 13 12 9 8 13ZM6 22 12 10 18 22Z"/>),
  fremen:shape("text-sky-300",<path d="M12 1A11 11 0 1 0 12.01 1M1 12H23M12 1V23"/>),
};

export function AgentToken({ seat, state = "placed" }: { seat:number; state?:"placed"|"preview"|"available"|"spent" }) {
  return <svg className={state==="placed" ? "agent-token" : "agent-silhouette"} data-token={state} data-house={seat} viewBox="0 0 40 64" aria-hidden="true">
    <path d="M7 60 11 43 2 29 10 15 14 14 15 7 20 3 25 7 26 14 30 15 38 29 29 43 33 60Z"
      stroke="var(--night)" strokeWidth="4" fill="var(--house)" strokeLinejoin="round"/>
    <path d="M7 60 11 43 2 29 10 15 14 14 15 7 20 3 25 7 26 14 30 15 38 29 29 43 33 60Z"
      stroke="var(--ivory)" strokeWidth="1.2" fill="none"/>
    <path d="M20 4 25 8 26 15 30 16 37 29 28 43 32 59H20Z" opacity=".25"/>
    <path d="m6 29 7-12m0 27-3 13h20" fill="none" stroke="white" opacity=".75" strokeWidth="2"/>
    {(state==="placed" || state==="preview") && <text x="20" y="37" textAnchor="middle" fill="var(--night)" fontSize="20" fontWeight="900">{seat+1}</text>}
  </svg>;
}

export function ResourceIcon({kind, language, value, signed=false}:{
  kind: Resource; language:keyof Text; value?:number; signed?:boolean;
}) {
  const {color,icon} = shapes[kind];
  const title = names[kind][language];
  return <span className="dune-resource" title={title} data-resource={kind} data-value={value}>
    <svg viewBox="0 0 24 24" aria-hidden="true" stroke="var(--color-primary-dark)" fill="currentColor"
      strokeLinejoin="round" strokeWidth="1.4" className={color}>{icon}</svg>
    <span className="sr-only">{title} </span>
    {value !== undefined && <strong key={value}>{signed && value > 0 ? "+" : ""}{value}</strong>}
  </span>;
}

export function EffectIcons({effect,language}:{effect:Effect;language:keyof Text}) {
  if (effect.condition) return <span>{describeEffect(effect,language)}</span>;
  const rest = {...effect};
  const tokens = Object.entries(effect).filter(([kind,value]) => {
    if (!(kind in names) || typeof value !== "number") return false;
    delete rest[kind as keyof Effect];
    return !!value;
  }).sort((a,b)=>Number(a[1])-Number(b[1]));
  return <span className="dune-effect">{tokens.map(([kind,value]) =>
    <ResourceIcon key={kind} kind={kind as Resource} language={language} value={Number(value)} signed/>)}
    {describeEffect(rest,language)}</span>;
}
