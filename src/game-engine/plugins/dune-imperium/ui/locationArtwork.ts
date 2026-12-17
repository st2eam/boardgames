import { gameImageUrl } from "@/game-engine/ui/gameImageUrl";

// Original dimensions followed by the illustration window in source pixels.
// Keep the printed costs out of the live board. They can change during play.
type Artwork = [file: string, width: number, height: number, left: number, top: number, cropWidth: number, cropHeight: number];

const artwork: Record<string, Artwork> = {
  acceptContract: ["locations/accept-contract.webp", 1570, 1064, 294, 461, 581, 454],
  arrakeen: ["locations/arrakeen.webp", 1524, 1230, 350, 331, 473, 454],
  assemblyHall: ["locations/assembly-hall.webp", 1678, 1244, 300, 264, 614, 557],
  deepDesert: ["locations/deep-desert.webp", 1642, 932, 273, 349, 433, 461],
  deliverSupplies: ["locations/deliver-supplies.webp", 1332, 1008, 261, 431, 499, 385],
  desertTactics: ["locations/desert-tactics.webp", 1332, 1088, 238, 278, 448, 442],
  dutifulService: ["locations/dutiful-service.webp", 1332, 1004, 210, 368, 516, 476],
  espionage: ["locations/espionage.webp", 1332, 1088, 221, 278, 533, 431],
  fremkit: ["locations/fremkit.webp", 1332, 1008, 261, 385, 459, 459],
  gatherSupport: ["locations/gather-support.webp", 1906, 1174, 316, 527, 616, 552],
  haggaBasin: ["locations/hagga-basin.webp", 1642, 920, 308, 337, 420, 348],
  heighliner: ["locations/heighliner.webp", 1332, 1086, 333, 230, 455, 346],
  highCouncil: ["locations/high-council.webp", 2312, 790, 177, 138, 354, 335],
  imperialBasin: ["locations/imperial-basin.webp", 1566, 1222, 273, 367, 413, 420],
  imperialPrivilege: ["locations/imperial-privilege.webp", 2204, 1208, 300, 638, 638, 469],
  researchStation: ["locations/research-station.webp", 1746, 1310, 401, 416, 476, 409],
  sardaukar: ["locations/sardaukar.webp", 1334, 1090, 233, 272, 517, 443],
  secrets: ["locations/secrets.webp", 1332, 1008, 198, 391, 538, 436],
  shipping: ["locations/shipping.webp", 1584, 1296, 310, 436, 546, 525],
  sietchTabr: ["locations/sietch-tabr.webp", 1604, 1080, 259, 491, 450, 334],
  spiceRefinery: ["locations/spice-refinery.webp", 2134, 1494, 872, 599, 454, 463],
  swordmaster: ["locations/swordmaster.webp", 2120, 1184, 893, 460, 595, 541],
  tueksSietch: ["tueks-sietch.png", 1920, 1080, 631, 479, 292, 205],
};

export function locationArtwork(id: string) {
  const [file, width, height, left, top, cropWidth, cropHeight] = artwork[id];
  const src = gameImageUrl("dune-imperium", file);
  return {
    src, width, height,
    windowStyle: {
      aspectRatio: `${cropWidth} / ${cropHeight}`,
      backgroundImage: `url("${src}")`,
      backgroundSize: `${100 * width / cropWidth}% auto`,
      // CSS positions a background relative to the space left after sizing it.
      backgroundPosition: `${100 * left / (width - cropWidth)}% ${100 * top / (height - cropHeight)}%`,
    },
  };
}
