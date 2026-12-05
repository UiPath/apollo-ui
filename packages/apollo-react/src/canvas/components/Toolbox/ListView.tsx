import { Column } from '@uipath/apollo-react/canvas/layouts';
import { CanvasIcon, cx, partition } from '@uipath/apollo-react/canvas/utils';
import { badgeVariants, cn, Skeleton } from '@uipath/apollo-wind';
import { motion } from 'motion/react';
import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
} from 'react';
import { List, type ListImperativeAPI, type RowComponentProps } from 'react-window';
import { useSafeLingui } from '../../../i18n';
import { useCanvasTheme } from '../BaseCanvas/CanvasThemeContext';
import { CanvasTooltip } from '../CanvasTooltip';
import { InitialsBadge } from '../shared/InitialsBadge';
import { ListViewIconContainer } from './ListViewIconContainer';

export interface ListItemIcon {
  /**
   * Icon identifier resolved via the canvas icon registry (lucide kebab-case names or registered custom icons)
   */
  name?: string;
  /**
   * icon URL (for custom icons)
   */
  url?: string;
  /**
   * Alt text for a `url` icon. Omit when the row's name already says what the
   * icon shows; the image is then decorative and not read twice.
   */
  alt?: string;
  /**
   * custom React component for the icon
   */
  Component?: React.ComponentType;
}

/**
 * Configuration for the skeleton placeholder shown when an item is drilled
 * into and its children are still loading.
 *
 * For best perf, callers passing this as an object should memoize it —
 * passing a fresh object each render rebuilds the skeleton items and
 * cascades through the row virtualizer.
 */
export type ChildrenLoadingSpec = {
  /**
   * Number of skeleton rows. When `sections` is set, this is the per-section
   * default for any section that omits its own `count`. Defaults to 3.
   */
  count?: number;
  /**
   * Pre-render section headers + skeleton rows under each. Once real items
   * arrive with a matching `section`, they slot under the same header so the
   * layout doesn't shift. Each section's `count` overrides the top-level
   * `count` (or the built-in default of 3).
   */
  sections?: { name: string; count?: number }[];
};

export type ListItem<T = any> = {
  id: string;
  name: string;
  data: T;
  section?: string;
  /**
   * Secondary text rendered inline as the second line under the name. Also
   * revealed in the row's hover tooltip.
   */
  description?: string;
  /**
   * Extra text shown only in the row's tooltip, never inline, and exposed as the
   * row's accessible description. Use for content that would make the row too
   * tall to show inline (e.g. a full explanation) while a shorter
   * {@link ListItem.description} stays on the row.
   */
  detail?: string;
  /**
   * Compact uppercase tag rendered at the row's trailing edge, used to
   * disambiguate same-named entries (e.g. TRIGGER / EVENT / WAIT variants of
   * a connector operation).
   */
  badge?: string;
  /** Render a thin horizontal divider line above this item. */
  dividerBefore?: boolean;
  /**
   * CSS color applied to the row's name and leading icon (e.g.
   * `var(--canvas-primary)` to emphasise a "Create new …" affordance).
   * Defaults to the inherited row colors. URL-based icons are unaffected.
   */
  contentColor?: string;
  /**
   * Icon rendered at the row's trailing edge (e.g. `arrow-up-right` to signal
   * the row opens externally). Only shown when the row has no children — the
   * drill-in chevron takes that slot otherwise.
   */
  trailingIcon?: { name: string; color?: string };
  icon?: ListItemIcon;
  color?: string;
  colorDark?: string;
  children?: ListItem<T>[] | ((id: string, name: string) => Promise<ListItem<T>[]>);
  /**
   * When this item is drilled into and `children` resolves to an empty array,
   * render skeleton placeholder rows instead of the empty-state message.
   * Pass `true` for the default (3 rows) or a {@link ChildrenLoadingSpec} for
   * customization. Skeletons disappear once `children` updates to a non-empty
   * array.
   */
  childrenLoading?: boolean | ChildrenLoadingSpec;
};

export type RenderItem<T extends ListItem> =
  | { type: 'section'; sectionName: string; first: boolean }
  | { type: 'item'; item: T; sectionName?: string }
  | { type: 'skeleton' }
  | { type: 'divider' };

