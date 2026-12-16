import type { DataConnection, Peer } from "peerjs";
import { ROOM_PROTOCOL_NAMESPACE } from "./room-protocol.mjs";
import { parseWireMessage, type WireMessage } from "./messages";
import {
  waitForTransport,
  type RoomGuestTransport,
  type RoomHostTransport,
  type StatusHandler,
  type TransportOptions,
} from "./room-transport";

// Transport control frames are strings, separate from v2 game messages.
const PING = `${ROOM_PROTOCOL_NAMESPACE}:ping`;
const PONG = `${ROOM_PROTOCOL_NAMESPACE}:pong`;
const ROOM_CLOSED = `${ROOM_PROTOCOL_NAMESPACE}:room-closed`;
const HEARTBEAT_INTERVAL_MS = 4000;
const HEARTBEAT_TIMEOUT_MS = 24_000;

function waitForPeer(peer: Peer, options: TransportOptions, label: string) {
  return waitForTransport<string>(options, label, (resolve, reject) => {
    peer.on("open", resolve);
    peer.on("error", reject);
    return () => {
      peer.off("open", resolve);
      peer.off("error", reject);
    };
  });
}

export async function createPeerRoomHost(
  roomId: string,
  options: TransportOptions = {},
): Promise<RoomHostTransport> {
  const { default: Peer } = await import("peerjs");
  options.signal?.throwIfAborted();
  const peer = new Peer(roomId);
  const connections = new Map<string, DataConnection>();
  const lastReply = new WeakMap<DataConnection, number>();
  let onMessage: Parameters<RoomHostTransport["onMessage"]>[0] | undefined;
  let onPeerLeft: Parameters<RoomHostTransport["onPeerLeft"]>[0] | undefined;
  let onStatus: StatusHandler | undefined;
  const pending: { message: WireMessage; connection: DataConnection }[] = [];
  let retry: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;

  function forget(connection: DataConnection) {
    if (connections.get(connection.peer) !== connection) return;
    connections.delete(connection.peer);
    if (!stopped) onPeerLeft?.(connection.peer);
  }

  // Register all data handlers before announcing this host as ready.
  peer.on("connection", (connection) => {
    if (stopped) {
      connection.close();
      return;
    }
    const activate = () => {
      const previous = connections.get(connection.peer);
      if (previous && previous !== connection) previous.close();
      connections.set(connection.peer, connection);
      connection.send(PING);
    };
    connection.on("open", activate);
    if (connection.open) activate();
    connection.on("data", (data) => {
      if (connections.get(connection.peer) !== connection) return;
      if (data === PONG) {
        lastReply.set(connection, Date.now());
        return;
      }
      const message = parseWireMessage(data);
      if (!message) return;
      if (onMessage) onMessage(message, connection.peer);
      else pending.push({ message, connection });
    });
    connection.on("close", () => forget(connection));
    connection.on("error", () => {
      forget(connection);
      connection.close();
    });
  });

  try {
    await waitForPeer(peer, options, "Creating room");
  } catch (error) {
    stopped = true;
    peer.destroy();
    throw error;
  }

  function recoverSignaling() {
    if (stopped || peer.destroyed || retry !== undefined) return;
    retry = setTimeout(() => {
      retry = undefined;
      if (peer.disconnected && !peer.destroyed) peer.reconnect();
    }, 1500);
  }

  peer.on("open", () => onStatus?.("open"));
  peer.on("disconnected", () => {
    if (stopped) return;
    onStatus?.("disconnected", "Signaling connection lost");
    recoverSignaling();
  });
  peer.on("error", (error) => {
    if (stopped) return;
    if (peer.disconnected) {
      onStatus?.(peer.destroyed ? "failed" : "disconnected", error.message);
      recoverSignaling();
    }
  });
  peer.on("close", () => {
    if (!stopped) onStatus?.("failed", "Room connection closed");
  });

  const heartbeat = setInterval(() => {
    for (const connection of connections.values()) {
      const latestReply = lastReply.get(connection);
      if (latestReply !== undefined && Date.now() - latestReply > HEARTBEAT_TIMEOUT_MS) {
        forget(connection);
        connection.close();
      } else if (connection.open) {
        connection.send(PING);
      }
    }
  }, HEARTBEAT_INTERVAL_MS);

  const notifyClose = () => {
    for (const connection of connections.values()) {
      if (connection.open) connection.send(ROOM_CLOSED);
    }
  };
  window.addEventListener("pagehide", notifyClose);

  return {
    roomId,
    onMessage(callback) {
      onMessage = callback;
      for (const { message, connection } of pending.splice(0)) {
        if (connections.get(connection.peer) === connection) callback(message, connection.peer);
      }
    },
    onPeerLeft(callback) {
      onPeerLeft = callback;
    },
    onStatus(callback) {
      onStatus = callback;
      callback(peer.destroyed ? "failed" : peer.disconnected ? "disconnected" : "open");
    },
    send(peerId, message) {
      const connection = connections.get(peerId);
      if (connection?.open) connection.send(message);
    },
    broadcast(message, except) {
      for (const [id, connection] of connections) {
        if (id !== except && connection.open) connection.send(message);
      }
    },
    destroy() {
      if (stopped) return;
      stopped = true;
      clearTimeout(retry);
      clearInterval(heartbeat);
      window.removeEventListener("pagehide", notifyClose);
      notifyClose();
      peer.destroy();
    },
  };
}

