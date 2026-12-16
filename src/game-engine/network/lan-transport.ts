import { LAN_CAPABILITY, LAN_ENDPOINT } from "./room-protocol.mjs";
import { parseWireMessage, type WireMessage } from "./messages";
import {
  waitForTransport,
  type RoomGuestTransport,
  type RoomHostTransport,
  type StatusHandler,
  type TransportOptions,
} from "./room-transport";

export async function detectLanServer(signal: AbortSignal): Promise<boolean> {
  // The shipped site is HTTPS; the local static server serves HTTP.
  if (window.location.protocol !== "http:") return false;
  try {
    const url = new URL(LAN_ENDPOINT, window.location.origin);
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.any([signal, AbortSignal.timeout(3000)]),
    });
    return response.ok && (await response.text()) === LAN_CAPABILITY;
  } catch {
    return false;
  }
}

type RelayFrame =
  | { type: "ready"; peerId?: string }
  | { type: "message"; peerId?: string; message: unknown }
  | { type: "left"; peerId: string };

async function connectRelay(
  roomId: string,
  role: "host" | "guest",
  options: TransportOptions,
) {
  options.signal?.throwIfAborted();
  const url = new URL(LAN_ENDPOINT, window.location.href);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.searchParams.set("role", role);
  url.searchParams.set("room", roomId);
  const socket = new WebSocket(url);
  let onFrame: ((frame: RelayFrame) => void) | undefined;
  let onStatus: StatusHandler | undefined;
  let closedReason: string | undefined;
  let stopped = false;
  const pending: RelayFrame[] = [];
  socket.addEventListener("message", (event) => {
    if (stopped || typeof event.data !== "string") return;
    const frame = JSON.parse(event.data) as RelayFrame;
    if (onFrame) onFrame(frame);
    else pending.push(frame);
  });
  socket.addEventListener("close", (event) => {
    if (stopped) return;
    closedReason = event.reason || "LAN connection closed";
    onStatus?.("disconnected", closedReason);
  });

  try {
    const peerId = await waitForTransport<string | undefined>(options, "Connecting to the LAN server", (resolve, reject) => {
      const onClose = (event: CloseEvent) => reject(new Error(event.reason || "LAN connection closed"));
      socket.addEventListener("close", onClose);
      onFrame = (frame) => {
        if (frame.type === "ready") {
          onFrame = undefined;
          resolve(frame.peerId);
        }
      };
      return () => socket.removeEventListener("close", onClose);
    });

    return {
      peerId,
      onFrame(callback: (frame: RelayFrame) => void) {
        onFrame = callback;
        for (const frame of pending.splice(0)) callback(frame);
      },
      onStatus(callback: StatusHandler) {
        onStatus = callback;
        if (closedReason) callback("disconnected", closedReason);
        else callback("open");
      },
      send(message: WireMessage, peerId?: string) {
        if (stopped || socket.readyState !== WebSocket.OPEN) return false;
        socket.send(JSON.stringify({ type: "message", peerId, message }));
        return true;
      },
      destroy() {
        stopped = true;
        socket.close();
      },
    };
  } catch (error) {
    stopped = true;
    socket.close();
    throw error;
  }
}

export async function createLanRoomHost(
  roomId: string,
  options: TransportOptions,
): Promise<RoomHostTransport> {
  const relay = await connectRelay(roomId, "host", options);
  const peers = new Set<string>();
  let onPeerLeft: Parameters<RoomHostTransport["onPeerLeft"]>[0] | undefined;
  return {
    roomId,
    onMessage(callback) {
      relay.onFrame((frame) => {
        if (frame.type === "left") {
          peers.delete(frame.peerId);
          onPeerLeft?.(frame.peerId);
        } else if (frame.type === "message" && frame.peerId) {
          const message = parseWireMessage(frame.message);
          if (!message) return;
          peers.add(frame.peerId);
          callback(message, frame.peerId);
        }
      });
    },
    onPeerLeft(callback) {
      onPeerLeft = callback;
    },
    onStatus: relay.onStatus,
    send(peerId, message) {
      relay.send(message, peerId);
    },
    broadcast(message, except) {
      for (const peerId of peers) {
        if (peerId !== except) relay.send(message, peerId);
      }
    },
    destroy: relay.destroy,
  };
}

export async function createLanRoomGuest(
  roomId: string,
  options: TransportOptions,
): Promise<RoomGuestTransport> {
  const relay = await connectRelay(roomId, "guest", options);
  if (!relay.peerId) {
    relay.destroy();
    throw new Error("LAN server did not assign a connection ID");
  }
  return {
    peerId: relay.peerId,
    onMessage(callback) {
      relay.onFrame((frame) => {
        if (frame.type !== "message") return;
        const message = parseWireMessage(frame.message);
        if (message) callback(message);
      });
    },
    onStatus: relay.onStatus,
    send: relay.send,
    destroy: relay.destroy,
  };
}
