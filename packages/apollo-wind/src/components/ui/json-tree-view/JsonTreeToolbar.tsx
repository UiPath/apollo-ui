import { ChevronsDownUp, ChevronsUpDown, Filter, Search, X } from 'lucide-react';
import {
  type ForwardedRef,
  forwardRef,
  type ReactNode,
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

// The filter trigger drops its text once the controls' `@container` is narrower than 140px, where
// it would crowd the search and collapse buttons. Tailwind reads class names whole, so the
// breakpoint lives in the name rather than in a number.
const FILTER_LABEL_COLLAPSED = '@max-[139px]:hidden';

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
   * Shows the active filter's name (or "Filter") beside the filter icon. By default it shows
   * while the controls have room for it, beside a closed search; true always shows it, false
   * never does.
   */
  showFilterLabel?: boolean;
  /** Collapse-all toggle state. Omit `onToggleAll` to hide the control. */
  allCollapsed?: boolean;
  onToggleAll?: () => void;
  /**
   * Content rendered at the start of the row, before the flexible spacer (e.g.
   * a tab switcher). The tree controls (search / filter / collapse) stay pinned
   * to the end.
   */
  leading?: ReactNode;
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
  const filterTextClass =
    showFilterLabel === true
      ? undefined
      : showFilterLabel === false || searchOpen
        ? 'hidden'
        : FILTER_LABEL_COLLAPSED;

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

  const closeSearch = () => {
    onQueryChange('');
    setSearchOpen(false);
    refocusSearchRef.current = true;
  };

  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      {leading}
      {!controlsHidden && (
        // Its own `@container`, so the filter text follows the room the controls have beside
        // `leading`, not the toolbar's whole width.
        <div className="@container flex min-w-0 flex-1 items-center gap-1.5">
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
                  onClick={() => setSearchOpen(true)}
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
                    // Not an `icon` button: without its text it is the same 20px square.
                    className="min-w-0 shrink gap-1 rounded text-foreground-muted hover:bg-surface-overlay hover:text-foreground"
                  >
                    <span className="relative grid shrink-0 place-items-center">
                      <Filter size={12} />
                      {activeFilter && (
                        <span className="absolute -top-0.5 -right-0.5 size-1.5 rounded-full bg-primary ring-1 ring-surface" />
                      )}
                    </span>
                    <span className={cn('min-w-0 max-w-28 truncate text-[11px]', filterTextClass)}>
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
          {trailing}
        </>
      )}
    </div>
  );
}
