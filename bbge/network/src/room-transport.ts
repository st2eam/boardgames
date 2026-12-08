import type { WireMessage } from "./messages";

export type RoomConnectionStatus = "open" | "disconnected" | "failed";
export type StatusHandler = (status: RoomConnectionStatus, reason?: string) => void;

export type RoomHostTransport = {
  roomId: string;
  onMessage: (cb: (msg: WireMessage, fromPeer: string) => void) => void;
  onPeerLeft: (cb: (peerId: string) => void) => void;
  onStatus: (cb: StatusHandler) => void;
  send: (peerId: string, msg: WireMessage) => void;
  broadcast: (msg: WireMessage, except?: string) => void;
  destroy: () => void;
};

export type RoomGuestTransport = {
  peerId: string;
  onMessage: (cb: (msg: WireMessage) => void) => void;
  onStatus: (cb: StatusHandler) => void;
  send: (msg: WireMessage) => boolean;
  destroy: () => void;
};

export type TransportOptions = { timeoutMs?: number; signal?: AbortSignal };

export async function waitForTransport<T>(
  options: TransportOptions,
  label: string,
  subscribe: (resolve: (value: T) => void, reject: (reason: unknown) => void) => () => void,
): Promise<T> {
  const { signal, timeoutMs = 15_000 } = options;
  signal?.throwIfAborted();
  let unsubscribe: (() => void) | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let abort: (() => void) | undefined;
  try {
    return await new Promise<T>((resolve, reject) => {
      abort = () => reject(signal?.reason);
      signal?.addEventListener("abort", abort, { once: true });
      timer = setTimeout(() => reject(new Error(`${label} timed out`)), timeoutMs);
      unsubscribe = subscribe(resolve, reject);
    });
  } finally {
    clearTimeout(timer);
    if (abort) signal?.removeEventListener("abort", abort);
    unsubscribe?.();
  }
}