const DEFAULT_SKELETON_COUNT = 3;

export const TOOLBOX_LISTBOX_ID = 'toolbox-listbox';

// Row heights are resolved per render item so dense single-line rows,
// two-line rows (with an inline `description`), section headers, and dividers
// can coexist inside one virtualized list.
export const ROW_HEIGHT_ITEM = 32;
export const ROW_HEIGHT_ITEM_TWO_LINE = 44;
const MIN_ROW_HEIGHT_TWO_LINE = 36;
// Section headers are spaced uppercase labels (no rule). They carry more top
// padding when following other rows (12px) than at the very top (4px).
export const ROW_HEIGHT_SECTION = 30;
export const ROW_HEIGHT_SECTION_FIRST = 22;
export const ROW_HEIGHT_DIVIDER = 13;

export function getRenderItemHeight<T extends ListItem>(
  renderItem: RenderItem<T> | undefined
): number {
  if (!renderItem) return ROW_HEIGHT_ITEM;
  switch (renderItem.type) {
    case 'divider':
      return ROW_HEIGHT_DIVIDER;
    case 'section':
      return renderItem.first ? ROW_HEIGHT_SECTION_FIRST : ROW_HEIGHT_SECTION;
    case 'skeleton':
      return ROW_HEIGHT_ITEM;
    default:
      return renderItem.item.description ? ROW_HEIGHT_ITEM_TWO_LINE : ROW_HEIGHT_ITEM;
  }
}

export function buildRenderedItems<T extends ListItem>(
  items: T[],
  enableSections: boolean,
  loadingSkeleton?: boolean | ChildrenLoadingSpec
): RenderItem<T>[] {
  const result: RenderItem<T>[] = [];
  const skeletonConfig: ChildrenLoadingSpec | undefined =
    typeof loadingSkeleton === 'object' ? loadingSkeleton : loadingSkeleton ? {} : undefined;
  const baseSkeletonCount = skeletonConfig?.count ?? DEFAULT_SKELETON_COUNT;

  // Skeletons are emitted as `{ type: 'skeleton' }` so they're a distinct
  // shape from real items. That keeps clicks / hovers / keyboard nav (which
  // all filter on `type === 'item'`) auto-skipping them without per-row
  // sentinel checks.
  const pushSkeletons = (count: number) => {
    for (let i = 0; i < count; i++) result.push({ type: 'skeleton' });
  };

  const pushItem = (item: T, sectionName?: string) => {
    // Suppress a leading divider — a separator with nothing above it reads
    // as a stray line.
    if (item.dividerBefore && result.length > 0) result.push({ type: 'divider' });
    result.push({ type: 'item', item, sectionName });
  };

  // `enableSections: false` means a flat list (search results) — items that
  // carry `dividerBefore` from the browse tree must not paint separators
  // between unrelated matches, mirroring how section headers are suppressed.
  if (!enableSections) {
    for (const item of items) result.push({ type: 'item', item });
    if (skeletonConfig && !skeletonConfig.sections) pushSkeletons(baseSkeletonCount);
    return result;
  }

  const [itemsWithSection, itemsWithoutSection] = partition(items, (item) => !!item.section);

  // Items without a section render at the top.
  for (const item of itemsWithoutSection) pushItem(item);

  // Group items by section in one pass; insertion order is preserved by Map.
  const itemsBySection = new Map<string, T[]>();
  for (const item of itemsWithSection) {
    const name = item.section as string;
    const bucket = itemsBySection.get(name);
    if (bucket) bucket.push(item);
    else itemsBySection.set(name, [item]);
  }

  // Map skeleton sections for O(1) lookup, then build the final section order
  // — real-item sections first, then any skeleton-only sections appended.
  const skeletonBySection = new Map(skeletonConfig?.sections?.map((s) => [s.name, s]) ?? []);
  const sectionNames = [...itemsBySection.keys()];
  for (const s of skeletonConfig?.sections ?? []) {
    if (!itemsBySection.has(s.name)) sectionNames.push(s.name);
  }

  for (const sectionName of sectionNames) {
    result.push({ type: 'section', sectionName, first: result.length === 0 });
    for (const item of itemsBySection.get(sectionName) ?? []) {
      pushItem(item, sectionName);
    }
    const skeletonForSection = skeletonBySection.get(sectionName);
    if (skeletonForSection) {
      pushSkeletons(skeletonForSection.count ?? baseSkeletonCount);
    }
  }

  // Skeletons without sections trail the list. Suppressed when the spec uses
  // `sections` (those skeletons are already emitted under their headers).
  if (skeletonConfig && !skeletonConfig.sections) {
    pushSkeletons(baseSkeletonCount);
  }

  return result;
}

