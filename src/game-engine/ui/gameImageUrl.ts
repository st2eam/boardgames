/** Serve plugin artwork from the static export or a standalone preview. */
export function gameImageUrl(pluginId: string, file: string): string {
  // The Next server renders the Pages base path before location is available.
  const onShelf = typeof window === "undefined"
    ? process.env.NEXT_RUNTIME === "nodejs"
    : window.location.pathname.startsWith("/boardgames");
  const base = onShelf ? "/boardgames" : "";
  return `${base}/images/game-engine/${pluginId}/${file}`;
}