export async function createPeerRoomGuest(
  roomId: string,
  options: TransportOptions = {},
): Promise<RoomGuestTransport> {
  const { default: Peer } = await import("peerjs");
  options.signal?.throwIfAborted();
  const peer = new Peer();
  try {
    const peerId = await waitForPeer(peer, options, "Connecting to PeerJS");
    options.signal?.throwIfAborted();
    const connection = peer.connect(roomId, { reliable: true });
    if (!connection) throw new Error("The signaling connection closed");

    let onMessage: Parameters<RoomGuestTransport["onMessage"]>[0] | undefined;
    let onStatus: StatusHandler | undefined;
    let stopped = false;
    let closed = false;
    let lastHeartbeat: number | undefined;
    const pending: WireMessage[] = [];
    const disconnect = (reason: string) => {
      if (closed || stopped) return;
      closed = true;
      onStatus?.("disconnected", reason);
    };
    connection.on("data", (data) => {
      if (data === PING) {
        lastHeartbeat = Date.now();
        if (connection.open) connection.send(PONG);
        return;
      }
      if (data === ROOM_CLOSED) {
        disconnect("Host closed the room");
        return;
      }
      const message = parseWireMessage(data);
      if (!message) return;
      if (onMessage) onMessage(message);
      else pending.push(message);
    });
    connection.on("close", () => disconnect("Host connection closed"));
    connection.on("error", (error) => {
      disconnect(error.message);
      connection.close();
    });
    // An open WebRTC channel can keep working without the signaling socket.
    await waitForTransport<void>(options, "Connecting to host", (resolve, reject) => {
      const opened = () => resolve();
      const disconnected = () => reject(new Error("Host connection closed"));
      connection.on("open", opened);
      connection.on("close", disconnected);
      connection.on("error", reject);
      peer.on("error", reject);
      peer.on("disconnected", disconnected);
      if (connection.open) opened();
      return () => {
        connection.off("open", opened);
        connection.off("close", disconnected);
        connection.off("error", reject);
        peer.off("error", reject);
        peer.off("disconnected", disconnected);
      };
    });

    const heartbeat = setInterval(() => {
      if (lastHeartbeat !== undefined && Date.now() - lastHeartbeat > HEARTBEAT_TIMEOUT_MS) {
        disconnect("Host stopped responding");
        connection.close();
      }
    }, HEARTBEAT_INTERVAL_MS);

    return {
      peerId,
      onMessage(callback) {
        onMessage = callback;
        for (const message of pending.splice(0)) callback(message);
      },
      onStatus(callback) {
        onStatus = callback;
        callback(closed || !connection.open ? "disconnected" : "open");
      },
      send(message) {
        if (stopped || closed || !connection.open) return false;
        connection.send(message);
        return true;
      },
      destroy() {
        stopped = true;
        clearInterval(heartbeat);
        peer.destroy();
      },
    };
  } catch (error) {
    peer.destroy();
    throw error;
  }
}