// `box-border` is explicit rather than inherited from a consumer's global
// reset: the row combines width:100% + an explicit react-window height with its
// own padding, so content-box would overflow the slot and desync the
// virtualizer's row positions.
//
// The focus-ring geometry is reserved in the resting state (invisible via a
// transparent color) so activating a row only flips outline-color. Without this
// the outline falls back to UA defaults (3px / currentColor) and every
// sub-property jumps at once, flashing a thick dark border under transition.
const ROW_BUTTON_CLASS =
  'box-border flex w-full cursor-pointer items-center gap-2.5 border-none bg-transparent text-left ' +
  'rounded-lg ' +
  'outline-1 outline-transparent [outline-offset:-1px] ' +
  'hover:bg-(--canvas-background-hover) ' +
  'aria-selected:bg-(--canvas-background-hover) aria-selected:outline-(--canvas-primary) ' +
  'disabled:cursor-not-allowed disabled:pointer-events-none disabled:opacity-50 [&:disabled_*]:opacity-70 ' +
  'transition-[background-color,opacity,outline-color] duration-150';

// Thin scrollbar for every theme. apollo-wind already ships this for the dark
// families (including future-dark), but the light ones would otherwise fall
// back to the platform's full-width scrollbar inside a 320px panel.
const LIST_SCROLLBAR_CLASS =
  '[scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent ' +
  '[&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-(--canvas-border-de-emp) ' +
  '[&::-webkit-scrollbar-thumb:hover]:bg-(--canvas-border)';

export interface ListViewRowProps<T extends ListItem> {
  renderedItems: RenderItem<T>[];
  activeIndex: number;
  keyboardNav: boolean;
  isLoading?: boolean;
  isDarkMode?: boolean;
  onItemClick: (item: T, index: number) => void;
  onItemHover?: (item: T) => void;
}

