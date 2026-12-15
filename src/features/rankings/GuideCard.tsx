import Image from "next/image";
import type { RankingEntry, RankingLocale } from "@/types/rankings";
import { label } from "./guides";

const colors: Record<string, string> = {
  predator: "#98462b", bear: "#795635", herbivore: "#54702c", primate: "#945b17",
  reptile: "#206852", bird: "#386392", sea: "#156978", Petting: "#804a6b",
  animals: "#286359", sponsors: "#86492d", projects: "#37597c", baseProjects: "#254d70",
  finals: "#715277", maps: "#496433", actions: "#855818", bonus: "#4c6854",
  brown: "#805639", pink: "#9a425f", teal: "#166466", yellow: "#8a601c", white: "#53636b",
};

const symbols: Record<string, string> = {
  bird: "M5 46Q28 46 39 29Q46 12 58 14Q67 14 71 21L83 25L70 29Q62 55 34 51L17 59L24 49Z M28 44Q43 41 51 30 M59 21h1",
  sea: "M10 18L27 28Q55 3 79 32Q56 60 27 36L10 46Z M54 19Q43 32 54 45 M63 29h1 M27 28L27 36",
  sponsors: "M12 51H76 M19 51V29H69V51 M12 29L20 12H68L76 29Z M38 51V37H50V51 M30 12L26 29 M58 12L62 29 M44 12V29",
  actions: "M12 21H72L60 9 M72 21L60 33 M76 43H16L28 31 M16 43L28 55",
  maps: "M8 16L32 8L56 16L80 8V48L56 56L32 48L8 56Z M32 8V48 M56 16V56",
  award: "M33 36L25 56L37 52L42 59L47 41 M52 38L63 56L52 53L47 59L43 48 M61 24A17 17 0 1 1 27 24A17 17 0 1 1 61 24 M36 24L42 30L53 18",
  leaf: "M19 54L59 20 M27 47C7 11 48 17 69 8C67 31 60 55 27 47Z M38 37L39 25 M45 32H56",
  predator: "M21 8L36 16Q44 14 52 16L67 8L65 32Q64 49 44 57Q24 49 23 32Z M31 30L36 33 M57 30L52 33 M40 42L44 45L48 42Z M44 45V50 M44 17V24 M36 17L38 22 M52 17L50 22",
  bear: "M24 24C8 13 26 1 33 15 M55 15C62 1 80 13 64 24 M23 29C27 9 61 9 65 29Q74 54 44 54Q14 54 23 29Z M32 30h1 M55 30h1 M33 46Q44 25 55 46 M41 39L44 42L47 39Z",
  herbivore: "M34 23Q44 18 54 23L53 40L48 54H40L35 40Z M34 25Q21 16 15 22Q21 32 34 31 M54 25Q67 16 73 22Q67 32 54 31 M38 21Q26 13 29 4 M50 21Q62 13 59 4 M31 15L21 10 M57 15L67 10 M39 35h1 M48 35h1 M42 48H46",
  primate: "M24 25C5 20 9 44 25 40 M64 25C83 20 79 44 63 40 M44 9C13 9 16 55 44 55C72 55 75 9 44 9Z M44 25C29 10 23 36 34 39Q31 51 44 51Q57 51 54 39C65 36 59 10 44 25Z M37 30h1 M50 30h1 M40 42Q44 45 48 42",
  reptile: "M11 40Q12 12 38 12Q60 12 64 36Q70 20 77 28Q85 43 63 43H12Z M18 43V51H24L28 43 M49 43L54 51H60V43 M28 28L38 22L48 28L46 39H30Z M28 28L17 24 M48 28L58 24 M38 22V12 M73 32h1",
  Petting: "M35 24C13 3 33 -5 41 22H47C55 -5 75 3 53 24Q79 53 44 54Q9 53 35 24Z M36 36h1 M51 36h1 M41 42L44 45L47 42 M32 44L19 42 M56 44L69 42",
  paw: "M24 46Q23 39 37 29Q44 24 51 29Q65 39 64 46Q62 56 51 52Q44 49 37 52Q27 56 24 46Z M14 26a5 7 0 1 0 10 0a5 7 0 1 0-10 0 M29 15a5 8 0 1 0 10 0a5 8 0 1 0-10 0 M49 15a5 8 0 1 0 10 0a5 8 0 1 0-10 0 M64 26a5 7 0 1 0 10 0a5 7 0 1 0-10 0",
};

interface Props {
  entry: RankingEntry;
  locale: RankingLocale;
  category: string;
  imageSrc: string;
  large?: boolean;
}

export function GuideCard({ entry, locale, category, imageSrc, large }: Props) {
  const text = entry[locale];
  const kind = entry.tags?.animal?.[0] ?? category;
  const color = colors[entry.tags?.color?.[0] ?? kind] ?? "#46574d";
  const [primary, , points] = text.stats?.split(" · ") ?? [];
  const caption = category === "animals" && points
    ? `${primary} · ${points.split(" +")[0]}`
    : primary;
  const symbol = category === "birds" ? "bird" : category === "animals" ? (symbols[kind] ? kind : "paw")
    : ["bonus", "finals"].includes(category) ? "award" : category;
  const heading = category === "birds" ? label(entry.boxes?.[0] ?? category, locale) : label(kind, locale);
  return (
    <span
      aria-hidden={!large}
      className={`flex w-full flex-col overflow-hidden rounded-md border bg-[#fffdf5] text-center leading-tight ${large ? "mx-auto mb-3 max-w-64 text-sm" : "h-full text-[0.6875rem]"}`}
      style={{ borderColor: color }}
    >
      <span className="flex justify-between gap-1 px-1.5 py-1 font-semibold text-white" style={{ backgroundColor: color }}>
        <span className="truncate">{heading}</span>
        <span className="shrink-0">{/^\d+$/.test(entry.id) ? entry.id : ""}</span>
      </span>
      <span style={{ backgroundColor: entry.plate ? "#f7f5ed" : `${color}12` }} className={`relative block min-h-0 ${large ? "h-28 landscape:max-h-[20dvh]" : "flex-1"}`}>
        {entry.plate ? (
          <Image src={imageSrc} alt="" unoptimized fill className="object-contain p-1" />
        ) : (
          <svg viewBox="0 0 88 64" aria-hidden="true" className="absolute inset-0 m-auto h-4/5 w-4/5" fill={`${color}13`} stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d={symbols[symbol] ?? symbols.leaf} />
          </svg>
        )}
      </span>
      <span className={large ? "space-y-1 px-2 py-2" : "px-1 py-1"}>
        {large && <strong className="block">{text.name}</strong>}
        <span className={large ? "block font-bold" : "block truncate font-bold"} style={{ color }}>{large ? text.stats : caption}</span>
        <span className={large ? "block" : "mt-0.5 line-clamp-2 h-[2.5em] break-words"}>{text.ability}</span>
      </span>
    </span>
  );
}
