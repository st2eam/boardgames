import { describe, expect, it } from "vitest";
import { act } from "./act";
import { marketOffers } from "../ui/marketOffers";
import { createDuneState } from "../setup";
import { projectDuneView } from "../projectView";

describe("Agent placement previews", () => {
  it("prices the selected card, destination and passive bonuses without exposing draws", () => {
    const state = createDuneState({ seed: "estimates", playerIds: ["a","b","c"], playerNames: {} });
    state.phase = "actions";
    state.currentPlayerId = "a";
    const [self, other] = state.players;
    Object.assign(self, { hand:["duneTheDesertPlanet","dagger","convincingArgument","reconnaissance"],
      leader:"196", agents:2, solari:5, deck:["convincingArgument"] });
    const before = structuredClone(state);
    const view = projectDuneView(state, "a");
    const estimate = (location:string) => view.dispatchPersuasion?.[view.legal.findIndex(c => c.location === location)];
    expect(view.persuasionOnReveal).toBe(4);
    expect(estimate("haggaBasin")).toBe(3);
    expect(estimate("assemblyHall")).toBe(5);
    expect(estimate("highCouncil")).toBe(6);
    expect(estimate("arrakeen")).toBe(3);
    expect(state).toEqual(before);
    self.deck = ["dagger"];
    other.hand = ["diplomacy"];
    expect(projectDuneView(state,"a").dispatchPersuasion).toEqual(view.dispatchPersuasion);
    other.intrigues=["different"];
    state.intrigueDeck.reverse();
    state.imperiumDeck.reverse();
    state.seed="different";
    expect(projectDuneView(state,"a").estimates).toEqual(view.estimates);
    expect(projectDuneView(state,"b").estimates).toBeUndefined();
    expect(projectDuneView(state,null).estimates).toBeUndefined();
    expect(projectDuneView(state,"b").dispatchPersuasion).toBeUndefined();
    expect(projectDuneView(state,null).dispatchPersuasion).toBeUndefined();
  });

  it("compares basin costs, harvest, reveal and deployment without paying twice",()=>{
    const state=createDuneState({seed:"basins", playerIds:["a","b","c","d"],playerNames:{},
      enabledExpansions:["choam","bloodlines","technology"]});
    state.phase="actions";
    state.currentPlayerId="a";
    Object.assign(state.players[0],{leader:"198", hand:["duneTheDesertPlanet","dagger","convincingArgument"],agents:2,water:1,deployed:1});
    const view=projectDuneView(state,"a");
    const preview=(location:string)=>view.estimates?.[view.legal.findIndex(c=>c.location===location)];
    expect(preview("deepDesert")).toBeUndefined();
    expect(preview("imperialBasin")).toMatchObject({cost:{},gain:{spice:1}});
    expect(preview("haggaBasin")).toMatchObject({cost:{water:-1},gain:{spice:2},persuasion:2,strength:3,pending:true});
    act(state,{location:"haggaBasin"},true);
    const pending=projectDuneView(state,"a");
    const location=pending.legal.findIndex(c=>c.type==="resolve");
    expect(pending.estimates?.[location]).toMatchObject({cost:{},gain:{spice:2}});
    act(state,{type:"resolve"},true);
    expect(state.players[0]).toMatchObject({water:0,spice:2});
    expect(state).not.toHaveProperty("estimates");
    expect(state.undoSnapshot).not.toHaveProperty("estimates");
  });

  it("keeps distinct slots and the held discount after reordering identical market faces",()=>{
    const state=createDuneState({seed:"slots",playerIds:["a","b","c"],playerNames:{}});
    state.phase="actions";
    state.currentPlayerId="a";
    state.turn="reveal";
    state.market=["11","11"];
    Object.assign(state.players[0],{leader:"198",revealed:true,persuasion:20,heldMarket:["11"]});
    const slots=marketOffers(projectDuneView(state,"a"));
    expect(slots.slice(0,2).map(entry=>entry.buy?.slot)).toEqual([0,1]);
    const held=slots.at(-1)!;
    expect(held.held).toBe(true);
    expect(held.price).toBe(slots[0].price-1);
    expect(held.buy?.value).toBe(held.price);
    expect(marketOffers(projectDuneView(state,"b")).some(item=>item.held)).toBe(false);
  });
});