const ListViewRow = memo(
  <T extends ListItem>({
    index,
    style,
    ariaAttributes,
    renderedItems,
    activeIndex,
    keyboardNav,
    isLoading,
    isDarkMode,
    onItemClick,
    onItemHover,
  }: RowComponentProps<ListViewRowProps<T>>) => {
    const renderItem = renderedItems[index]!;
    const { _ } = useSafeLingui();
    const descriptionId = useId();

    // `style` from react-window already carries the row height (rowHeight), so
    // we only layer on the padding that insets content from the focus ring.
    const buttonStyle = useMemo(() => ({ ...style, padding: '4px 6px' }), [style]);

    const handleButtonClick = useCallback(() => {
      const clickTarget = renderedItems[index];
      if (clickTarget?.type === 'item') onItemClick(clickTarget.item, index);
    }, [onItemClick, renderedItems, index]);

    const handleButtonHover = useCallback(() => {
      const hoverTarget = renderedItems[index];
      if (hoverTarget?.type === 'item') onItemHover?.(hoverTarget.item);
    }, [onItemHover, renderedItems, index]);

    if (renderItem.type === 'section') {
      // Spaced uppercase label, no rule — the header itself is the separator.
      // Extra top padding when it follows other rows; tight at the very top.
      // Presentation-only: section headers are not listbox options, so the
      // row's `ariaAttributes` (aria-posinset/setsize) are deliberately omitted.
      return (
        <div
          role="presentation"
          style={style}
          className={`flex items-end box-border ${renderItem.first ? 'px-2 py-1' : 'px-2 pt-3 pb-1'}`}
          data-testid="list-section-header"
        >
          <span className="uppercase text-foreground-muted font-bold text-xs">
            {renderItem.sectionName}
          </span>
        </div>
      );
    }

    if (renderItem.type === 'skeleton') {
      return (
        <div style={style}>
          <ListItemSkeleton />
        </div>
      );
    }

    if (renderItem.type === 'divider') {
      // Decorative separator: presentation-only and hidden from assistive tech,
      // so the row's listbox `ariaAttributes` are deliberately omitted.
      return (
        <div
          role="presentation"
          aria-hidden="true"
          data-testid="list-item-divider"
          style={style}
          className="flex items-center box-border px-1.5"
        >
          <div className="w-full border-t border-border-de-emp" />
        </div>
      );
    }

    const item = renderItem.item;
    const bgColor = isDarkMode ? (item.colorDark ?? item.color) : item.color;

    const isActive = index === activeIndex;

    // Read the section name with each option: screen readers announce only the
    // active option, never the section header text between options.
    const description = [
      renderItem.sectionName,
      item.detail,
      item.children ? _({ id: 'toolbox.item.submenu', message: 'Has submenu' }) : undefined,
    ]
      .filter(Boolean)
      .join('. ');

    const button = (
      <motion.button
        {...ariaAttributes}
        type="button"
        tabIndex={-1}
        id={`toolbox-item-${item.id}`}
        role="option"
        aria-selected={isActive}
        aria-describedby={descriptionId}
        style={buttonStyle}
        onClick={handleButtonClick}
        onHoverStart={handleButtonHover}
        // `loading` carries no styling of its own (the `disabled:` variants do
        // that) but stays on the row as its public busy-state hook.
        className={cx(ROW_BUTTON_CLASS, { loading: !!isLoading })}
        disabled={isLoading}
      >
        <ListViewIconContainer background={bgColor} color={item.contentColor}>
          {item.icon?.url && (
            <img
              src={item.icon.url}
              alt={item.icon.alt ?? ''}
              draggable={false}
              className="w-5 h-5"
            />
          )}
          {item.icon?.name && <CanvasIcon icon={item.icon.name} size={20} />}
          {item.icon?.Component && <item.icon.Component />}
          {!item.icon?.url && !item.icon?.name && !item.icon?.Component && (
            <InitialsBadge name={item.name} size="20px" data-testid="list-item-initials-badge" />
          )}
        </ListViewIconContainer>
        <Column flex={1} overflow="hidden">
          <span
            className="truncate text-sm"
            style={item.contentColor ? { color: item.contentColor } : undefined}
          >
            {item.name}
          </span>
          {item.description && (
            <span className="truncate text-xs text-foreground-muted">{item.description}</span>
          )}
        </Column>
        {item.badge && (
          // Wind's badge styling on a span rather than <Badge>, which renders a
          // div: a button only admits phrasing content, so a div here would be
          // invalid markup. Sharing `badgeVariants` keeps the look in step.
          <span
            className={cn(
              badgeVariants({ variant: 'outline' }),
              'shrink-0 rounded border-border px-1 py-1 text-[8px] uppercase text-foreground-muted'
            )}
            data-testid="list-item-badge"
          >
            {item.badge}
          </span>
        )}
        {item.trailingIcon && !item.children && (
          <span data-testid="list-item-trailing-icon" className="flex shrink-0">
            <CanvasIcon
              icon={item.trailingIcon.name}
              size={16}
              color={item.trailingIcon.color ?? 'var(--canvas-foreground-de-emp)'}
            />
          </span>
        )}
        {!!item.children && (
          <CanvasIcon icon="chevron-right" size={16} color="var(--canvas-foreground-de-emp)" />
        )}
        <span id={descriptionId} hidden>
          {description}
        </span>
      </motion.button>
    );

    return (
      <CanvasTooltip
        key={item.id}
        content={
          <div className="flex flex-col gap-0.5">
            <span className="text-sm">{item.name}</span>
            {!!item.description && (
              <span className="text-xs text-foreground-muted">{item.description}</span>
            )}
            {!!item.detail && <span className="text-xs">{item.detail}</span>}
          </div>
        }
        placement="right"
        delay
        isOpen={(isActive && keyboardNav) || undefined}
        hide={(keyboardNav && !isActive) || undefined}
        contentClassName="max-w-64"
        disableSkipDelay
      >
        {button}
      </CanvasTooltip>
    );
  }
) as <T extends ListItem>(props: RowComponentProps<ListViewRowProps<T>>) => React.ReactElement;

