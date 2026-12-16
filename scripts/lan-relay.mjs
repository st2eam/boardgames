import { randomUUID } from "node:crypto";
import { WebSocket, WebSocketServer } from "ws";
import { LAN_ENDPOINT } from "../src/game-engine/network/room-protocol.mjs";

export function attachLanRelay(server) {
  const rooms = new Map();
  const relay = new WebSocketServer({
    noServer: true,
    maxPayload: 1024 * 1024,
    perMessageDeflate: false,
  });

  server.on("upgrade", (request, socket, head) => {
    if (!request.url?.startsWith(`${LAN_ENDPOINT}?`)) {
      socket.destroy();
      return;
    }
    const url = new URL(request.url, "http://localhost");
    const role = url.searchParams.get("role");
    const roomId = url.searchParams.get("room");
    if (
      request.headers.origin !== `http://${request.headers.host}` ||
      !roomId || !/^[a-zA-Z0-9-]{1,100}$/.test(roomId) ||
      (role !== "host" && role !== "guest")
    ) {
      socket.destroy();
      return;
    }

    relay.handleUpgrade(request, socket, head, (client) => {
      relay.emit("connection", client, request);
      if (role === "host") openRoom(roomId, client);
      else joinRoom(roomId, client);
    });
  });

  function send(client, frame) {
    if (client?.readyState === WebSocket.OPEN) client.send(JSON.stringify(frame));
  }

  function readMessage(client, data, binary) {
    try {
      const frame = binary ? null : JSON.parse(data.toString());
      if (frame?.type === "message" && frame.message &&
          typeof frame.message === "object" && !Array.isArray(frame.message)) {
        return frame;
      }
    } catch {
      // Invalid JSON is handled like any other malformed frame.
    }
    client.close(1008, "Invalid room message");
  }

  function openRoom(roomId, host) {
    if (rooms.has(roomId)) {
      host.close(4001, "Room already exists");
      return;
    }
    const room = { host, guests: new Map() };
    rooms.set(roomId, room);
    send(host, { type: "ready" });
    host.on("message", (data, binary) => {
      const frame = readMessage(host, data, binary);
      if (typeof frame?.peerId !== "string") return;
      send(room.guests.get(frame.peerId), { type: "message", message: frame.message });
    });
    host.once("close", () => {
      rooms.delete(roomId);
      for (const guest of room.guests.values()) guest.close(4002, "Host closed the room");
    });
  }

  function joinRoom(roomId, guest) {
    const room = rooms.get(roomId);
    if (!room || room.host.readyState !== WebSocket.OPEN) {
      guest.close(4003, "Room unavailable");
      return;
    }
    const peerId = randomUUID();
    room.guests.set(peerId, guest);
    send(guest, { type: "ready", peerId });
    guest.on("message", (data, binary) => {
      const frame = readMessage(guest, data, binary);
      if (frame) send(room.host, { type: "message", peerId, message: frame.message });
    });
    guest.once("close", () => {
      room.guests.delete(peerId);
      send(room.host, { type: "left", peerId });
    });
  }

  const alive = new WeakSet();
  relay.on("connection", (client) => {
    alive.add(client);
    client.on("pong", () => alive.add(client));
    client.on("error", () => client.terminate());
  });
  const heartbeat = setInterval(() => {
    for (const client of relay.clients) {
      if (!alive.delete(client)) client.terminate();
      else client.ping();
    }
  }, 10_000);
  heartbeat.unref();
  server.on("close", () => {
    clearInterval(heartbeat);
    relay.close();
  });
}
