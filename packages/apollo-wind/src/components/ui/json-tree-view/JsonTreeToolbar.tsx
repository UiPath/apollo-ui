import { ChevronsDownUp, ChevronsUpDown, Filter, Search, X } from 'lucide-react';
import {
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  type RefObject,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib';
import { useIsomorphicLayoutEffect } from '@/lib/use-isomorphic-layout-effect';
import type { JsonTreeFilterOption } from './JsonTree.types';
import { JsonTreeTooltip, useMenuTooltip } from './JsonTreeTooltip';
import { JsonTreeViewProvider, type JsonTreeViewStrings, useJsonTreeViewStrings } from './strings';

// Radio values must be strings; this stands in for the "no filter" (null) state.
const ALL_FILTER_VALUE = '__all__';

/**
 * True once the row overflows with `leading`, until the row is as wide as the full version needed.
 * Waiting for that width, not just past where it switched, keeps the row from flipping back into
 * an overflow. Paused while search hides `leading`, which then takes no room to measure.
 */
function useCompactLeading(
  rowRef: RefObject<HTMLDivElement | null>,
  enabled: boolean,
  paused: boolean
): boolean {
  const [compact, setCompact] = useState(false);
  // Mirrors `compact` for the observer callback; state changes only when the decision flips.
  const state = useRef({ compact: false, fullWidth: 0, paused });

  const check = useCallback(() => {
    const row = rowRef.current;
    const current = state.current;
    if (!row || row.clientWidth === 0 || current.paused) return;
    if (!current.compact && row.scrollWidth > row.clientWidth) {
      current.compact = true;
      current.fullWidth = row.scrollWidth;
      setCompact(true);
    } else if (current.compact && row.clientWidth >= current.fullWidth) {
      current.compact = false;
      setCompact(false);
    }
  }, [rowRef]);

  useIsomorphicLayoutEffect(() => {
    const row = rowRef.current;
    if (!enabled || !row || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(check);
    observer.observe(row);
    return () => observer.disconnect();
  }, [rowRef, enabled, check]);

  // After every render too, so a switch caused by new content lands before paint.
  useIsomorphicLayoutEffect(() => {
    state.current.paused = paused;
    if (enabled) check();
  });

  return enabled && compact;
}

export interface JsonTreeToolbarLeadingProps {
  /** The row doesn't fit at full width: render the narrow version. */
  compact: boolean;
}

export interface JsonTreeToolbarProps {
  /** Current search query (controlled). */
  query: string;
  onQueryChange: (query: string) => void;
  /** Called on ArrowDown in the search field, e.g. to move focus into the tree below. */
  onSearchArrowDown?: () => void;
  searchPlaceholder?: string;
  /** Consumer-provided filter options. Omit or pass empty to hide the filter control. */
  filters?: JsonTreeFilterOption[];
  /** Id of the active filter, or null for "All". */
  activeFilterId?: string | null;
  onFilterChange?: (id: string | null) => void;
  /**
   * Shows the active filter's name (or "Filter") beside the filter icon. By default only a named
   * filter shows, while the controls have room for it beside a closed search; true always shows
   * it, false never does.
   */
  showFilterLabel?: boolean;
  /** Collapse-all toggle state. Omit `onToggleAll` to hide the control. */
  allCollapsed?: boolean;
  onToggleAll?: () => void;
  /**
   * Content rendered at the start of the row, before the flexible spacer (e.g.
   * a tab switcher). The tree controls (search / filter / collapse) stay pinned
   * to the end. Collapsed while search is open, so the field has the row's room.
   *
   * Pass a function to render a narrower version once `trailing` has shrunk as far as it can
   * and the row still doesn't fit (e.g. the tabs as a dropdown): it gets `{ compact }`.
   */
  leading?: ReactNode | ((props: JsonTreeToolbarLeadingProps) => ReactNode);
  /**
   * Content rendered at the end of the row, after the tree controls (e.g. a
   * node output mode select). Stays visible when `controlsHidden` is set.
   */
  trailing?: ReactNode;
  /**
   * Hides the search / filter / collapse controls, keeping only `leading` and `trailing`.
   * Use when a non-tree tab is active and the controls would be inert.
   */
  controlsHidden?: boolean;
  /** String overrides; see `JsonTreeViewProps.strings`. */
  strings?: Partial<JsonTreeViewStrings>;
  /** Extra classes for every tooltip panel (e.g. a z-index above a host's overlays). */
  tooltipContentClassName?: string;
  className?: string;
}

/** Leading slot + search, filter, and collapse-all controls for a `JsonTreeView`. */
/** Moves focus into the toolbar from outside it, through `JsonTreeToolbar`'s `ref`. */
export interface JsonTreeToolbarHandle {
  /** Focuses the search field when it is open, else the button that opens it. */
  focusSearch: () => void;
}

export const JsonTreeToolbar = forwardRef(function JsonTreeToolbar(
  { strings, tooltipContentClassName, ...props }: JsonTreeToolbarProps,
  ref: ForwardedRef<JsonTreeToolbarHandle>
) {
  return (
    <JsonTreeViewProvider strings={strings} tooltipContentClassName={tooltipContentClassName}>
      <JsonTreeToolbarContent {...props} handleRef={ref} />
    </JsonTreeViewProvider>
  );
});

function JsonTreeToolbarContent({
  query,
  onQueryChange,
  onSearchArrowDown,
  searchPlaceholder,
  filters,
  activeFilterId = null,
  onFilterChange,
  showFilterLabel,
  allCollapsed = false,
  onToggleAll,
  leading,
  trailing,
  controlsHidden = false,
  className,
  handleRef,
}: Omit<JsonTreeToolbarProps, 'strings' | 'tooltipContentClassName'> & {
  handleRef: ForwardedRef<JsonTreeToolbarHandle>;
}) {
  const strings = useJsonTreeViewStrings();
  const [searchOpen, setSearchOpen] = useState(false);
  const filterMenu = useMenuTooltip();
  const activeFilter = filters?.find((f) => f.id === activeFilterId);
  const resolvedSearchPlaceholder = searchPlaceholder ?? strings.searchFields;
  const filterLabel = activeFilter ? strings.filterActive(activeFilter.label) : strings.filter;
  const searchActionLabel = strings.searchFieldsAction;
  const toggleAllLabel = allCollapsed ? strings.expandAll : strings.collapseAll;
  const filterTextHidden =
    showFilterLabel === false || (showFilterLabel !== true && (searchOpen || !activeFilter));

  const hasFilter = !!filters?.length && !!onFilterChange;
  // Search, filter and collapse buttons, the search one widening to an input while open.
  const controlSlots = 1 + (hasFilter ? 1 : 0) + (onToggleAll ? 1 : 0);

  const rowRef = useRef<HTMLDivElement>(null);
  const leadingRef = useRef<HTMLDivElement>(null);
  const trailingRef = useRef<HTMLDivElement>(null);
  // Measured as search opens. `leading` hands over its room, gap included, without being squeezed
  // (a squeezed tab strip would overflow and re-measure on close); `trailing` keeps its width, so
  // the field takes the freed room.
  const [searchPins, setSearchPins] = useState<{ leading?: number; trailing?: number }>();
  const compact = useCompactLeading(rowRef, typeof leading === 'function', searchOpen);

  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(handleRef, () => ({
    focusSearch: () => (searchInputRef.current ?? searchButtonRef.current)?.focus(),
  }));
  // Closing the field unmounts it, which would drop focus to the page.
  const refocusSearchRef = useRef(false);
  useIsomorphicLayoutEffect(() => {
    if (searchOpen || !refocusSearchRef.current) return;
    refocusSearchRef.current = false;
    searchButtonRef.current?.focus();
  }, [searchOpen]);

  const openSearch = () => {
    const leadingEl = leadingRef.current;
    const next = leadingEl?.nextElementSibling;
    let leadingPin: number | undefined;
    if (leadingEl && next) {
      // From the start of `leading` to the start of what follows it, in the row's direction.
      const leadingBox = leadingEl.getBoundingClientRect();
      const nextBox = next.getBoundingClientRect();
      leadingPin =
        getComputedStyle(leadingEl).direction === 'rtl'
          ? leadingBox.right - nextBox.right
          : nextBox.left - leadingBox.left;
    }
    setSearchPins({
      leading: leadingPin,
      trailing: trailingRef.current?.getBoundingClientRect().width,
    });
    setSearchOpen(true);
  };

  const resetSearch = () => {
    onQueryChange('');
    setSearchOpen(false);
    setSearchPins(undefined);
  };

  const closeSearch = () => {
    resetSearch();
    refocusSearchRef.current = true;
  };

  // Hiding the controls takes the field with them; close it so `leading` comes back.
  useIsomorphicLayoutEffect(() => {
    if (controlsHidden && searchOpen) resetSearch();
  }, [controlsHidden, searchOpen]);

  return (
    <div ref={rowRef} className={cn('flex items-center gap-1.5', className)}>
      {leading && (
        // Never shrinks: past `trailing`'s minimum a render-function `leading` goes compact.
        // While search is open it stays laid out (its height holds the row) but hidden, and a
        // negative margin lets the controls take its place.
        <div
          ref={leadingRef}
          className={cn('flex shrink-0 items-center', searchOpen && 'invisible')}
          style={
            searchOpen && searchPins?.leading !== undefined
              ? { marginInlineEnd: -searchPins.leading }
              : undefined
          }
          aria-hidden={searchOpen || undefined}
        >
          {typeof leading === 'function' ? leading({ compact }) : leading}
        </div>
      )}
      {!controlsHidden && (
        <div
          className="flex flex-1 items-center gap-1.5"
          // Just its 20px (`4xs`) buttons and their 6px gaps. Left to its content, this minimum
          // would take in the filter label's full text, and the label could never truncate.
          style={{
            minWidth: `calc(${controlSlots - 1} * 1.625rem + ${searchOpen ? '5rem' : '1.25rem'})`,
          }}
        >
          {searchOpen ? (
            // Expanded search flexes to fill the row and shrinks with the
            // container (min-w-0) instead of taking a fixed width, so it never
            // pushes the filter / collapse controls out of a narrow panel.
            <div className="relative flex min-w-0 flex-1 items-center overflow-hidden">
              <Search
                size={12}
                className="pointer-events-none absolute left-2 text-foreground-muted"
              />
              <Input
                ref={searchInputRef}
                autoFocus
                type="text"
                variant="ghost"
                size="xs"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown' && onSearchArrowDown) {
                    e.preventDefault();
                    onSearchArrowDown();
                    return;
                  }
                  if (e.key !== 'Escape') return;
                  // Escape is a common host shortcut (e.g. the canvas deselects on it);
                  // closing the search shouldn't also trigger it.
                  e.preventDefault();
                  e.stopPropagation();
                  closeSearch();
                }}
                aria-label={resolvedSearchPlaceholder}
                placeholder={resolvedSearchPlaceholder}
                // Match the h-5 toolbar buttons so opening/closing search does
                // not change the toolbar height and shift the tree below it.
                // Inline padding to clear the leading icon / trailing clear
                // button: the `xs` variant's `px-2` outranks a `pl-*` class
                // under Tailwind v4's utility ordering, so a class would lose.
                style={{ paddingLeft: '1.75rem', paddingRight: '1.5rem' }}
                className="h-5 w-full text-foreground placeholder:text-foreground-muted focus-visible:ring-0"
              />
              <button
                type="button"
                onClick={closeSearch}
                aria-label={strings.clearSearch}
                className="absolute right-1.5 grid size-4 place-items-center text-foreground-muted transition hover:text-foreground"
              >
                <X size={12} />
              </button>
            </div>
          ) : (
            // Spacer only when the search is collapsed — it right-aligns the
            // icon controls. When expanded, the search itself fills the gap.
            <>
              <div className="flex-1" />
              <JsonTreeTooltip content={searchActionLabel} placement="top" delay>
                <Button
                  ref={searchButtonRef}
                  variant="ghost"
                  size="4xs"
                  icon
                  onClick={openSearch}
                  aria-label={searchActionLabel}
                  className="rounded text-foreground-muted hover:bg-surface-overlay hover:text-foreground"
                >
                  <Search size={12} />
                </Button>
              </JsonTreeTooltip>
            </>
          )}
          {!!filters?.length && onFilterChange && (
            <DropdownMenu open={filterMenu.menuOpen} onOpenChange={filterMenu.onMenuOpenChange}>
              {/* The active filter is a dot on the icon, and its name beside it when there's
                  room; the tooltip carries "Filter: <label>". */}
              <JsonTreeTooltip
                content={filterLabel}
                placement="top"
                delay
                hide={filterMenu.tooltipHidden}
              >
                <DropdownMenuTrigger asChild>
                  <Button
                    {...filterMenu.triggerProps}
                    variant="ghost"
                    size="4xs"
                    aria-label={filterLabel}
                    // Not an `icon` button: without its text it is the same 20px square, and it
                    // never shrinks past that.
                    className="min-w-5 shrink gap-1 rounded text-foreground-muted hover:bg-surface-overlay hover:text-foreground"
                  >
                    <span className="relative grid shrink-0 place-items-center">
                      <Filter size={12} />
                      {activeFilter && (
                        <span className="absolute -top-0.5 -right-0.5 size-1.5 rounded-full bg-primary ring-1 ring-surface" />
                      )}
                    </span>
                    {/* Truncates as the controls narrow, down to the icon alone. */}
                    <span
                      className={cn(
                        'min-w-0 max-w-28 truncate text-[11px]',
                        filterTextHidden && 'hidden'
                      )}
                    >
                      {activeFilter?.label ?? strings.filter}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
              </JsonTreeTooltip>
              <DropdownMenuContent align="end" className="w-52">
                {/* Radio semantics so the selected filter carries a menu
                    indicator (and is announced), matching the view switcher. */}
                <DropdownMenuRadioGroup
                  value={activeFilterId ?? ALL_FILTER_VALUE}
                  onValueChange={(value) =>
                    onFilterChange(value === ALL_FILTER_VALUE ? null : value)
                  }
                >
                  <DropdownMenuRadioItem
                    value={ALL_FILTER_VALUE}
                    className="text-[11px] [&>span:first-child]:text-foreground-accent"
                  >
                    {strings.filterAll}
                  </DropdownMenuRadioItem>
                  {filters.map((filter) => (
                    <DropdownMenuRadioItem
                      key={filter.id}
                      value={filter.id}
                      className="text-[11px] [&>span:first-child]:text-foreground-accent"
                    >
                      <span className="flex-1 truncate">{filter.label}</span>
                      {filter.count !== undefined && (
                        <span className="ml-3 rounded bg-surface-overlay px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-foreground-muted">
                          {filter.count}
                        </span>
                      )}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {onToggleAll && (
            <JsonTreeTooltip content={toggleAllLabel} placement="top" delay>
              <Button
                variant="ghost"
                size="4xs"
                icon
                onClick={onToggleAll}
                aria-label={toggleAllLabel}
                className="rounded text-foreground-muted hover:bg-surface-overlay hover:text-foreground"
              >
                {allCollapsed ? <ChevronsUpDown size={12} /> : <ChevronsDownUp size={12} />}
              </Button>
            </JsonTreeTooltip>
          )}
        </div>
      )}
      {trailing && (
        <>
          {/* Keeps `trailing` at the end when the controls (and their spacer) are hidden. */}
          {controlsHidden && <div className="flex-1" />}
          {/* The first thing to shrink: its content truncates before the row overflows. */}
          <div
            ref={trailingRef}
            className="flex min-w-0 items-center"
            style={
              searchPins?.trailing === undefined
                ? undefined
                : { flex: `0 1 ${searchPins.trailing}px` }
            }
          >
            {trailing}
          </div>
        </>
      )}
    </div>
  );
}