export interface ListViewHandle<T extends ListItem = ListItem> {
  renderedItems: RenderItem<T>[];
}

interface ListViewProps<T extends ListItem> {
  items: T[];
  activeIndex?: number;
  listRef?: React.RefObject<ListImperativeAPI | null>;
  /** Multiplier for the row heights. Default 1. */
  rowScale?: number;
  onItemClick: (item: T, index: number) => void;
  onItemHover?: (item: T) => void;
  onScroll?: React.UIEventHandler<HTMLDivElement>;
  emptyStateMessage?: string;
  emptyStateIcon?: string;
  /**
   * Custom render for the empty state. When provided, fully replaces the
   * default Column + icon + message layout — `emptyStateIcon` and
   * `emptyStateMessage` are ignored. Loading paths still take precedence:
   * the prop is not invoked while `isLoading` or `loadingSkeleton` produce
   * placeholder rows.
   */
  renderEmptyState?: () => React.ReactElement | null;
  isLoading?: boolean;
  /**
   * A newer answer for the current `items` is on its way (a search request is
   * in flight). Unlike `isLoading`, rows stay enabled and at full opacity so
   * the previous list remains usable; the listbox is marked `aria-busy` and,
   * when `items` is empty, skeleton rows stand in until the answer lands.
   */
  searchPending?: boolean;
  keyboardNav: boolean;
  enableSections?: boolean;
  /**
   * Render skeleton placeholder rows when `items` is empty, independent of
   * `isLoading`. Accepts the same shape as {@link ListItem.childrenLoading}.
   * Use this when you want to show "more on the way" without disabling the
   * rest of the panel (which `isLoading` does via the `.loading` row class).
   */
  loadingSkeleton?: boolean | ChildrenLoadingSpec;
  /**
   * Called with whether the listbox is mounted, as it gives way to the empty
   * state and back, so a controlling combobox can keep `aria-controls` valid.
   */
  onListboxPresenceChange?: (present: boolean) => void;
  /** Accessible name of the listbox, such as the toolbox title. */
  listboxLabel?: string;
  /**
   * Puts every row under this one section header. Takes precedence over
   * `enableSections` and the items' own `section` and `dividerBefore`.
   */
  heading?: string;
}

/**
 * Skeleton row used for the {@link ListItem.childrenLoading} drill-in path
 * and the legacy `isLoading && items.length === 0` empty-state. Mirrors a
 * real row's geometry — 24×24 icon tile + single name line — so the layout
 * stays stable when real items take over.
 */
const ListItemSkeleton = () => (
  <div
    // The same scale and tile size as a real row in a host profile (`--toolbox-row-scale`).
    className="flex items-center gap-2.5 h-[calc(var(--spacing)*8*var(--toolbox-row-scale,1))] px-1.5"
    role="presentation"
    aria-hidden="true"
    data-testid="list-item-skeleton"
  >
    <Skeleton className="size-[var(--toolbox-icon-tile,calc(var(--spacing)*6))] shrink-0 rounded-md future:rounded-lg" />
    <Skeleton className="h-3.5 w-1/2" />
  </div>
);

