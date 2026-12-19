import { describe, expect, it } from "vitest";
import { optionsAt, board } from "../board";
import { applyDuneAction, validateDuneAction } from "../rules";
import { projectDuneView } from "../projectView";
import { createDuneState } from "../setup";
import { checkpoint } from "../undo";
import type { DuneState } from "../state";
import { act } from "./act";

function table() {
  const state = createDuneState({ seed:"interaction", playerIds:["a","b","c"], playerNames:{} });
  state.phase = "actions";
  state.currentPlayerId = "a";
  state.players[0].leader = "198";
  state.tasks = [{type:"deploy", count:2},{type:"spy", count:1}];
  return state;
}
const undo = (state:DuneState) => ({type:"undo", playerId:"a", payload:{index:-1,step:state.step}});

describe("Player effect order", () => {
  it("automatically resolves a single fixed reveal effect", () => {
    const state = table();
    state.tasks = [];
    state.players[0].hand = ["convincingArgument"];
    act(state, { type: "reveal" }, true);
    expect(state.players[0]).toMatchObject({ persuasion: 2, swords: 0 });
    expect(state.tasks).toEqual([]);
  });

  it("applies fixed values before pausing for a generated choice", () => {
    const state = table();
    state.tasks = [{ type: "resolve", count: 1, effect: { troops: 1, deploy: 1 } }];
    act(state, { type: "resolve" });
    expect(state.players[0].garrison).toBe(4);
    expect(state.tasks).toMatchObject([{ type: "deploy" }]);
  });

  it("automatically resolves a lone fixed space benefit", () => {
    const state = table();
    state.tasks = [];
    state.players[0].hand = ["dagger"];
    act(state, { card: "dagger", location: "gatherSupport" }, true);
    expect(state.players[0].garrison).toBe(5);
    expect(state.tasks).toEqual([]);
  });

  it("automatically resolves all fixed reveal effects", () => {
    const state = table();
    state.tasks = [];
    state.players[0].hand = ["convincingArgument", "dagger"];
    act(state, { type: "reveal" }, true);
    expect(state.players[0]).toMatchObject({ persuasion: 2, swords: 1 });
    expect(state.tasks).toEqual([]);
  });

  it("keeps special reveal effects as choices after fixed effects settle", () => {
    const state = table();
    state.tasks = [];
    state.players[0].hand = ["convincingArgument", "28"];
    act(state, { type: "reveal" }, true);
    expect(state.players[0].persuasion).toBe(2);
    expect(state.tasks).toHaveLength(1);
    expect(state.tasks[0]).toMatchObject({ type: "resolve", source: "28", variant: "reveal" });
  });

  it("settles persuasion from a mixed reveal while keeping its ability selectable", () => {
    const state = table();
    state.tasks = [];
    state.players[0].hand = ["42"];
    act(state, { type: "reveal" }, true);
    expect(state.players[0].persuasion).toBe(2);
    expect(state.tasks[0]).toMatchObject({ type: "resolve", source: "42", variant: "reveal" });
    expect(state.tasks[0].effect).toMatchObject({ ability: "calculus" });
  });
});

describe("Leader portraits on pending effects", () => {
  const options = (state: DuneState) => projectDuneView(state, "a").legal;

  it("keeps a Signet skill distinct from a space and carries it through the spy choice", () => {
    const state = table();
    state.tasks = [];
    state.players[0].hand = ["signetRing"];
    act(state, { location: "assemblyHall" }, true);
    expect(options(state).filter(c => c.type === "resolve").map(c => c.sourceLeader)).toEqual([undefined, "198"]);
    act(state, { type: "resolve", card: "signetRing" });
    expect(options(state).find(c => c.type === "ability")).toMatchObject({ sourceLeader: "198" });
    act(state, { type: "ability", target: "citySpy" });
    const restored = JSON.parse(JSON.stringify(state)) as DuneState;
    expect(options(restored).find(c => c.type === "spy")).toMatchObject({ sourceLeader: "198" });
    expect(options(restored).find(c => c.type === "resolve")?.sourceLeader).toBeUndefined();
    expect(projectDuneView(restored, "b").legal).toEqual([]);
  });

  it("marks the leader passive but not the Signet Ring's persuasion", () => {
    const state = table();
    state.tasks = [];
    Object.assign(state.players[0], { leader: "195", hand: ["signetRing"], spies: ["A"] });
    act(state, { type: "reveal" }, true);
    expect(state.players[0].persuasion).toBe(1);
    expect(options(state).filter(c => c.type === "resolve").map(c => [c.card, c.sourceLeader]))
      .toEqual([["195", "195"]]);
    act(state, { type: "resolve", card: "195" });
    expect(options(state).find(c => c.target === "A")).toMatchObject({ sourceLeader: "195" });
  });

  it.each(["200", "201"])("uses Jessica's active face %s for her space trigger only", leader => {
    const state = table();
    state.tasks = [];
    Object.assign(state.players[0], { leader, hand: ["diplomacy"], water: 1 });
    act(state, { location: "secrets" }, true);
    act(state, { type: "resolve", taskIndex: 0 });
    expect(options(state).find(c => c.type === "ability")).toMatchObject({ sourceLeader: leader });
    expect(options(state).find(c => c.type === "resolve")?.sourceLeader).toBeUndefined();
  });
});

