import { describe, expect, it } from "vitest";
import type { GamePlugin } from "@/game-engine/core";
import { HostSession } from "@/game-engine/runtime";
import { ROOM_PROTOCOL_VERSION, type WireMessage } from "@/game-engine/network";
import { GuestRoomController, HostRoomController } from "./room-controller";

type State = { turn: string; played: string[] };
const plugin: GamePlugin<State> = {
  id: "test", name: "Test", version: "0.1.0",
  metadata: { minPlayers: 2, maxPlayers: 2, pacing: "turn" },
  createGame(config) { return { turn: (config as { playerIds: string[] }).playerIds[0]!, played: [] }; },
  validateAction(state, action) { return action.playerId === state.turn ? true : { error: "not your turn" }; },
  applyAction(state, action) { return { state: { turn: action.playerId === "host" ? "remote" : "host", played: [...state.played, action.playerId] }, events: [{ type: "played", payload: {} }] }; },
  checkVictory() { return null; },
  projectView(state, viewerId) { return { ...state, privateFor: viewerId }; },
  serialize: JSON.stringify,
  deserialize: JSON.parse,
};

function fakeHost() {
  const sent: { peerId: string; message: WireMessage }[] = [];
  let onMessage: ((msg: WireMessage, peerId: string) => void) | undefined;
  let onLeft: ((peerId: string) => void) | undefined;
  return {
    sent,
    transport: {
      roomId: "room",
      onMessage(cb: (msg: WireMessage, peerId: string) => void) { onMessage = cb; },
      onPeerLeft(cb: (peerId: string) => void) { onLeft = cb; },
      onStatus() {}, send(peerId: string, message: WireMessage) { sent.push({ peerId, message }); },
      broadcast(message: WireMessage) { sent.push({ peerId: "*", message }); }, destroy() {},
    },
    receive(message: WireMessage, peerId = "peer-a") { onMessage?.(message, peerId); },
    left(peerId = "peer-a") { onLeft?.(peerId); },
  };
}

