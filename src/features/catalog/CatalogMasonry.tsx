"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

export function CatalogMasonry({ children }: { children: ReactNode }) {
  const gridRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid || typeof ResizeObserver === "undefined") return;

    const cards = Array.from(grid.children) as HTMLElement[];

    function layout() {
      if (!grid) return;

      const style = getComputedStyle(grid);
      const columnWidths = style.gridTemplateColumns.split(" ").map(Number.parseFloat);
      const spacing = Number.parseFloat(style.columnGap);
      const columnCount = columnWidths.length;

      if (columnCount === 1) {
        grid.style.removeProperty("height");
        for (const card of cards) {
          card.style.removeProperty("position");
          card.style.removeProperty("grid-column");
          card.style.removeProperty("inset-inline-start");
          card.style.removeProperty("top");
          card.style.removeProperty("width");
        }
        return;
      }

      const columnOffsets = columnWidths.map((_, index) =>
        columnWidths.slice(0, index).reduce((offset, width) => offset + width + spacing, 0)
      );
      const spans = cards.map((card) => columnCount === 4 && card.hasAttribute("data-wide") ? 2 : 1);

      // Set widths first so titles, tags and expanded families wrap before we measure.
      cards.forEach((card, index) => {
        const span = spans[index];
        const width = span === 2 ? columnWidths[0] + spacing + columnWidths[1] : columnWidths[0];
        card.style.width = `${width}px`;
      });
      const heights = cards.map((card) => card.offsetHeight);

      const columnBottoms = columnWidths.map(() => 0);
      let previousTop = 0;
      let previousColumn = 0;

      cards.forEach((card, index) => {
        const span = spans[index];
        let column = 0;
        let top = Infinity;

        for (let start = 0; start <= columnCount - span; start++) {
          const availableTop = Math.max(...columnBottoms.slice(start, start + span));
          // Keep reading and keyboard order aligned, including left-to-right ties.
          const candidate = Math.max(availableTop, previousTop + (start < previousColumn ? 1 : 0));
          if (candidate < top) {
            top = candidate;
            column = start;
          }
        }

        card.style.position = "absolute";
        card.style.gridColumn = "auto";
        card.style.insetInlineStart = `${columnOffsets[column]}px`;
        card.style.top = `${top}px`;
        columnBottoms.fill(top + heights[index] + spacing, column, column + span);
        previousTop = top;
        previousColumn = column;
      });

      grid.style.height = `${Math.max(...columnBottoms) - spacing}px`;
    }

    layout();
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(layout);
    });
    observer.observe(grid);
    cards.forEach((card) => observer.observe(card));
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [children]);

  return (
    <div ref={gridRef} className="relative grid grid-cols-1 items-start gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
      {children}
    </div>
  );
}
