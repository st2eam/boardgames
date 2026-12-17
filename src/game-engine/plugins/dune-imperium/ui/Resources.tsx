import { accessNames, text, type Effect, type Text } from "../catalog";
import { describeEffect } from "../library";

const names = {
  troops: text("部队","Troops"), garrison:text("驻军","Garrison"), solari:text("索拉里","Solari"),
  water:text("水","Water"), spice:text("香料","Spice"), sandworm:text("沙虫","Sandworm"),
  spy:text("间谍","Spy"), points:text("胜利点","Victory points"), swords:text("剑","Swords"),
  strength:text("战力","Strength"), persuasion:text("说服力","Persuasion"), contract:text("契约","Contract"),
  intrigue:text("阴谋","Intrigue"), draw:text("摸牌","Draw"), agents:text("特工","Agents"),
  commanders:text("指挥官","Commanders"), trash:text("销毁","Trash"), recall:text("召回","Recall"),
  influence:text("影响力","Influence"), hooks:text("制造者钩","Maker hooks"), council:text("议席","Council"),
  emperor:accessNames.emperor, guild:accessNames.guild, fremen:accessNames.fremen, sisterhood:accessNames.sisterhood,
};
type Resource = keyof typeof names;
const cube = <><path d="m12 2 10 5v10l-10 5-10-5V7Z"/><path d="m2 7 10 5 10-5m-10 5v10" fill="none"/></>;
const sword = <path d="M3 19 7 15 5 13 7 11 9 13 18 3 22 2 21 6 11 15 13 17 11 19 9 17 5 21Z"/>;
const shape = (color:string, icon:React.ReactNode) => ({color,icon});
const shapes: Record<Resource,ReturnType<typeof shape>> = {
  troops:shape("text-stone-100",cube), garrison:shape("text-stone-100",cube),
  solari:shape("text-slate-200",<><circle key="rim" cx="12" cy="12" r="10"/><path key="s" fill="none" strokeWidth="2" d="M16 8 Q9 4 8 9Q8 11 12 12T16 15Q15 20 8 16M12 4v2m0 12v2"/></>),
  water:shape("text-sky-300",<path d="M12 1Q20 11 20 15a8 8 0 1 1-16 0Q4 11 12 1Z"/>),
  spice:shape("text-orange-400",<path d="M6 2H18L23 12 18 22H6L1 12Z M6 15L12 6 18 15Z" fillRule="evenodd"/>),
  sandworm:shape("text-amber-100",<><path d="M2 15Q2 8 13 10Q19 11 15 6L19 2Q26 10 20 17Q17 21 8 21Z"/><ellipse cx="7" cy="15" rx="5" ry="6"/><path d="m6 11 2 3 2-1-2 5-4-3Z" fill="var(--color-primary-dark)"/><path d="M10 10q6 3 4 10m0-10q6 3 4 9" fill="none"/></>),
  spy:shape("text-purple-200",<><path d="M1 12Q12-4 23 12Q12 28 1 12Z"/><circle cx="12" cy="12" r="4" fill="var(--color-primary-dark)"/></>),
  points:shape("text-amber-300",<path d="M12 1 15 8 23 9 17 15 19 23 12 19 5 23 7 15 1 9 9 8Z"/>),
  swords:shape("text-red-400",sword), strength:shape("text-red-300",<>{sword}<g transform="translate(24) scale(-1 1)">{sword}</g></>),
  persuasion:shape("text-sky-400",<path d="M12 1 23 12 12 23 1 12Z"/>),
  contract:shape("text-amber-200",<path d="M2 5H22V16L19 19H2ZM6 9H17M6 13H13"/>),
  intrigue:shape("text-purple-300",<><rect x="4" y="1" width="16" height="22" rx="2"/><path d="m12 5 4 7-4 7-4-7Z"/></>),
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

export function ResourceIcon({kind, language, value, signed=false}:{
  kind: Resource; language:keyof Text; value?:number; signed?:boolean;
}) {
  const {color,icon} = shapes[kind];
  const title = names[kind][language];
  return <span className="dune-resource" title={title} data-resource={kind}>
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
