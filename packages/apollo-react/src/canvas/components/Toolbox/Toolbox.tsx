import { useNavigationStack } from '@uipath/apollo-react/canvas/hooks';
import { Column } from '@uipath/apollo-react/canvas/layouts';
import { CanvasIcon, cx } from '@uipath/apollo-react/canvas/utils';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useListRef } from 'react-window';
import { useSafeLingui } from '../../../i18n';
import {
  TOOLBOX_GAP,
  TOOLBOX_HEIGHT,
  TOOLBOX_HEIGHT_CSS,
  TOOLBOX_PADDING_X,
  TOOLBOX_PADDING_Y,
  TOOLBOX_WIDTH_CSS,
} from '../../constants';
import { Header, type HeadingLevel } from './Header';
import {
  isSelectableRenderItem,
  type ListItem,
  ListView,
  type ListViewHandle,
  type RenderItem,
  ROW_HEIGHT_ITEM,
  TOOLBOX_LISTBOX_ID,
} from './ListView';
import { QuickActionsRow, type ToolboxQuickAction } from './QuickActionsRow';
import { SearchBox, type SearchBoxScope } from './SearchBox';

type AnimationDirection = 'forward' | 'back';

// Drilling into a category enters from the right; going back enters from the
// left. The class is removed once the transition window elapses, and adding it
// back is what replays the animation.
//
// Known limitation: two navigations in the same direction inside that window
// leave the class mounted, so `isTransitioning` never flips and the second list
// appears without replaying the slide. Forcing a replay would mean keying the
// animated wrapper per navigation, which remounts the virtualized list and
// discards its scroll state, so the momentary missed slide is the better trade.
const ENTER_ANIMATION_CLASS: Record<AnimationDirection, string> = {
  forward: 'animate-slide-in-from-right',
  back: 'animate-slide-in-from-left',
};

// Keep in sync with the animation duration of `animate-slide-in-from-*`
// (apollo-wind's tailwind.utilities.css): the class is removed once this
// elapses, so a shorter value would cut the slide off mid-flight.
const TRANSITION_DURATION = 150;
const SEARCH_BAR_INDEX = -1;
// Long enough to wait out a typing burst, so only the settled result is announced.
const SEARCH_ANNOUNCEMENT_DELAY = 500;

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const NAV_ITEM = '[data-toolbox-nav-item]';

const UNAVAILABLE =
  '[hidden], [inert], [aria-hidden="true"], [aria-disabled="true"], fieldset:disabled';

const canTakeArrowFocus = (element: HTMLElement, container: HTMLElement): boolean => {
  const unavailable = element.closest(UNAVAILABLE);
  if (unavailable && container.contains(unavailable)) return false;
  if ((element as HTMLButtonElement).disabled) return false;
  // jsdom has no checkVisibility; browsers use it to skip what CSS hides. Chromium before 121
  // knows only the old name for the visibility option, so both are passed.
  return (
    typeof element.checkVisibility !== 'function' ||
    element.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true })
  );
};

/** Whether `element` can take focus at all: a native control, or anything with a tab index. */
const takesFocus = (element: HTMLElement): boolean =>
  element.hasAttribute('tabindex') || element.matches(FOCUSABLE);

/**
 * What ArrowUp and ArrowDown stop on in the details, in document order: the focusable elements
 * the view marked with `TOOLBOX_NAV_ITEM_PROPS`, or, in a view that marks none, its Tab stops.
 */
const navTargetsIn = (container: HTMLElement | null): HTMLElement[] => {
  if (!container) return [];
  const marked = Array.from(container.querySelectorAll<HTMLElement>(NAV_ITEM));
  const candidates = marked.length
    ? marked.filter(takesFocus)
    : Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (element) => element.tabIndex >= 0
      );
  return candidates.filter((element) => canTakeArrowFocus(element, container));
};

const INPUTS_WITHOUT_ARROW_KEYS = new Set(['button', 'checkbox', 'submit', 'reset', 'color']);

/** Whether `element` uses the arrow keys itself: to move a caret, or to change a slider or radio group. */
const usesArrowKeys = (element: HTMLElement): boolean =>
  element.isContentEditable ||
  element instanceof HTMLTextAreaElement ||
  element instanceof HTMLSelectElement ||
  (element instanceof HTMLInputElement && !INPUTS_WITHOUT_ARROW_KEYS.has(element.type));

/**
 * BFS for item by id.
 */
function findItemById<T>(items: ListItem<T>[], id: string): ListItem<T> | null {
  const queue: ListItem<T>[] = [...items];
  const visited = new Set<string>(items.map((item) => item.id));
  let qIndex = 0;

  while (qIndex < queue.length) {
    // biome-ignore lint/style/noNonNullAssertion: Just checked index bounds above.
    const item = queue[qIndex++]!;

    if (item.id === id) {
      return item;
    }

    if (!item.children || typeof item.children === 'function') {
      continue;
    }

    for (const child of item.children) {
      if (!visited.has(child.id)) {
        visited.add(child.id);
        queue.push(child);
      }
    }
  }

  return null;
}

/**
 * Re-resolves a drilled route in a refreshed tree. Each category is looked up
 * inside the refreshed one above it, so a category listed under several parents
 * stays on the route taken. From the first category that cannot be resolved
 * down, the stored one is kept and `children` is left out, so its level keeps
 * its stale items.
 */
