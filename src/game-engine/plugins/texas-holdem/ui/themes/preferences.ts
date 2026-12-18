import { getTheme, type ThemeId } from "./registry";

export type ThemePreferenceStore = {
  read(): Promise<string | null>;
  write(id: ThemeId): Promise<void>;
};

declare global {
  interface Window {
    holdemPreferences?: ThemePreferenceStore;
  }
}

const key = "holdem.theme.v1";
const browserStore: ThemePreferenceStore = {
  async read() { return window.localStorage.getItem(key); },
  async write(id) { window.localStorage.setItem(key, id); },
};

// The offline launcher supplies its own store because its local port changes.
// Serialize writes and ignore a delayed initial read after a manual selection.
export function preferences(store: ThemePreferenceStore) {
  let selected = false;
  let pending = Promise.resolve();
  return {
    async restore() {
      const id = await store.read().catch(() => null);
      return selected ? null : getTheme(id);
    },
    save(id: ThemeId) {
      selected = true;
      pending = pending.then(() => store.write(id)).catch(() => {
        // Private browsing or a read-only profile must not block this game.
      });
      return pending;
    },
  };
}

export function currentStore() {
  return preferences(window.holdemPreferences ?? browserStore);
}
