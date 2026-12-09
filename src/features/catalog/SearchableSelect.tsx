"use client";

import { useState, useRef, useEffect, useCallback, useId } from "react";
import { useTranslations } from "next-intl";

interface Props {
  options: string[];
  selected: Set<string>;
  onToggle: (value: string) => void;
  placeholder: string;
  accentClass?: string;
  selectedBgClass?: string;
  optionBgClass?: string;
}

export function SearchableSelect({
  options,
  selected,
  onToggle,
  placeholder,
  accentClass = "bg-accent-dark text-white",
  selectedBgClass = "bg-accent/10 text-accent-dark",
  optionBgClass = "hover:bg-stone-50",
}: Props) {
  const t = useTranslations("home");
  const optionsId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = query
    ? options.filter((o) => o.toLowerCase().includes(query.toLowerCase()))
    : options;

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) close();
    };
    document.addEventListener("pointerdown", handleClickOutside);
    return () => document.removeEventListener("pointerdown", handleClickOutside);
  }, [close, open]);

  return (
    <div
      ref={containerRef}
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open && !event.nativeEvent.isComposing) {
          event.preventDefault();
          inputRef.current?.focus();
          close();
        }
      }}
    >
      <div
        className="flex min-h-[36px] cursor-pointer flex-wrap items-center gap-1 rounded-lg border border-stone-200 bg-white px-2 py-1.5 transition-colors hover:border-stone-300 focus-within:border-stone-400 focus-within:ring-1 focus-within:ring-stone-300"
        onClick={() => {
          inputRef.current?.focus();
          setOpen(true);
        }}
      >
        {Array.from(selected).map((val) => (
          <span
            key={val}
            className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-medium ${selectedBgClass}`}
          >
            {val}
            <button
              type="button"
              aria-label={t("removeFilter", { name: val })}
              onClick={(e) => {
                e.stopPropagation();
                inputRef.current?.focus();
                onToggle(val);
              }}
              className="inline-grid size-6 cursor-pointer place-items-center text-current"
            >
              ×
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          type="search"
          aria-label={placeholder}
          aria-controls={open ? optionsId : undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={selected.size === 0 ? placeholder : ""}
          className="min-w-[60px] flex-1 border-none bg-transparent text-xs text-stone-700 outline-none placeholder:text-stone-600"
        />
        <svg
          className={`h-3.5 w-3.5 shrink-0 text-stone-400 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </div>

      {open && (
        <div id={optionsId} role="group" aria-label={placeholder} className="absolute left-0 right-0 z-50 mt-1 max-h-48 overflow-y-auto rounded-lg border border-stone-200 bg-white shadow-lg">
          {filtered.length === 0 ? (
            <p role="status" className="px-3 py-2 text-xs text-stone-600">{t("noMatchingFilters")}</p>
          ) : (
            filtered.map((opt) => {
              const isSelected = selected.has(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    onToggle(opt);
                  }}
                  className={`flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-xs font-medium transition-colors ${
                    isSelected ? selectedBgClass : `text-stone-600 ${optionBgClass}`
                  }`}
                >
                  <span
                    className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border ${
                      isSelected
                        ? `${accentClass} border-transparent`
                        : "border-stone-300 bg-white"
                    }`}
                  >
                    {isSelected && (
                      <svg className="h-2.5 w-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                      </svg>
                    )}
                  </span>
                  {opt}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