const ListViewInner = forwardRef(function ListView<T extends ListItem>(
  {
    items,
    activeIndex = -1,
    listRef,
    rowScale = 1,
    onItemClick,
    onItemHover,
    onScroll,
    emptyStateMessage = 'No items found',
    emptyStateIcon = 'search-x',
    renderEmptyState,
    isLoading = false,
    searchPending = false,
    keyboardNav,
    enableSections = true,
    loadingSkeleton,
    onListboxPresenceChange,
    listboxLabel,
    heading,
  }: ListViewProps<T>,
  ref: React.Ref<ListViewHandle<T>>
) {
  const { isDarkMode } = useCanvasTheme();

  // The legacy `isLoading && items.length === 0` empty-state path is preserved
  // by falling through to a `true` spec, which `buildRenderedItems` turns into
  // 3 default skeleton rows. A pending search over an empty list takes the
  // same path, so a stale "no results" message never shows for a query that
  // has not been answered yet.
  const activeSkeleton =
    loadingSkeleton ?? ((isLoading || searchPending) && items.length === 0 ? true : undefined);

  const renderedItems = useMemo((): RenderItem<T>[] => {
    if (!heading) return buildRenderedItems(items, enableSections, activeSkeleton);
    if (items.length === 0) return buildRenderedItems(items, false, activeSkeleton);
    return [
      { type: 'section', sectionName: heading, first: true },
      ...buildRenderedItems(items, false, activeSkeleton).map((renderItem) =>
        renderItem.type === 'item' ? { ...renderItem, sectionName: heading } : renderItem
      ),
    ];
  }, [items, enableSections, activeSkeleton, heading]);

  useImperativeHandle(ref, () => ({ renderedItems }), [renderedItems]);

  const hasListbox = renderedItems.length > 0;
  useEffect(() => {
    onListboxPresenceChange?.(hasListbox);
  }, [hasListbox, onListboxPresenceChange]);

  const rowProps = useMemo(
    () => ({
      renderedItems,
      activeIndex,
      keyboardNav,
      isLoading,
      isDarkMode,
      onItemClick,
      onItemHover,
    }),
    [renderedItems, activeIndex, keyboardNav, isLoading, isDarkMode, onItemClick, onItemHover]
  );

  // React-window needs row heights as numbers, so a host profile
  // (`.studio-desktop`) gives a scale in `--toolbox-row-scale`. The Toolbox reads it and passes `rowScale`.
  // The row has `box-border` and the height from react-window, so the 4px padding does not add to it.
  // In that profile the icon tile is 20px (`--toolbox-icon-tile`), which is less than the 24px row.

  const getRowHeight = useCallback(
    (index: number) => {
      const renderItem = renderedItems[index];
      const height = getRenderItemHeight(renderItem);
      // The first section header has 8px of padding and one 14px line of text, so its 22px are
      // the minimum. A smaller slot puts the text above the list. The other section headers have
      // 12px of top padding, which takes the difference.
      if (renderItem?.type === 'section' && renderItem.first) return height;
      const scaled = Math.round(height * rowScale);
      // A row with a description has two lines of text. Keep enough height for them at a small scale.
      return height === ROW_HEIGHT_ITEM_TWO_LINE
        ? Math.max(scaled, MIN_ROW_HEIGHT_TWO_LINE)
        : scaled;
    },
    [renderedItems, rowScale]
  );

  // Show empty state when nothing would render — neither real items nor
  // skeleton placeholders. Loading-driven paths above keep `renderedItems`
  // non-empty (skeleton rows), so renderEmptyState is naturally bypassed.
  if (!hasListbox) {
    if (renderEmptyState) return renderEmptyState();
    return (
      // Fills whatever height the Toolbox leaves (it can be capped) and scrolls rather than clip;
      // auto margins centre the message without hiding its top when it overflows.
      <div data-testid="toolbox-empty-state" className="flex min-h-0 flex-1 overflow-y-auto">
        <Column align="center" gap={10} style={{ margin: 'auto' }}>
          <CanvasIcon icon={emptyStateIcon} size={48} color="var(--canvas-foreground-de-emp)" />
          <span className="text-xs text-foreground-muted">{emptyStateMessage}</span>
        </Column>
      </div>
    );
  }

  return (
    <List
      id={TOOLBOX_LISTBOX_ID}
      className={LIST_SCROLLBAR_CLASS}
      role="listbox"
      aria-label={listboxLabel}
      // Chrome makes a scrolling list a Tab stop, but the options are driven from the search
      // field (aria-activedescendant), so the list itself must not take keyboard focus.
      tabIndex={-1}
      // Signal "list is being updated" to assistive tech while skeleton
      // sentinels are rendered in place of real items or a search is pending.
      aria-busy={activeSkeleton || searchPending ? true : undefined}
      listRef={listRef}
      rowProps={rowProps}
      rowComponent={ListViewRow}
      rowCount={renderedItems.length}
      rowHeight={getRowHeight}
      overscanCount={20}
      onScroll={onScroll}
    />
  );
});

export const ListView = memo(ListViewInner) as <T extends ListItem>(
  props: ListViewProps<T> & { ref?: React.Ref<ListViewHandle<T>> }
) => React.ReactElement | null;
