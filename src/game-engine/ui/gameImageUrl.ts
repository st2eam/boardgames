/** Serve plugin artwork from the static export or a standalone preview. */
export function gameImageUrl(pluginId: string, file: string): string {
  const base = typeof window !== "undefined" && window.location.pathname.startsWith("/boardgames")
    ? "/boardgames"
    : "";
  return `${base}/images/game-engine/${pluginId}/${file}`;
}
