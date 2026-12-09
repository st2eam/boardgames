import type { MouseEventHandler, ReactNode } from "react";
import type { RankingLocale } from "@/types/rankings";

export interface TutorialLesson {
  id: string;
  title: string;
  body: ReactNode;
}

const text = {
  zh: { directory: "课时目录", pagination: "课时翻页", previous: "上一课", next: "下一课" },
  en: { directory: "Lessons", pagination: "Lesson navigation", previous: "Previous lesson", next: "Next lesson" },
};

const focus = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary";

export function TutorialLessonReader({ locale, lesson, levelLessons, index, total, previous, next, onFollow }: {
  locale: RankingLocale;
  lesson: TutorialLesson;
  levelLessons: TutorialLesson[];
  index: number;
  total: number;
  previous?: TutorialLesson;
  next?: TutorialLesson;
  onFollow: MouseEventHandler<HTMLAnchorElement>;
}) {
  const copy = text[locale];
  const progress = <span className="text-sm tabular-nums text-primary">{index + 1} / {total}</span>;
  const links = (
    <ul className="space-y-1">
      {levelLessons.map((item) => (
        <li key={item.id}>
          <a
            href={`#${item.id}`}
            aria-current={item.id === lesson.id ? "step" : undefined}
            onClick={onFollow}
            className={`flex min-h-11 items-center rounded-lg border border-transparent px-3 py-2 text-sm leading-snug text-primary hover:bg-primary-light aria-[current=step]:border-accent-dark aria-[current=step]:bg-accent-light aria-[current=step]:font-semibold aria-[current=step]:text-primary-dark ${focus}`}
          >
            {item.title}
          </a>
        </li>
      ))}
    </ul>
  );

  const pageLink = (item: TutorialLesson, label: string, forward: boolean) => (
    <a
      href={`#${item.id}`}
      onClick={onFollow}
      className={`flex min-h-12 flex-col justify-center gap-1 rounded-lg border px-3 py-2 text-primary-dark ${focus} ${forward
        ? "border-accent-dark bg-accent-light hover:bg-primary-light sm:col-start-2 sm:text-right"
        : "border-border hover:bg-primary-light"}`}
    >
      <span className="text-sm font-semibold">{label}</span>
      <span className="text-sm leading-snug text-primary">{item.title}</span>
    </a>
  );

  return (
    <div className="min-w-0 lg:grid lg:grid-cols-[minmax(0,1fr)_14rem] lg:gap-10">
      <details key={lesson.id} className="group sticky top-16 z-10 mb-4 rounded-xl border border-border bg-surface lg:hidden">
        <summary className={`flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-xl px-4 text-sm font-semibold text-primary-dark [&::-webkit-details-marker]:hidden ${focus}`}>
          <span className="mr-auto">{copy.directory}</span>
          {progress}
          <span aria-hidden="true" className="mb-1 size-2 rotate-45 border-r border-b border-current group-open:mt-2 group-open:rotate-225" />
        </summary>
        <nav aria-label={copy.directory} className="max-h-[min(50dvh,22rem)] overflow-y-auto overscroll-contain border-t border-border p-2">
          {links}
        </nav>
      </details>

      <article
        aria-labelledby={lesson.id}
        tabIndex={-1}
        className="min-w-0 max-w-[70ch] rounded-2xl border border-border bg-white px-5 py-6 focus-visible:outline-2 focus-visible:outline-primary sm:px-8 sm:py-8 [&_h4]:scroll-mt-36 [&_h4]:text-xl [&_h4:first-child]:mt-0 [&_h5]:mt-5 [&_h5]:mb-2 [&_p]:mb-4 [&_p]:leading-[1.8] lg:[&_h4]:scroll-mt-40"
      >
        {lesson.body}
        {(previous || next) && (
          <nav aria-label={copy.pagination} className="mt-8 grid gap-2 border-t border-border pt-4 sm:grid-cols-2 sm:gap-3">
            {previous && pageLink(previous, copy.previous, false)}
            {next && pageLink(next, copy.next, true)}
          </nav>
        )}
      </article>

      <aside className="hidden lg:block">
        <nav aria-label={copy.directory} className="sticky top-36 max-h-[calc(100dvh-10rem)] overflow-y-auto rounded-xl border border-border bg-white p-3">
          <div className="mb-2 flex items-center justify-between gap-2 px-2">
            <p className="text-sm font-semibold text-primary-dark">{copy.directory}</p>
            {progress}
          </div>
          {links}
        </nav>
      </aside>
    </div>
  );
}