function refreshRoute<T>(
  rootItems: ListItem<T>[],
  route: { item: ListItem<T>; enteredFrom: ListItem<T>[] }[]
): { item: ListItem<T>; children?: ListItem<T>[] }[] {
  let scope: ListItem<T>[] | undefined = rootItems;
  return route.map(({ item: stored, enteredFrom }) => {
    // A category picked from its level's own list stays a direct child, so a
    // deeper copy is never taken for it. One opened from search results or
    // `initialCategoryId` may sit deeper and takes the nearest match under its
    // parent: a search result carries no route to follow.
    const wasDirectChild = enteredFrom.some((sibling) => sibling.id === stored.id);
    const item =
      scope &&
      (wasDirectChild
        ? scope.find((candidate) => candidate.id === stored.id)
        : findItemById(scope, stored.id));
    if (!item) {
      scope = undefined;
      return { item: stored };
    }
    scope = item.children && typeof item.children !== 'function' ? item.children : undefined;
    return { item, children: scope };
  });
}

/**
 * Render-prop signature for `renderEmptyState`. The `ctx` bag carries
 * caller-relevant state — currently the category the user has drilled into
 * (or `undefined` at the root level). The renderer is only invoked when the
 * user is *not* searching; search-empty states fall back to the built-in UI.
 * Kept as an object so future fields can be added without breaking call sites.
 */
export type ToolboxEmptyStateRenderer<T = any> = (ctx: {
  currentCategory?: ListItem<T>;
}) => React.ReactElement | null;

export type ToolboxBelowSearchRenderer<T = unknown> = (ctx: {
  /** The text in the search field; empty when no search is active. */
  query: string;
  /** True while the search field holds a query. */
  isSearching: boolean;
  /** The category the user has drilled into; undefined at the root. */
  currentCategory?: ListItem<T>;
  /**
   * The categories drilled into, from the root down to `currentCategory`
   * inclusive; empty at the root. A category listed under several parents
   * keeps the route the user took.
   */
  categoryPath: ListItem<T>[];
}) => React.ReactNode;

export type ToolboxSearchHandler<T = any> = (
  query: string,
  isTopLevelSearch: boolean,
  { currentItems, category }: { currentItems?: ListItem<T>[]; category?: string }
) => Promise<ListItem<T>[]>;

/**
 * Supplies fallback rows for a search that settled with no results. Return
 * `null` or no items to keep the built-in "no matches" message on its own.
 * Called on render, so keep it synchronous and cheap.
 */
export type ToolboxSearchEmptySuggestions<T = any> = (ctx: {
  query: string;
  isTopLevelSearch: boolean;
  /** The category drilled into, or `undefined` at the root. */
  currentCategory?: ListItem<T>;
  /**
   * The categories drilled into, from the root down to `currentCategory`
   * inclusive; empty at the root. A category listed under several parents
   * keeps the route the user took, which a lookup by id cannot recover.
   */
  categoryPath: ListItem<T>[];
  /**
   * The list being searched: the root items, or the resolved children of
   * `currentCategory` (whose own `children` may still be a lazy loader).
   */
  currentItems: ListItem<T>[];
}) => { title?: string; items: ListItem<T>[] } | null;

/**
 * Content for a row's hover and keyboard-focus tooltip. Return `undefined` to
 * keep the built-in content (name, description and detail) or `null` for no
 * tooltip. Tooltip content is visual only: text that screen readers need
 * belongs in `ListItem.detail`, which also becomes the row's description.
 */
export type ToolboxItemTooltipRenderer<T = any> = (item: ListItem<T>) => React.ReactNode;

/**
 * `title` shows a title row with the panel title, or the category name and a
 * back button once drilled in. `none` drops that row: the search field comes
 * first, and inside a category it carries the back button and a chip with the
 * category's name.
 */
export type ToolboxHeaderVariant = 'title' | 'none';

