// Published wire and storage values must match rooms opened by older clients.
export const ROOM_PROTOCOL_NAMESPACE = "bbge";
export const LAN_ENDPOINT = `/boardgames/_${ROOM_PROTOCOL_NAMESPACE}/lan`;
export const LAN_CAPABILITY = `${ROOM_PROTOCOL_NAMESPACE}-lan-v1`;
