import type { RankingEntry, RankingLocale } from "@/types/rankings";
import { rankingCopy } from "./copy";

export function RankingCardEffects({ entry, locale }: { entry: RankingEntry; locale: RankingLocale }) {
  const copy = rankingCopy[locale];
  const details = entry.details;
  if (!details) return null;

  const reveal = [details.persuasion && `+${details.persuasion} ${copy.cost}`, details.swords && `+${details.swords} ${copy.swords}`]
    .filter(Boolean).join(" · ");
  const revealEffect = details.effects.find(({ timing }) => timing === "reveal");
  const otherEffects = details.effects.filter(({ timing }) => timing !== "reveal");

  return (
    <div className="mt-3 space-y-3 text-sm leading-relaxed">
      <dl className="space-y-1.5 rounded-lg bg-primary-light px-3 py-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <dt className="font-bold">{copy.purchase}</dt>
          <dd className="tabular-nums">{entry.cost === undefined ? copy.noCost : `${entry.cost} ${copy.cost}`}</dd>
        </div>
        {!!details.factions?.length && (
          <div>
            <dt className="mr-2 inline font-bold">{copy.factions}</dt>
            <dd className="inline">{details.factions.map((faction) => copy.icons[faction]).join(" · ")}</dd>
          </div>
        )}
        {entry.cost !== undefined && (
          <div>
            <dt className="mr-2 inline font-bold">{copy.access}</dt>
            <dd className="inline">{details.access?.map((icon) => copy.icons[icon]).join(" · ") || copy.noAccess}</dd>
          </div>
        )}
      </dl>
      <dl className="divide-y divide-border/70">
        {otherEffects.map(({ timing, [locale]: text }) => (
          <div key={timing} className="py-2 first:pt-0">
            <dt className="font-bold">{copy.timings[timing]}</dt>
            <dd className="text-stone-700">{text}</dd>
          </div>
        ))}
        {(reveal || revealEffect) && (
          <div className="py-2 first:pt-0">
            <dt className="font-bold">{copy.timings.reveal}</dt>
            {reveal && <dd className="font-semibold tabular-nums text-primary">{reveal}</dd>}
            {revealEffect && <dd className="text-stone-700">{revealEffect[locale]}</dd>}
          </div>
        )}
      </dl>
    </div>
  );
}
