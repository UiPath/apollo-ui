import { useLayoutEffect, useState } from 'react';

/** The widths a band row is fitted from, read off its measure row. */
export interface BandWidths {
  chips: readonly number[];
  /** The "+N more" link's width for each count of shown chips, indexed by that count. */
  more: readonly number[];
  trailing: number;
  gap: number;
  row: number;
}

/** The most chips that fit the row: all of them with no link, else the largest prefix beside its own "+N more" link, at least one. */
export const fittingCount = ({ chips, more, trailing, gap, row }: BandWidths): number => {
  const start = trailing > 0 ? trailing + gap : 0;
  const prefix = [start];
  for (const [index, chip] of chips.entries()) {
    prefix.push((prefix[index] ?? 0) + chip + (index > 0 ? gap : 0));
  }
  if ((prefix[chips.length] ?? 0) <= row) return chips.length;
  for (let count = chips.length - 1; count > 0; count--) {
    if ((prefix[count] ?? 0) + gap + (more[count] ?? 0) <= row) return count;
  }
  return 1;
};

const widthOf = (element: Element | null) =>
  element instanceof HTMLElement ? element.offsetWidth : 0;

const widthsOf = (row: HTMLElement, measure: HTMLElement): BandWidths => {
  const more: number[] = [];
  for (const link of measure.querySelectorAll<HTMLElement>(':scope > [data-more-for]')) {
    more[Number(link.dataset.moreFor)] = link.offsetWidth;
  }
  return {
    chips: [...measure.querySelectorAll(':scope > [data-band-measure-chip]')].map(widthOf),
    more,
    trailing: widthOf(measure.querySelector(':scope > [data-band-add]')),
    gap: Number.parseFloat(getComputedStyle(row).columnGap) || 0,
    row: row.clientWidth,
  };
};

const countOf = (row: HTMLElement, measure: HTMLElement): number | null => {
  const widths = widthsOf(row, measure);
  return widths.row > 0 ? fittingCount(widths) : null;
};

/** How many of a band's chips fit its row, refitted after every render and whenever the row or its measure row resizes; null until the row has a width. */
export const useBandFit = (): {
  count: number | null;
  rowRef: (element: HTMLElement | null) => void;
  measureRef: (element: HTMLElement | null) => void;
} => {
  const [count, setCount] = useState<number | null>(null);
  const [row, rowRef] = useState<HTMLElement | null>(null);
  const [measure, measureRef] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (row && measure && typeof ResizeObserver !== 'undefined') setCount(countOf(row, measure));
  });
  useLayoutEffect(() => {
    if (!row || !measure || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setCount(countOf(row, measure)));
    observer.observe(row);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [row, measure]);
  return { count, rowRef, measureRef };
};
