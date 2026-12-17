"use client";

import { useId, useState } from "react";
import type { TableControls } from "./DuneCards";
import { ConflictDetails } from "./DuneBoard";
import { LastConflict } from "./ActionDialog";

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
