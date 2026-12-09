'use client';

import { Search } from 'lucide-react';
import type * as React from 'react';
import { cn } from '@/lib';

export interface PickerSearchInputProps {
  value: string;
  onChange: (next: string) => void;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  placeholder?: string;
  /** Accessible name for the input. Defaults to the placeholder. */
  'aria-label'?: string;
  /**
   * Pointer to the currently active option's element id. Forwarded to
   * the input as `aria-activedescendant` so screen readers announce the
   * highlighted row even though DOM focus stays on the input.
   */
  activeDescendantId?: string;
  inputRef?: React.Ref<HTMLInputElement>;
  listboxId?: string;
  dense?: boolean;
  /**
   * Rendered to the left of the search box, on the same row. Use for an
   * inline folder picker / scope chip so it shares chrome with the search
   * field instead of sitting in a separate banner above it.
   */
  leading?: React.ReactNode;
  /**
   * Rendered to the right of the search box, on the same row. Use for
   * tiny end-aligned controls like the group-by toggle.
   */
  trailing?: React.ReactNode;
  /** Optional className forwarded to the outer wrapper for host overrides. */
  className?: string;
  'data-testid'?: string;
}

/**
 * Toolbar row above the option list: three distinct controls side by
 * side — [folder pill] [bordered search box] [group-by pills] — each
 * with its own chrome.
 *
 * This is a plain input rather than a `CommandInput`: filtering,
 * `activeIndex` and keyboard navigation all live in
 * `useModelPickerState`, so cmdk's own search and roving focus would
 * duplicate and fight them.
 */
export const PickerSearchInput: React.FC<PickerSearchInputProps> = ({
  value,
  onChange,
  onKeyDown,
  placeholder = 'Search models',
  'aria-label': ariaLabel,
  activeDescendantId,
  inputRef,
  listboxId,
  dense,
  leading,
  trailing,
  className,
  'data-testid': dataTestId,
}) => (
  <div
    className={cn(
      'flex items-center gap-2 border-b border-border bg-popover',
      // Compact density: `px-3` has the same value as `p-3`, and its twin must follow it. The
      // vertical padding loses half of what the box (with the 24px host search box) must lose, so
      // the toolbar is the host header height.
      dense
        ? 'p-2.5 px-2.5 px-control-2.5 py-[max(0px,calc(var(--spacing)*2.5_-_max(0px,44px_-_var(--apollo-header-height,44px))/2))]'
        : 'p-3 px-3 px-control-3 py-[max(0px,calc(var(--spacing)*3_-_max(0px,48px_-_var(--apollo-header-height,48px))/2))]',
      className
    )}
    data-slot="model-picker-toolbar"
  >
    {leading && <div className="flex shrink-0 items-center">{leading}</div>}
    <div
      className={cn(
        // Compact density: in a host profile the search box is the host control height,
        // 2 * 1px of border + 2 * 2px of padding + the 18px line of the input.
        'flex min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-border bg-popover px-2.5 px-control-2.5 transition-colors focus-within:border-ring',
        dense
          ? 'py-[max(0px,calc(var(--spacing)*1_-_max(0px,28px_-_var(--apollo-control-height,28px))/2))]'
          : 'py-[max(0px,calc(var(--spacing)*1.5_-_max(0px,32px_-_var(--apollo-control-height,32px))/2))]'
      )}
    >
      <Search
        aria-hidden
        // The 18px icon has no density twin (`size-4.5` is not in `main`), so the `host:` class gives
        // the host icon size in a host profile. This element takes no `className`.
        className={cn(
          'shrink-0 text-foreground-subtle',
          dense
            ? 'size-4 size-list-icon-4'
            : 'size-[18px] host:size-[min(18px,var(--apollo-icon-size,18px))]'
        )}
      />
      <input
        aria-activedescendant={activeDescendantId}
        aria-autocomplete="list"
        aria-controls={listboxId}
        aria-expanded
        aria-label={ariaLabel ?? placeholder}
        className={cn(
          'min-w-0 flex-1 bg-transparent text-foreground outline-none! placeholder:text-foreground-subtle',
          // The `host:` line height is the host control line height in a host profile, and the
          // line height of `text-sm` without one. This element takes no `className`.
          dense
            ? 'text-xs'
            : 'text-sm host:leading-[var(--apollo-control-line-height,var(--text-sm--line-height))]'
        )}
        data-testid={dataTestId}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        ref={inputRef}
        role="combobox"
        value={value}
      />
    </div>
    {trailing && <div className="flex shrink-0 items-center">{trailing}</div>}
  </div>
);