describe("Host checkpoints", () => {
  it("undoes only the latest decision and does not disclose history to players or computers", () => {
    const state = table();
    const initial = structuredClone(state);
    act(state,{type:"deploy",value:2});
    const reconnect = JSON.parse(JSON.stringify(state));
    const view = projectDuneView(reconnect,"a");
    expect(view.canUndo).toBe(true);
    expect(view.legal.some(x => x.type === "undo")).toBe(false);
    expect(view).not.toHaveProperty("undoSnapshot");
    expect(projectDuneView(state,"b").canUndo).toBe(false);
    expect(validateDuneAction(state,{...undo(state),playerId:"b"})).not.toBe(true);
    const restored = applyDuneAction(reconnect,undo(state)).state;
    expect(restored).toEqual({...initial,step:2});
    expect(validateDuneAction(restored,undo(state))).not.toBe(true);
    expect(validateDuneAction(restored,undo(restored))).not.toBe(true);
    act(state,{type:"spy"});
    expect(state.undoSnapshot).not.toHaveProperty("undoSnapshot");
    expect(applyDuneAction(state,undo(state)).state.players[0].deployed).toBe(2);
  });
  it.each(["draw","flip","random","pass","peek","reveal","round","other"] as const)("blocks %s", kind => {
    const state = table();
    const next = structuredClone(state);
    if (kind === "draw") next.players[0].deck.pop();
    if (kind === "flip") next.imperiumDeck.pop();
    if (kind === "random") next.shuffleCount++;
    if (kind === "peek") next.tasks.push({type:"ability",source:"inspectTop",count:1});
    if (kind === "round") next.round++;
    if (kind === "other") next.currentPlayerId = "b";
    expect(checkpoint(state,next,{type:kind,label:{en:"",zh:""}})).toBeUndefined();
  });
  it("records net rewards, control and round totals before cleaning up the battlefield", () => {
    const state = table();
    state.phase = "combat";
    state.tasks = [];
    state.conflict = {...state.conflict,location:"arrakeen",rewards:[{water:1,points:1},{spice:2},{solari:1}]};
    state.players[0].sandworms = 1;
    state.players[0].symbols = [];
    act(state,{type:"pass"});
    expect(state.previousRound).toMatchObject({round:1,controller:"a",standings:[
      {id:"a",power:3,multiplier:2,rank:0,changes:{points:2,water:2}},
    ]});
    expect(state.scoreHistory?.a).toEqual([2]);
    expect(state.round).toBe(2);
    expect(state.undoSnapshot).toBeUndefined();
  });
  it.each(["imperialBasin","arrakeen","spiceRefinery"])("limits worms at %s without blocking the Kynes replacement", location => {
    const state = table();
    const self = state.players[0];
    self.hooks = true;
    const available = () => optionsAt(state,self,board.haggaBasin).some(([id])=>id==="worms");
    expect(available()).toBe(true);
    state.conflict = { ...state.conflict, location };
    expect(available()).toBe(false);
    self.leader = "193";
    expect(available()).toBe(true);
    self.leader = "198";
    state.shieldWall = false;
    expect(available()).toBe(true);
  });
});
