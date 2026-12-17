import { gameImageUrl } from "@/game-engine/ui/gameImageUrl";

// Only illustrated location windows, never the text or reward side of the contract.
const windows: Record<string, string> = {
  heighliner:"504", researchStation:"509", arrakeen:"511", spiceRefinery:"514",
};
export function locationArtwork(id: string) {
  const image = id === "tueksSietch" ? gameImageUrl("dune-imperium","tueks-sietch.png")
    : windows[id] && "/boardgames/images/tier-lists/dune-imperium/" + windows[id] + ".webp";
  if (!image) return;
  return {
    backgroundImage: 'linear-gradient(90deg, rgba(0,0,0,.25),rgba(0,0,0,.83)),url("' + image + '")',
    backgroundSize: id === "tueksSietch" ? "cover,360% auto" : "cover,385% auto",
    backgroundPosition: id === "tueksSietch" ? "center,38% 55%" : "center,10% 45%",
  };
}
