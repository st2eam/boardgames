import { useState, useSyncExternalStore } from "react";

export type SortMode = "english" | "chinese" | "bggRank";
export const DEFAULT_SORT_MODE: SortMode = "bggRank";

interface CatalogFilters {
  searchQuery: string;
  selectedTags: Set<string>;
  selectedCategory: string | null;
  selectedPlayerCount: number | null;
  sortMode: SortMode;
  sortDir: "asc" | "desc";
}

function readFilters(search: string): CatalogFilters {
  const params = new URLSearchParams(search);
  const playerCount = parseInt(params.get("players") ?? "", 10);
  const sort = params.get("sort");
  return {
    searchQuery: params.get("q") ?? "",
    selectedTags: new Set((params.get("tag") ?? "").split(",").filter(Boolean)),
    selectedCategory: params.get("cat"),
    selectedPlayerCount: Number.isFinite(playerCount) ? playerCount : null,
    sortMode: sort === "english" || sort === "chinese" || sort === "bggRank" ? sort : DEFAULT_SORT_MODE,
    sortDir: params.get("dir") === "desc" ? "desc" : "asc",
  };
}

const defaultFilters = readFilters("");
const getServerSnapshot = () => defaultFilters;

function createFilterStore() {
  const listeners = new Set<() => void>();
  let search = "";
  let filters = defaultFilters;

  function getSnapshot() {
    const currentSearch = window.location.search;
    if (search !== currentSearch) {
      search = currentSearch;
      filters = readFilters(search);
    }
    return filters;
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    window.addEventListener("popstate", listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("popstate", listener);
    };
  }

  function updateFilters(patch: Partial<CatalogFilters>) {
    const next = { ...getSnapshot(), ...patch };
    const url = new URL(window.location.href);
    const values = {
      q: next.searchQuery.trim(),
      tag: [...next.selectedTags].join(","),
      cat: next.selectedCategory,
      players: next.selectedPlayerCount?.toString(),
      sort: next.sortMode === DEFAULT_SORT_MODE ? null : next.sortMode,
      dir: next.sortDir === "asc" ? null : next.sortDir,
    };
    for (const [key, value] of Object.entries(values)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (url.search !== search) window.history.replaceState(null, "", url);

    // Keep the input's whitespace while typing, even though the URL is trimmed.
    search = url.search;
    filters = next;
    for (const listener of listeners) listener();
  }

  return { getSnapshot, subscribe, updateFilters };
}

export function useCatalogFilters() {
  const [store] = useState(createFilterStore);
  const filters = useSyncExternalStore(store.subscribe, store.getSnapshot, getServerSnapshot);
  return { filters, updateFilters: store.updateFilters };
}
