"use client";

import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { PlayPresentationContext, type PlayPresentationProviderProps } from "@/game-engine/ui";
import { allThemes, artStyle, artUrl, defaultTheme, displayName, seatLabel, type Theme, type ThemeId } from "./registry";
import { currentStore } from "./preferences";
import { LobbySeatBadge, ThemeMark } from "./Portrait";
import "./themes.css";

const ThemeContext = createContext({ theme: defaultTheme, ready: true });

export function useTableTheme() {
  return useContext(ThemeContext);
}

async function preload(theme: Theme, priority: "high" | "low") {
  await Promise.all(Object.entries(theme.art).map(([role, file]) => {
    const image = new Image();
    image.fetchPriority = role === "scene" ? priority : "low";
    image.src = artUrl(file);
    return image.decode();
  }));
}

function Preview({ theme, zh }: { theme: Theme; zh: boolean }) {
  return (
    <div className="holdem-preview">
      <ThemeMark theme={theme} />
      <strong>{theme.title[zh ? 0 : 1]}</strong>
    </div>
  );
}

export function ThemeProvider({ locale, children }: PlayPresentationProviderProps) {
  const zh = locale === "zh";
  const [theme, select] = useState(defaultTheme);
  const [ready, setReady] = useState<Partial<Record<ThemeId, boolean>>>({});
  const dialog = useRef<HTMLDialogElement>(null);
  const store = useRef<ReturnType<typeof currentStore> | null>(null);
  const title = useId();
  const settingsLabel = zh ? "牌桌主题" : "Table theme";
  const loaded = !Object.keys(theme.art).length || !!ready[theme.id];

  useEffect(() => {
    const preferences = store.current = currentStore();
    const controller = new AbortController();
    const { signal } = controller;
    void preferences.restore().then((saved) => {
      if (signal.aborted) return;
      if (saved) select(saved);
      // Decode in the background. A late completion never selects a theme.
      for (const item of allThemes) {
        if (!Object.keys(item.art).length) continue;
        const load = () => {
          void preload(item, item === saved ? "high" : "low").then(() => {
            if (!signal.aborted) setReady((prev) => ({ ...prev, [item.id]: true }));
          }).catch(() => {
            window.addEventListener("online", load, { once: true, signal });
          });
        };
        load();
      }
    });
    return () => controller.abort();
  }, []);

  const nameOf = (id: string, original: string, seat: number) => displayName(theme, zh, id, original, seat);
  return (
    <ThemeContext.Provider value={{ theme, ready: loaded }}>
      <PlayPresentationContext.Provider value={{
        LobbySeatBadge,
        nameOf,
        logNameOf: (id, original, index) => seatLabel(index) + " " + nameOf(id, original, index),
        settings: (
          <button type="button" className="holdem-settings" data-testid="holdem-settings"
            aria-label={settingsLabel} title={settingsLabel} aria-haspopup="dialog"
            onClick={() => {
              dialog.current?.showModal();
              dialog.current?.querySelector<HTMLInputElement>(":checked")?.focus();
            }}>
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M3 7h4m4 0h10M3 17h10m4 0h4" />
              <circle cx="9" cy="7" r="2.5" /><circle cx="15" cy="17" r="2.5" />
            </svg>
            <span>{zh ? "主题" : "Theme"}</span>
          </button>
        ),
        banner: <Preview theme={theme} zh={zh} />,
      }}>
        <div data-holdem-theme={theme.id} data-art-ready={loaded}
          style={loaded ? artStyle(theme) : undefined}>
          {children}
          <dialog ref={dialog} aria-labelledby={title} className="holdem-themes" closedby="any"
            onClick={(event) => {
              if (event.target === dialog.current) dialog.current?.close();
            }}>
            <div>
              <header>
                <h2 id={title}>{settingsLabel}</h2>
                <button type="button" aria-label={zh ? "关闭" : "Close"} onClick={() => dialog.current?.close()}>
                  <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </button>
              </header>
              <fieldset aria-labelledby={title}>
                {allThemes.map((item) => (
                  <label key={item.id} data-holdem-choice={item.id} style={ready[item.id] ? artStyle(item) : undefined}>
                    <input type="radio" name={title} value={item.id} checked={theme === item}
                      aria-label={item.title[zh ? 0 : 1]} data-testid={"theme-" + item.id}
                      onChange={() => {
                        select(item);
                        void store.current?.save(item.id);
                      }} />
                    <Preview theme={item} zh={zh} />
                    <span>{item.detail[zh ? 0 : 1]}</span>
                  </label>
                ))}
              </fieldset>
              <p>{zh ? "仅对你生效。已有牌谱保留当时的昵称。" :
                "Only your view changes. Earlier actions keep their original names."}</p>
            </div>
          </dialog>
        </div>
      </PlayPresentationContext.Provider>
    </ThemeContext.Provider>
  );
}
