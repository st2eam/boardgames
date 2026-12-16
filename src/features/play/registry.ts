import type { PluginPlayModule } from "@/game-engine/ui";
import { GoTableWithTutor } from "./GoTableWithTutor";
import { dunePlayModule } from "@/game-engine/plugins/dune-imperium";
import { createDeepSeekDuneSeat } from "./ai/DeepSeekDuneSeat";
import { loveLetterPlayModule } from "@/game-engine/plugins/love-letter";
import { texasHoldemPlayModule } from "@/game-engine/plugins/texas-holdem";
import { sixNimmtPlayModule } from "@/game-engine/plugins/six-nimmt";
import { goPlayModule } from "@/game-engine/plugins/go";
import { caboPlayModule } from "@/game-engine/plugins/cabo";
import { unoPlayModule } from "@/game-engine/plugins/uno";
import { trioPlayModule } from "@/game-engine/plugins/trio";
import { rummikubPlayModule } from "@/game-engine/plugins/rummikub";
import { superMegaLuckyBoxPlayModule } from "@/game-engine/plugins/super-mega-lucky-box";
import type { AiSeat } from "@/game-engine/ai";
import { createDeepSeekLoveLetterSeat } from "./ai/DeepSeekLoveLetterSeat";
import { createDeepSeekTexasHoldemSeat } from "./ai/DeepSeekTexasHoldemSeat";
import { createDeepSeekSixNimmtSeat } from "./ai/DeepSeekSixNimmtSeat";
import { createDeepSeekGoSeat } from "./ai/DeepSeekGoSeat";
import { createDeepSeekCaboSeat } from "./ai/DeepSeekCaboSeat";
import { createDeepSeekUnoSeat } from "./ai/DeepSeekUnoSeat";
import { createDeepSeekTrioSeat } from "./ai/DeepSeekTrioSeat";
import { createDeepSeekRummikubSeat } from "./ai/DeepSeekRummikubSeat";
import { createDeepSeekSmlbSeat } from "./ai/DeepSeekSmlbSeat";

type SeatFactory = (
  id: string,
  apiKey: string,
  locale?: string,
  /** Content slug for `/data/rules/<slug>.json` (may differ from pluginId). */
  slug?: string,
) => AiSeat;

interface PlayRegistration {
  playModule: PluginPlayModule;
  createModelSeat?: SeatFactory;
}

// The site supplies model access and optional integrations. The engine owns play.
export const playModules: readonly PlayRegistration[] = [
  { playModule: dunePlayModule, createModelSeat: createDeepSeekDuneSeat },
  { playModule: loveLetterPlayModule, createModelSeat: createDeepSeekLoveLetterSeat },
  { playModule: texasHoldemPlayModule, createModelSeat: createDeepSeekTexasHoldemSeat },
  { playModule: sixNimmtPlayModule, createModelSeat: createDeepSeekSixNimmtSeat },
  { playModule: { ...goPlayModule, Table: GoTableWithTutor }, createModelSeat: createDeepSeekGoSeat },
  { playModule: caboPlayModule, createModelSeat: createDeepSeekCaboSeat },
  { playModule: unoPlayModule, createModelSeat: createDeepSeekUnoSeat },
  { playModule: trioPlayModule, createModelSeat: createDeepSeekTrioSeat },
  { playModule: rummikubPlayModule, createModelSeat: createDeepSeekRummikubSeat },
  { playModule: superMegaLuckyBoxPlayModule, createModelSeat: createDeepSeekSmlbSeat },
];

export function getPlayModule(pluginId: string): PlayRegistration {
  const entry = playModules.find(({ playModule }) => playModule.id === pluginId);
  if (!entry) throw new Error(`Unknown Game Engine plugin "${pluginId}"`);
  return entry;
}