export interface ToolboxProps<T> {
  /**
   * Names the panel. Shown in the title row, or with `headerVariant="none"`
   * kept as the panel's accessible name only.
   */
  title: string;
  /** Defaults to `title`. See {@link ToolboxHeaderVariant}. */
  headerVariant?: ToolboxHeaderVariant;
  /**
   * Heading level of the title (and of the category name after drilling in).
   * Defaults to 2; set it to fit the surrounding document outline.
   */
  titleHeadingLevel?: HeadingLevel;
  /**
   * The root-level items. A new array reference is treated as a content change:
   * it replaces the current items, rebuilds the navigation stack, and re-runs any
   * active search (including an async `onSearch`). Memoize it and pass the same
   * reference while the content is unchanged, or a caller that rebuilds the array
   * every render will reset the list underneath the user.
   */
  initialItems: ListItem<T>[];
  loading?: boolean;
  fullWidth?: boolean; // If true, the toolbox will be full width of the container.
  fullHeight?: boolean; // If true, the toolbox will be full height of the container.
  /**
   * Caps the toolbox height in px, for a host that positions it outside a
   * `FloatingCanvasPanel` and knows how much room it has (e.g. above a button at
   * high zoom). Ignored with `fullHeight`.
   */
  maxHeight?: number;
  onClose: () => void;
  onItemSelect: (item: ListItem<T>) => Promise<void> | void;
  onItemHover?: (item: ListItem<T>) => void;
  onBack?: () => void;
  onSearch?: ToolboxSearchHandler<T>;
  /**
   * Placeholder for the search input at the top level. Should describe what
   * will be searched, such as "Search all nodes". Defaults to a generic
   * "Search". Inside a category the placeholder is always "Search" and the
   * field is labeled with the category's name.
   */
  searchPlaceholder?: string;
  /**
   * Optional row of icon shortcuts rendered above the title. Apollo controls
   * the visuals so the strip stays consistent across consumers; pass the
   * leading actions plain and set `trailing: true` on actions that should
   * appear after the visual separator.
   */
  quickActions?: ToolboxQuickAction[];
  /**
   * Custom render for the empty-state body. Invoked only when the user has
   * navigated into a category (or is at the root) and the list is empty —
   * not during search. Receives the currently-selected category as context.
   * When provided, replaces the built-in icon + message empty state.
   */
  renderEmptyState?: ToolboxEmptyStateRenderer<T>;
  /** Custom row tooltip content; see {@link ToolboxItemTooltipRenderer}. */
  renderItemTooltip?: ToolboxItemTooltipRenderer<T>;
  /**
   * Fallback rows for a search with no results, such as a generic action that
   * can do the job. They show under the "no matches" message as ordinary rows:
   * selected through `onItemSelect`, hovered through `onItemHover`, and drilled
   * into when they have `children`.
   */
  getSearchEmptySuggestions?: ToolboxSearchEmptySuggestions<T>;
  /**
   * Custom content rendered between the search field and the list, such as a
   * row of suggested items. Re-invoked as the search query and the category
   * path change, so it can adapt to them or hide itself while searching or after
   * drilling in (return null). It takes its height from the list, so the toolbox keeps its size.
   */
  renderBelowSearch?: ToolboxBelowSearchRenderer<T>;
  /**
   * Id of a category to open already drilled into, such as the one holding the
   * current selection. The root stays on the navigation stack, so the back
   * button returns to it. Applied once, as soon as `initialItems` contains the
   * category with static children; ignored if it never does.
   */
  initialCategoryId?: string;
}

function getNextSelectableIndex(
  renderedItems: RenderItem<ListItem>[],
  currentIndex: number,
  direction: 'up' | 'down'
): number {
  const numericDirection = direction === 'up' ? -1 : 1;
  let next = currentIndex + numericDirection;
  while (next >= 0 && next < renderedItems.length) {
    if (isSelectableRenderItem(renderedItems[next])) return next;
    next += numericDirection;
  }
  return SEARCH_BAR_INDEX;
}

function getFirstSelectableIndex(renderedItems: RenderItem<ListItem>[]): number {
  for (let i = 0; i < renderedItems.length; i++) {
    if (isSelectableRenderItem(renderedItems[i])) return i;
  }
  return SEARCH_BAR_INDEX;
}

function getLastSelectableIndex(renderedItems: RenderItem<ListItem>[]): number {
  for (let i = renderedItems.length - 1; i >= 0; i--) {
    if (isSelectableRenderItem(renderedItems[i])) return i;
  }
  return SEARCH_BAR_INDEX;
}

function searchLeafItems<T>(items: ListItem<T>[], query: string): ListItem<T>[] {
  const results: ListItem<T>[] = [];

  for (const item of items) {
    if (typeof item.children === 'function') {
      // Skip dynamically fetched children in default search.
      continue;
    }

    if (!item.children && item.name.toLowerCase().includes(query.toLowerCase())) {
      results.push(item);
    } else if (item.children) {
      results.push(...searchLeafItems(item.children, query));
    }
  }
  return results;
}