describe("v2 room controller", () => {
  it("checks the selected game version before taking a seat or storing a resume token", () => {
    const session = new HostSession(plugin, { seed: "version", hostPlayerId: "host" });
    session.addHumanSeat("host", "Host");
    const fake = fakeHost();
    new HostRoomController({ session, transport: fake.transport, maxSeats: 2, pluginVersion: "2" });
    const legacy = new GuestRoomController("test", "room");
    const current = new GuestRoomController("test", "room", undefined, "2");
    fake.receive(legacy.joinRequest("Guest"));
    expect(fake.sent[0].message).toMatchObject({ type: "joinRejected", payload: { code: "protocol-mismatch" } });
    expect(session.getLobby().seats).toHaveLength(1);
    fake.receive(current.joinRequest("Guest"));
    const reply = fake.sent[1].message;
    if (reply.type !== "joinAccepted") throw new Error("Expected matching versions");
    expect(current.handle({ ...reply, payload: { ...reply.payload, pluginVersion: undefined } })?.type).toBe("joinRejected");
    expect(current.joinRequest("Guest").payload.resumeToken).toBeUndefined();
    expect(current.handle(reply)?.type).toBe("joined");
  });

  it("sends only public lobby options on join and on subsequent changes", () => {
    const session = new HostSession(plugin, {
      seed: "private-shuffle", hostPlayerId: "host",
      gameConfig: { edition: "standard", enabledExpansions: [], privateSetting: "host-only" },
    });
    session.addHumanSeat("host", "Host");
    session.addAiSeat("ai", "Computer", "local");
    const fake = fakeHost();
    const room = new HostRoomController({ session, transport: fake.transport, maxSeats: 3 });
    fake.receive({ type: "joinRequest", protocolVersion: ROOM_PROTOCOL_VERSION, payload: { name: "Guest" } });
    const accepted = fake.sent.find(({ message }) => message.type === "joinAccepted")!.message;
    if (accepted.type !== "joinAccepted") throw new Error("Expected a lobby snapshot");
    expect(accepted.payload.state.lobby).toMatchObject({ gameConfig: { enabledExpansions: [] } });
    session.setGameConfig({ enabledExpansions: ["extra"] });
    session.setComputerMode("ai", "external");
    room.publishState();
    const latest = fake.sent.at(-1)!.message;
    if (latest.type !== "stateSync") throw new Error("Expected a lobby update");
    expect(latest.payload.lobby).toMatchObject({
      gameConfig: { edition: "standard", enabledExpansions: ["extra"] },
      seats: expect.arrayContaining([expect.objectContaining({ id: "ai", computerMode: "external" })]),
    });
    expect(JSON.stringify(fake.sent)).not.toMatch(/private-shuffle|host-only/);
    expect(session.getSeed()).toBe("private-shuffle");
    expect(session.getGameConfig().privateSetting).toBe("host-only");
  });

  it("gates external seats, preserves selected modes and expansions across rematches", async () => {
    let configured = false;
    const session = new HostSession({
      ...plugin,
      checkVictory: (state) => state.played.length ? { kind: "draw" } : null,
    }, {
      seed: "first", hostPlayerId: "host", canStartAi: () => configured,
      gameConfig: { enabledExpansions: ["extra"] },
    });
    session.addHumanSeat("host", "Host");
    session.setReady("host", true);
    session.addAiSeat("ai", "Computer", "local");
    expect(session.setComputerMode("host", "external")).toBe(false);
    expect(session.setComputerMode("ai", "external")).toBe(true);
    expect((await session.start()).ok).toBe(false);
    configured = true;
    expect((await session.start()).ok).toBe(true);
    expect(session.setComputerMode("ai", "local")).toBe(false);
    session.setGameConfig({ enabledExpansions: [] });
    const turn = session.captureComputerTurn("ai")!;
    expect(session.submitAction({ type: "play", playerId: "host", payload: {} }).ok).toBe(true);
    expect(session.rematch("second").ok).toBe(true);
    expect(turn.isCurrent()).toBe(false);
    expect(session.captureComputerTurn("ai")?.mode).toBe("external");
    expect(session.getGameConfig().enabledExpansions).toEqual(["extra"]);
  });

  it("starts local seats without credentials and invalidates takeover decisions on reconnect", async () => {
    const session = new HostSession(plugin, {
      seed: "first", hostPlayerId: "host", canStartAi: () => false,
    });
    session.addHumanSeat("host", "Host");
    session.setReady("host", true);
    session.addAiSeat("computer", "Computer", "local");
    expect((await session.start()).ok).toBe(true);
    expect(session.captureComputerTurn("host")).toBeNull();
    session.convertToAi("host");
    const takeover = session.captureComputerTurn("host")!;
    expect(takeover.mode).toBe("local");
    expect(takeover.isCurrent()).toBe(true);
    session.convertToHuman("host");
    expect(takeover.isCurrent()).toBe(false);
    session.convertToAi("host");
    expect(takeover.isCurrent()).toBe(false);
    const newTurn = session.captureComputerTurn("host")!;
    expect(session.submitAction({ type: "play", playerId: "host", payload: {} }).ok).toBe(true);
    expect(newTurn.isCurrent()).toBe(false);
  });

  it("assigns the remote seat and ignores a forged action player id", async () => {
    const session = new HostSession(plugin, { seed: "test", hostPlayerId: "host" });
    session.addHumanSeat("host", "Host");
    session.setReady("host", true);
    const fake = fakeHost();
    new HostRoomController({ session, transport: fake.transport, maxSeats: 2 });
    fake.receive({ type: "joinRequest", protocolVersion: ROOM_PROTOCOL_VERSION, payload: { name: "Remote" } });
    const accepted = fake.sent.find((item) => item.message.type === "joinAccepted")!.message;
    expect(accepted.type).toBe("joinAccepted");
    if (accepted.type !== "joinAccepted") return;
    const remoteId = accepted.payload.playerId;
    await session.start();
    fake.sent.length = 0;
    fake.receive({
      type: "actionRequest", protocolVersion: ROOM_PROTOCOL_VERSION,
      payload: { clientActionId: "x", action: { type: "play", payload: { playerId: "host" } } },
    });
    const rejected = fake.sent.find((item) => item.message.type === "actionRejected")?.message;
    expect(rejected?.type).toBe("actionRejected");
    fake.receive({
      type: "actionRequest", protocolVersion: ROOM_PROTOCOL_VERSION,
      payload: { clientActionId: "x", action: { type: "play", payload: { playerId: "host" } } },
    });
    expect(fake.sent.at(-1)?.message.type).toBe("actionRejected");
    // Host's first turn makes remote action illegal, proving the connection—not payload—sets identity.
    expect(session.getView("host")).toMatchObject({ turn: "host", privateFor: "host" });
    expect(remoteId).not.toBe("host");
  });

  it("keeps the newest revision and persists a resume token", () => {
    const storage = new Map<string, string>();
    const store = { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value), removeItem: (key: string) => storage.delete(key) };
    const guest = new GuestRoomController("uno", "room", store);
    const accepted = guest.handle({ type: "joinAccepted", protocolVersion: ROOM_PROTOCOL_VERSION, payload: { playerId: "p1", resumeToken: "resume-1234567890", state: { revision: 3, phase: "playing", lobby: {}, view: { hand: [1] } } } });
    expect(accepted?.type).toBe("joined");
    expect(guest.handle({ type: "stateSync", protocolVersion: ROOM_PROTOCOL_VERSION, payload: { revision: 2, phase: "lobby", lobby: {}, view: null } })).toBeNull();
    const reloadedGuest = new GuestRoomController("uno", "room", store);
    expect(reloadedGuest.joinRequest("Player").payload.resumeToken).toBe("resume-1234567890");
    const otherRoom = new GuestRoomController("uno", "another-room", store);
    expect(otherRoom.joinRequest("Player").payload.resumeToken).toBeUndefined();
  });

  it("does not give the same connection multiple seats", () => {
    const session = new HostSession(plugin, { seed: "test", hostPlayerId: "host" });
    session.addHumanSeat("host", "Host");
    const fake = fakeHost();
    new HostRoomController({ session, transport: fake.transport, maxSeats: 3 });
    const request = { type: "joinRequest", protocolVersion: ROOM_PROTOCOL_VERSION, payload: { name: "Guest" } } as const;

    fake.receive(request);
    fake.receive(request);

    expect(session.getLobby().seats.map((seat) => seat.name)).toEqual(["Host", "Guest"]);
    expect(fake.sent.filter(({ message }) => message.type === "joinAccepted")).toHaveLength(1);
  });

  it("reads a changing seat cap when the host switches editions", () => {
    const session = new HostSession(plugin, { seed: "test", hostPlayerId: "host" });
    session.addHumanSeat("host", "Host");
    session.setReady("host", true);
    const fake = fakeHost();
    let maxSeats = 2;
    new HostRoomController({ session, transport: fake.transport, maxSeats: () => maxSeats });

    fake.receive({ type: "joinRequest", protocolVersion: ROOM_PROTOCOL_VERSION, payload: { name: "Remote" } });
    expect(fake.sent.some((item) => item.message.type === "joinAccepted")).toBe(true);
    fake.sent.length = 0;
    fake.receive({ type: "joinRequest", protocolVersion: ROOM_PROTOCOL_VERSION, payload: { name: "Too many" } }, "peer-b");
    expect(fake.sent.some((item) => item.message.type === "joinRejected")).toBe(true);

    maxSeats = 3;
    fake.sent.length = 0;
    fake.receive({ type: "joinRequest", protocolVersion: ROOM_PROTOCOL_VERSION, payload: { name: "New seat" } }, "peer-b");
    expect(fake.sent.some((item) => item.message.type === "joinAccepted")).toBe(true);
  });
});
