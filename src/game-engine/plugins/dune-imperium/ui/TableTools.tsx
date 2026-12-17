"use client";

import { useEffect, useState } from "react";
import { text, type Text } from "../catalog";

const tools = {
  market: { name:text("牌列","Market"), path:"M3 5h18v14H3zM9 5v14m6-14v14" },
  conflict: { name:text("冲突","Combat"), path:"m3 3 4 1 12 13-2 2L4 7zM15 20l5-5m-2 3 3 3M14 8l4-4 3-1-1 4-4 4M4 15l5 5m-6 1 7-7" },
  log: { name:text("战报","Log"), path:"M8 5h13M8 12h13M8 19h13M3 5h.4M3 12h.4M3 19h.4" },
  settings: { name:text("设置","Settings"), path:"M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 4h4v4H7zM13 10h4v4h-4zM7 16h4v4H7z" },
};
type Tool = keyof typeof tools;
const icon = (path:string) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden="true"
  stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>;

export function TableTools({language, open, native, setNative, expanded, setExpanded}: {
  language:keyof Text; native:boolean; expanded:boolean; open:(tool:Tool)=>void; setNative:(active:boolean)=>void; setExpanded:(expanded:boolean)=>void;
}) {
  const [fallback,setFallback] = useState(false);
  useEffect(()=>{
    const sync = ()=>{
      const active = !!document.fullscreenElement?.matches('[data-testid="dune-table"]');
      setNative(active);
    };
    document.addEventListener("fullscreenchange",sync);
    return ()=>document.removeEventListener("fullscreenchange",sync);
  },[setNative]);
  const fullscreen = native || (fallback && expanded);
  const label = (fullscreen ? text("退出全屏","Exit fullscreen") : text("全屏","Fullscreen"))[language];
  async function toggle(button: HTMLButtonElement) {
    const root = button.closest<HTMLElement>('[data-testid="dune-table"]');
    if (native) {
      await document.exitFullscreen().catch(()=>setNative(!!document.fullscreenElement));
    } else if (fullscreen) {
      setExpanded(false);
      setFallback(false);
    } else {
      if (document.fullscreenEnabled && root?.requestFullscreen) {
        try {
          await root.requestFullscreen();
          return;
        } catch { /* Embedded and restricted browsers can still fill the page. */ }
      }
      setExpanded(true);
      setFallback(true);
    }
  }
  return <>
    {(Object.keys(tools) as Tool[]).map(key=><button key={key} type="button" aria-haspopup="dialog"
      className="table-tool" aria-label={tools[key].name[language]} title={tools[key].name[language]}
      onClick={()=>open(key)}>{icon(tools[key].path)}</button>)}
    <button type="button" className="table-tool" aria-label={label} title={label}
      onClick={event=>void toggle(event.currentTarget)}>
      {icon(fullscreen ? "M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3" : "M9 3H3v6m18 0V3h-6M3 15v6h6m6 0h6v-6")}
    </button>
  </>;
}