export function Toolbox<T>({
  onClose,
  onBack,
  onItemSelect,
  onSearch,
  onItemHover,
  title,
  titleHeadingLevel,
  headerVariant = 'title',
  initialItems,
  loading,
  fullWidth = false,
  fullHeight = false,
  maxHeight,
  quickActions,
  renderEmptyState,
  renderItemTooltip,
  getSearchEmptySuggestions,
  renderBelowSearch,
  searchPlaceholder: searchPlaceholderProp,
  initialCategoryId,
}: ToolboxProps<T>) {
  const { _ } = useSafeLingui();
  const genericSearchPlaceholder = _({ id: 'toolbox.search', message: 'Search' });
  const clearSearchLabel = _({ id: 'toolbox.search.clear', message: 'Clear search' });
  const searchPendingLabel = _({ id: 'toolbox.search.pending', message: 'Searching' });
  const noMatchesLabel = _({ id: 'toolbox.search.noResults', message: 'No matching nodes found' });
  const suggestionsHeadingLabel = _({ id: 'toolbox.search.suggestions', message: 'Try instead' });
  const [items, setItems] = useState<ListItem<T>[]>(initialItems);
  const [search, setSearch] = useState('');
  // True while an `onSearch` promise is in flight. Presentation only: the
  // request-id guard in `handleSearch` already discards stale answers, so the
  // previous list stays fully interactive (stale-while-revalidate) and the
  // busy signal is shown in the search box and as `aria-busy` on the listbox.
  // Rows are disabled only by `loading` (panel initialising) and
  // `awaitingChildren` (resolving a lazy category after a click).
  const [searchLoading, setSearchLoading] = useState(false);
  // True only while we're awaiting an async `item.children(...)` resolver.
  // Distinct from the public `ListItem.childrenLoading` API field, which
  // signals to ListView that an item should render skeleton placeholders.
  const [awaitingChildren, setAwaitingChildren] = useState(false);
  const [isSearchingInitialItems, setIsSearchingInitialItems] = useState(true);
  const [searchedItems, setSearchedItems] = useState<ListItem<T>[]>([]);
  const [currentParentItem, setCurrentParentItem] = useState<ListItem<T> | null>(null);
  const searchPlaceholder = currentParentItem
    ? genericSearchPlaceholder
    : (searchPlaceholderProp ?? genericSearchPlaceholder);
  const searchAriaLabel = currentParentItem
    ? _({
        id: 'toolbox.search.inCategory',
        message: 'Search {name}',
        values: { name: currentParentItem.name },
      })
    : undefined;
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [animationDirection, setAnimationDirection] = useState<AnimationDirection>('forward');
  const [searchAnnouncement, setSearchAnnouncement] = useState('');
  const [isListboxPresent, setIsListboxPresent] = useState(true);

  const navigationStack = useNavigationStack<{
    items: ListItem<T>[];
    parentItem: ListItem<T> | null;
    activeIndex: number;
    scrollTop: number;
  }>();

  const [activeIndex, setActiveIndex] = useState(SEARCH_BAR_INDEX);
  const [keyboardNav, setKeyboardNav] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const transitionTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const searchIdRef = useRef(0);
  const initialItemsRef = useRef(initialItems);
  const listRef = useListRef(null);
  const listViewRef = useRef<ListViewHandle<ListItem<T>>>(null);
  // A host profile (`.studio-desktop`) sets `--apollo-row-height`. The list is virtualized and
  // needs numbers, so read the variable from the container, which is always mounted. The scale is
  // never more than 1, so a row never grows.
  const [rowScale, setRowScale] = useState(1);
  useLayoutEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const rowHeight = Number.parseFloat(
      getComputedStyle(element).getPropertyValue('--apollo-row-height')
    );
    setRowScale(
      Number.isFinite(rowHeight) && rowHeight > 0 ? Math.min(1, rowHeight / ROW_HEIGHT_ITEM) : 1
    );
  }, []);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const lastScrollTopRef = useRef(0);
  const initialCategoryAppliedRef = useRef(false);

  const handleListScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    lastScrollTopRef.current = e.currentTarget.scrollTop;
  }, []);

  const isSearching = useMemo(() => search.length > 0, [search]);

  // Adapts the Toolbox-level `(ctx) => ReactNode` signature to ListView's
  // no-arg form. We deliberately skip the user renderer while searching so
  // the built-in "No nodes found" empty state handles search-empty cases —
  // category-specific renderers are meaningful only at category drill-in.
  const wrappedRenderEmptyState = useMemo(
    () =>
      renderEmptyState && !isSearching
        ? () =>
            renderEmptyState({
              currentCategory: currentParentItem ?? undefined,
            })
        : undefined,
    [renderEmptyState, isSearching, currentParentItem]
  );

  // While the items are still loading, an empty result is not "no matches".
  const isSearchSettled = isSearching && !searchLoading && !loading && !isSearchingInitialItems;
  const isSearchEmpty = isSearchSettled && searchedItems.length === 0;
  const isTopLevel = !navigationStack.canGoBack;

  // Each stack entry holds the category that was open when the next one was
  // pushed; only the root entry has none.
  const categoryPath = useMemo(
    () =>
      [...navigationStack.stack.map((entry) => entry.data.parentItem), currentParentItem].filter(
        (category): category is ListItem<T> => !!category
      ),
    [navigationStack.stack, currentParentItem]
  );

  const searchEmptySuggestions = useMemo(() => {
    if (!isSearchEmpty || !getSearchEmptySuggestions) return null;
    const result = getSearchEmptySuggestions({
      query: search,
      isTopLevelSearch: isTopLevel,
      currentCategory: currentParentItem ?? undefined,
      categoryPath,
      currentItems: items,
    });
    return result?.items.length ? result : null;
  }, [
    isSearchEmpty,
    getSearchEmptySuggestions,
    search,
    isTopLevel,
    currentParentItem,
    categoryPath,
    items,
  ]);

  const displayedItems = useMemo(() => {
    if (searchEmptySuggestions) return searchEmptySuggestions.items;
    return isSearching && !isSearchingInitialItems ? searchedItems : items;
  }, [searchEmptySuggestions, isSearching, isSearchingInitialItems, searchedItems, items]);

  const detailsItem = currentParentItem?.renderDetails ? currentParentItem : undefined;

  const categoryAnnouncement =
    currentParentItem &&
    !detailsItem &&
    !isSearching &&
    !awaitingChildren &&
    !loading &&
    !currentParentItem.childrenLoading
      ? _({
          id: 'toolbox.category.announcement',
          message: '{name}, items: {count}',
          values: { name: currentParentItem.name, count: displayedItems.length },
        })
      : '';

  const searchResultsText = !isSearchSettled
    ? ''
    : searchEmptySuggestions
      ? _({
          id: 'toolbox.search.noResultsWithSuggestions',
          message: 'No matching nodes found. Suggestions: {count}',
          values: { count: searchEmptySuggestions.items.length },
        })
      : isSearchEmpty
        ? noMatchesLabel
        : _({
            id: 'toolbox.search.results',
            message: 'Results: {count}',
            values: { count: searchedItems.length },
          });

  // Emptying the region first makes an unchanged result re-announce after the next keystroke.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `search` restarts the debounce on every keystroke.
  useEffect(() => {
    setSearchAnnouncement('');
    if (!searchResultsText) return;
    const timeout = setTimeout(
      () => setSearchAnnouncement(searchResultsText),
      SEARCH_ANNOUNCEMENT_DELAY
    );
    return () => clearTimeout(timeout);
  }, [search, searchResultsText]);

  const startTransition = useCallback((direction: AnimationDirection) => {
    if (transitionTimeoutRef.current) {
      clearTimeout(transitionTimeoutRef.current);
    }

    setIsTransitioning(true);
    setAnimationDirection(direction);

    transitionTimeoutRef.current = setTimeout(() => {
      setIsTransitioning(false);
    }, TRANSITION_DURATION);
  }, []);

  const navigateToIndex = useCallback(
    (index: number) => {
      setActiveIndex(index);
      searchInputRef.current?.focus();

      if (index !== SEARCH_BAR_INDEX) {
        requestAnimationFrame(() => {
          listRef.current?.scrollToRow({ index, align: 'auto' });
        });
      }
    },
    [listRef]
  );

  const navigateToFirstItem = useCallback(() => {
    const renderedItems = listViewRef.current?.renderedItems ?? [];
    const firstIndex = getFirstSelectableIndex(renderedItems);
    if (firstIndex !== SEARCH_BAR_INDEX) navigateToIndex(firstIndex);
  }, [navigateToIndex]);

  const clearSearch = useCallback(() => {
    setSearch('');
    setSearchedItems([]);
    setSearchLoading(false);
    setIsSearchingInitialItems(true);
    navigateToIndex(SEARCH_BAR_INDEX);
  }, [navigateToIndex]);

  const handleSearch = useCallback(
    async (query: string) => {
      if (!query.trim()) {
        setSearchLoading(false);
        setSearchedItems([]);
        setIsSearchingInitialItems(true);
        setSearch('');
        return;
      }

      setSearch(query);
      setActiveIndex(SEARCH_BAR_INDEX);
      searchIdRef.current += 1;
      const currentRequestId = searchIdRef.current;

      setSearchLoading(true);
      const result = onSearch
        ? await onSearch(query, !navigationStack.canGoBack, {
            currentItems: items,
            category: currentParentItem?.id,
          })
        : searchLeafItems(items, query);

      // Only update if this is still the latest request
      if (currentRequestId === searchIdRef.current) {
        setSearchedItems(result);
        setSearchLoading(false);
        setIsSearchingInitialItems(false);
      }
    },
    [onSearch, items, navigationStack.canGoBack, currentParentItem?.id]
  );

  const handleBackTransition = useCallback(() => {
    startTransition('back');

    const previousState = navigationStack.pop();

    if (previousState) {
      setItems(previousState.data.items);
      setCurrentParentItem(previousState.data.parentItem);
    }

    // Reset search state without calling clearSearch (which navigates to search bar).
    setSearch('');
    setSearchedItems([]);
    setSearchLoading(false);
    setIsSearchingInitialItems(true);

    const restoredIndex = previousState?.data.activeIndex ?? SEARCH_BAR_INDEX;
    const restoredScrollTop = previousState?.data.scrollTop ?? 0;

    setActiveIndex(restoredIndex);
    searchInputRef.current?.focus();

    // Restore exact scroll offset after the new items have mounted.
    // element.scrollTop works against react-window@2's imperative handle, which
    // exposes the outer scroll container but no scrollToOffset method.
    requestAnimationFrame(() => {
      const element = listRef.current?.element;
      if (element) {
        element.scrollTop = restoredScrollTop;
      }
      lastScrollTopRef.current = restoredScrollTop;
    });

    onBack?.();
  }, [navigationStack, onBack, startTransition, listRef]);

  const showTitleRow = headerVariant === 'title';
  const scopeLabel =
    !showTitleRow && navigationStack.canGoBack ? currentParentItem?.name : undefined;
  const navigationTitles = navigationStack.stack.map((entry) => entry.title);
  // The root entry is the panel title, which the path leaves out.
  const scopePath = [...navigationTitles.slice(1), scopeLabel].join(' › ');
  const scopeBackLabel = _({
    id: 'toolbox.back.to',
    message: 'Back to {name}',
    values: { name: navigationTitles.at(-1) ?? title },
  });
  const searchScope = useMemo(
    (): SearchBoxScope | undefined =>
      scopeLabel === undefined
        ? undefined
        : {
            label: scopeLabel,
            path: scopePath,
            backLabel: scopeBackLabel,
            onBack: handleBackTransition,
          },
    [scopeLabel, scopePath, scopeBackLabel, handleBackTransition]
  );

  const handleItemSelect = useCallback(
    async (item: ListItem<T>, index?: number) => {
      const opensDetails = !!item.renderDetails;
      if (!item.children && !opensDetails) {
        onItemSelect(item);
        return;
      }
      // A drill-in of the user's own, even one still resolving, cancels a pending initialCategoryId.
      initialCategoryAppliedRef.current = true;
      setAwaitingChildren(true);
      const nestedItems = opensDetails
        ? []
        : typeof item.children === 'function'
          ? await item.children(item.id, item.name)
          : (item.children ?? []);
      const savedIndex = isSearching ? SEARCH_BAR_INDEX : (index ?? activeIndex);
      // Do not leak search-time scroll into the branch memory; mirrors the
      // activeIndex guard above.
      const savedScrollTop = isSearching ? 0 : lastScrollTopRef.current;
      navigationStack.push({
        title: currentParentItem?.name || title,
        data: {
          items,
          parentItem: currentParentItem,
          activeIndex: savedIndex,
          scrollTop: savedScrollTop,
        },
      });
      setItems(nestedItems);
      setCurrentParentItem(item);
      clearSearch();
      setActiveIndex(SEARCH_BAR_INDEX);
      // First entry into a branch: explicitly start at the top rather than
      // relying on the virtualizer remount implicitly landing at 0.
      requestAnimationFrame(() => {
        const element = listRef.current?.element;
        if (element) {
          element.scrollTop = 0;
        }
        lastScrollTopRef.current = 0;
      });
      startTransition('forward');
      setAwaitingChildren(false);
    },
    [
      navigationStack,
      currentParentItem,
      title,
      items,
      activeIndex,
      isSearching,
      clearSearch,
      startTransition,
      onItemSelect,
      listRef,
    ]
  );

  useEffect(() => {
    return () => {
      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current);
      }
    };
  }, []);

  // React to changes in initialItems prop while attempting to preserve navigation state.
  useEffect(() => {
    // We only care about running this when the initialItems prop changes.
    if (initialItems === initialItemsRef.current) return;
    const newInitialItems = initialItems;
    initialItemsRef.current = initialItems;

    // If at root level (no active navigation), safely replace items.
    if (navigationStack.isEmpty) {
      setItems(newInitialItems);
      return;
    }

    // Entry N holds the list the Nth category on the route was entered from.
    const refreshedRoute = refreshRoute(
      newInitialItems,
      categoryPath.map((item, index) => ({
        item,
        enteredFrom: navigationStack.stack[index]?.data.items ?? [],
      }))
    );
    const current = refreshedRoute.at(-1);
    if (current) {
      setCurrentParentItem(current.item);
      // Without fresh static children, keep the current stale items. The user
      // can navigate back when ready.
      if (current.children) setItems(current.children);
    }

    // Entry 0 is the root; entry N holds the Nth category on the route.
    const updatedStack = navigationStack.stack.map((stackItem, index) => {
      if (index === 0) {
        return { ...stackItem, data: { ...stackItem.data, items: newInitialItems } };
      }
      const level = refreshedRoute[index - 1];
      return {
        ...stackItem,
        data: {
          ...stackItem.data,
          items: level?.children ?? stackItem.data.items,
          parentItem: level?.item ?? stackItem.data.parentItem,
        },
      };
    });

    if (updatedStack.length > 0) {
      navigationStack.clear();
      for (const updatedStackItem of updatedStack) {
        navigationStack.push(updatedStackItem);
      }
    }
  }, [initialItems, navigationStack, categoryPath]);

  const pushNavigation = navigationStack.push;
  useEffect(() => {
    if (!initialCategoryId || initialCategoryAppliedRef.current) return;
    const category = findItemById(initialItems, initialCategoryId);
    if (!category?.children || typeof category.children === 'function') return;
    initialCategoryAppliedRef.current = true;
    pushNavigation({
      title,
      data: { items: initialItems, parentItem: null, activeIndex: SEARCH_BAR_INDEX, scrollTop: 0 },
    });
    setItems(category.children);
    setCurrentParentItem(category);
  }, [initialCategoryId, initialItems, pushNavigation, title]);

  // Re-run active search when items change so results reflect newly loaded data
  // (e.g. dynamic manifests streaming in while a search query is already entered).
  // biome-ignore lint/correctness/useExhaustiveDependencies: Only re-run when items update, not on search/handleSearch changes
  useEffect(() => {
    if (search) {
      handleSearch(search);
    }
  }, [items]);

  // A refresh can leave the highlight on a row that cannot take it, such as a view-only row
  // inserted above the one that had it, so it goes back to the search field.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the rendered rows change with displayedItems
  useEffect(() => {
    if (activeIndex === SEARCH_BAR_INDEX) return;
    const renderedItems = listViewRef.current?.renderedItems;
    if (renderedItems && !isSelectableRenderItem(renderedItems[activeIndex])) {
      setActiveIndex(SEARCH_BAR_INDEX);
    }
  }, [activeIndex, displayedItems]);

  // Read after commit: closing the details mounts the list in the same render that restores the
  // highlight, so the list's rows do not exist yet while that render runs.
  const [activeDescendantId, setActiveDescendantId] = useState<string>();
  // biome-ignore lint/correctness/useExhaustiveDependencies: the rendered rows change with displayedItems and the details
  useLayoutEffect(() => {
    const renderItem =
      activeIndex < 0 ? undefined : listViewRef.current?.renderedItems[activeIndex];
    setActiveDescendantId(
      renderItem?.type === 'item' ? `toolbox-item-${renderItem.item.id}` : undefined
    );
  }, [activeIndex, displayedItems, detailsItem]);

  const handleNavigationKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (isTransitioning) return;
      setKeyboardNav(true);

      const renderedItems = listViewRef.current?.renderedItems ?? [];

      const navigateDown = () => {
        if (activeIndex === SEARCH_BAR_INDEX) {
          navigateToFirstItem();
        } else {
          const nextIndex = getNextSelectableIndex(renderedItems, activeIndex, 'down');
          if (nextIndex !== SEARCH_BAR_INDEX) {
            navigateToIndex(nextIndex);
          } else {
            navigateToFirstItem();
          }
        }
      };

      const navigateUp = () => {
        navigateToIndex(getNextSelectableIndex(renderedItems, activeIndex, 'up'));
      };

      switch (e.key) {
        case 'ArrowDown': {
          e.preventDefault();
          navigateDown();
          break;
        }
        case 'ArrowUp': {
          e.preventDefault();
          navigateUp();
          break;
        }
        case ' ':
        case 'Enter': {
          if (activeIndex === SEARCH_BAR_INDEX) return;

          const renderItem = renderedItems[activeIndex];
          if (isSelectableRenderItem(renderItem)) {
            e.preventDefault();
            handleItemSelect(renderItem.item);
          }
          break;
        }
        case 'ArrowRight': {
          const renderItem = renderedItems[activeIndex];
          const drillsIn =
            isSelectableRenderItem(renderItem) &&
            (!!renderItem.item.children || !!renderItem.item.renderDetails);
          if (drillsIn) {
            e.preventDefault();
            handleItemSelect(renderItem.item);
          }
          break;
        }
        // With no title row the chip reads as part of the field, so deleting
        // past the start of an empty query removes it, as with a filter chip.
        // Held keys repeat, so only a fresh press goes back.
        case 'Backspace': {
          if (showTitleRow || e.repeat || search.length > 0 || !navigationStack.canGoBack) return;

          e.preventDefault();
          handleBackTransition();
          break;
        }
        case 'ArrowLeft': {
          if (!navigationStack.canGoBack || (activeIndex === SEARCH_BAR_INDEX && search.length > 0))
            return;

          e.preventDefault();
          handleBackTransition();
          break;
        }
        case 'Home': {
          if (activeIndex === SEARCH_BAR_INDEX) break;

          e.preventDefault();
          navigateToFirstItem();
          break;
        }
        case 'End': {
          if (activeIndex === SEARCH_BAR_INDEX) break;

          e.preventDefault();
          const lastIndex = getLastSelectableIndex(renderedItems);
          if (lastIndex !== SEARCH_BAR_INDEX) navigateToIndex(lastIndex);
          break;
        }
      }
    },
    [
      search,
      showTitleRow,
      isTransitioning,
      activeIndex,
      navigationStack.canGoBack,
      navigateToIndex,
      navigateToFirstItem,
      handleItemSelect,
      handleBackTransition,
    ]
  );

  // Discard the navigation stack before handing control back to the caller so
  // re-opening the panel starts fresh. Unmount already clears state, but an
  // explicit clear guards against future consumers keeping the panel mounted
  // and toggling visibility via onClose.
  const handleClose = useCallback(() => {
    navigationStack.clear();
    onClose();
  }, [navigationStack, onClose]);

  // Whatever had focus when the toolbox opened (usually the button that opened it), so
  // Escape can hand focus back instead of dropping it on the page.
  const [opener] = useState(() =>
    typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null)
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isSearching) {
          searchIdRef.current += 1;
          startTransition('back');
          clearSearch();
        } else if (navigationStack.canGoBack) {
          handleBackTransition();
        } else {
          // Tab can take focus out of an open Toolbox; only pull it back if it was still inside.
          const focusWasInside = containerRef.current?.contains(document.activeElement) ?? false;
          handleClose();
          if (focusWasInside && opener?.isConnected && opener !== document.body) opener.focus();
        }
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        handleClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [
    isSearching,
    navigationStack.canGoBack,
    handleClose,
    clearSearch,
    startTransition,
    handleBackTransition,
    opener,
  ]);

  // The arrow keys move through the details as through a list: up from the first control returns
  // to the details themselves, and left goes back, as Backspace does where the field holds the chip.
  // A text field, slider or radio group keeps its own keys.
  const handleDetailsKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.defaultPrevented || isTransitioning || usesArrowKeys(e.target as HTMLElement)) return;
      if (e.key === 'ArrowLeft' || (e.key === 'Backspace' && !showTitleRow && !e.repeat)) {
        e.preventDefault();
        handleBackTransition();
        return;
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const targets = navTargetsIn(detailsRef.current);
      const active = document.activeElement;
      if (!active) return;
      // Focus can sit on a control inside a target, or on one the view left out of the walk.
      const current = targets.findIndex((target) => target.contains(active));
      const follows = (target: HTMLElement) =>
        (active.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
      const next =
        e.key === 'ArrowDown'
          ? current >= 0
            ? targets[current + 1]
            : targets.find(follows)
          : current >= 0
            ? targets[current - 1]
            : [...targets].reverse().find((target) => !follows(target) && !target.contains(active));
      if (next) next.focus();
      else if (e.key === 'ArrowUp') detailsRef.current?.focus();
    },
    [isTransitioning, showTitleRow, handleBackTransition]
  );

  // A click on what takes no focus, such as the inactive field or the details' text, leaves focus on
  // the page, where the arrow keys do nothing; over the details it goes back to them.
  const handleContainerClick = useCallback(() => {
    const active = document.activeElement;
    if (detailsRef.current && (!active || active === document.body)) {
      detailsRef.current.focus({ preventScroll: true });
    }
  }, []);

  // The field is inactive over the details, so focus goes to them and they are announced by name,
  // unless their content took focus itself. Keyed on the id, so a live update to the open item
  // does not pull focus back from wherever the user moved it.
  const detailsId = detailsItem?.id;
  useEffect(() => {
    const details = detailsRef.current;
    if (!detailsId || !details) return;
    if (!details.contains(document.activeElement)) details.focus({ preventScroll: true });
    return () => {
      // Details that close on their own, as when their item comes back with children, would
      // otherwise drop focus on the page.
      const active = document.activeElement;
      if (!details.isConnected && (!active || active === document.body)) {
        searchInputRef.current?.focus();
      }
    };
  }, [detailsId]);

  // When rendered inside a `FloatingCanvasPanel`, the panel's `size` middleware
  // exposes `--floating-available-height` so the Toolbox can cap its own
  // height to whatever fits the viewport.
  const responsiveStyle = useMemo<React.CSSProperties>(
    () =>
      fullHeight
        ? { boxSizing: 'border-box', overflow: 'hidden' }
        : {
            boxSizing: 'border-box',
            overflow: 'hidden',
            // `--toolbox-height` lets a host profile (`.studio-desktop`) set a smaller panel.
            maxHeight: `min(${Math.min(TOOLBOX_HEIGHT, maxHeight ?? TOOLBOX_HEIGHT)}px, ${TOOLBOX_HEIGHT_CSS}, var(--floating-available-height, ${TOOLBOX_HEIGHT}px))`,
          },
    [fullHeight, maxHeight]
  );

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for form controls; this names a picker panel.
    <div
      ref={containerRef}
      data-testid="toolbox-container"
      role="group"
      aria-label={title}
      style={{ maxHeight: '100%', overflow: 'hidden' }}
      onPointerMove={() => setKeyboardNav(false)}
      onClick={handleContainerClick}
    >
      <Column
        px={TOOLBOX_PADDING_X}
        py={TOOLBOX_PADDING_Y}
        gap={TOOLBOX_GAP}
        w={fullWidth ? '100%' : TOOLBOX_WIDTH_CSS}
        h={fullHeight ? '100%' : TOOLBOX_HEIGHT_CSS}
        style={responsiveStyle}
      >
        {quickActions && quickActions.length > 0 && <QuickActionsRow actions={quickActions} />}
        {showTitleRow && (
          <Header
            title={currentParentItem?.name || title}
            headingLevel={titleHeadingLevel}
            onBack={handleBackTransition}
            showBackButton={navigationStack.canGoBack}
          />
        )}
        <output aria-live="polite" className="sr-only">
          {searchAnnouncement || categoryAnnouncement}
        </output>

        {/* Kept, though inactive, over a details view, so the panel keeps its shape at every level. */}
        <SearchBox
          value={search}
          onChange={handleSearch}
          clear={clearSearch}
          placeholder={searchPlaceholder}
          ariaLabel={searchAriaLabel}
          scope={searchScope}
          clearButtonAriaLabel={clearSearchLabel}
          inputRef={searchInputRef}
          onNavigationKeyDown={handleNavigationKeyDown}
          // The active row's tooltip follows keyboard focus, so it goes when focus leaves the field.
          onBlur={() => setKeyboardNav(false)}
          activeDescendantId={activeDescendantId}
          listboxId={isListboxPresent && !detailsItem ? TOOLBOX_LISTBOX_ID : undefined}
          pending={searchLoading}
          pendingLabel={searchPendingLabel}
          readOnly={!!detailsItem}
        />

        {renderBelowSearch?.({
          query: search,
          isSearching,
          currentCategory: currentParentItem ?? undefined,
          categoryPath,
        })}

        <div className="relative flex min-h-[50px] flex-1 flex-col overflow-hidden">
          <div
            className={cx(
              'flex min-h-[50px] flex-1 flex-col gap-2',
              isTransitioning && ENTER_ANIMATION_CLASS[animationDirection]
            )}
          >
            {detailsItem ? (
              // biome-ignore lint/a11y/useSemanticElements: a fieldset is for form controls; this names an item's details.
              <div
                ref={detailsRef}
                role="group"
                aria-label={detailsItem.name}
                data-testid="toolbox-details"
                // Focused on open and on ArrowUp from its first control, never by Tab.
                tabIndex={-1}
                className="flex min-h-0 flex-1 flex-col overflow-y-auto outline-none"
                onKeyDown={handleDetailsKeyDown}
              >
                {detailsItem.renderDetails?.(detailsItem)}
              </div>
            ) : (
              <>
                {searchEmptySuggestions && (
                  <div
                    data-testid="toolbox-search-empty-notice"
                    className="flex shrink-0 items-center gap-2 px-2 py-2"
                  >
                    <CanvasIcon icon="search-x" size={20} color="var(--canvas-foreground-de-emp)" />
                    <span className="text-sm text-foreground-muted">{noMatchesLabel}</span>
                  </div>
                )}
                {/* Bounds the list's `max-height: 100%` to what the notice leaves. */}
                <div className="flex min-h-0 flex-1 flex-col">
                  <ListView
                    ref={listViewRef}
                    rowScale={rowScale}
                    isLoading={awaitingChildren || loading}
                    searchPending={searchLoading}
                    keyboardNav={keyboardNav}
                    items={displayedItems}
                    activeIndex={activeIndex}
                    listRef={listRef}
                    emptyStateMessage={isSearching ? noMatchesLabel : 'No nodes found'}
                    renderEmptyState={wrappedRenderEmptyState}
                    onItemClick={handleItemSelect}
                    onItemHover={onItemHover}
                    renderItemTooltip={renderItemTooltip}
                    onScroll={handleListScroll}
                    onListboxPresenceChange={setIsListboxPresent}
                    listboxLabel={currentParentItem?.name || title}
                    enableSections={!isSearching}
                    heading={
                      searchEmptySuggestions
                        ? (searchEmptySuggestions.title ?? suggestionsHeadingLabel)
                        : undefined
                    }
                    // Suppress skeletons while searching — the user expects
                    // search results, not a "more on the way" hint.
                    loadingSkeleton={isSearching ? undefined : currentParentItem?.childrenLoading}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </Column>
    </div>
  );
}
