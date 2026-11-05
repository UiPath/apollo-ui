// Layout, sizing and timing constants for the grid.

/** What an empty value cell shows; consumers reuse it for a never-run result. */
export const EMPTY_VALUE_DASH = '—';
/** Fixed gutter: the row-number (`#`) column. Never flexes, never resizes. */
export const ROW_NUMBER_WIDTH = 52;
/** No column can be dragged narrower than this; there is no maximum. */
export const MIN_COLUMN_WIDTH = 80;
/**
 * Default body row height: a cell surface plus its 1px bottom border. Fixed, not measured — spacer
 * sizes, window ranges, drag boundaries and keyboard scroll targets are all derived from it.
 */
export const BODY_ROW_HEIGHT_PX = 40;
/** The body row height in a compact host (Studio Desktop): the host row height. */
export const COMPACT_BODY_ROW_HEIGHT_PX = 24;
/**
 * The default body row height for the host page: `COMPACT_BODY_ROW_HEIGHT_PX` when the host asks
 * for compact controls (`data-density="compact"` on `<body>`), else `BODY_ROW_HEIGHT_PX`. The window
 * arithmetic needs a number, so a CSS variable is not enough.
 */
export const defaultBodyRowHeightPx = (): number =>
  // The same test as `hostIsCompact` of the Material theme, which the decision table must not import.
  typeof document !== 'undefined' && document.body?.getAttribute('data-density') === 'compact'
    ? COMPACT_BODY_ROW_HEIGHT_PX
    : BODY_ROW_HEIGHT_PX;
/**
 * The shortest body row a cell under review draws on two lines: its old value or note above or below
 * its value, two 17px lines and the 1px bottom border. A shorter row, such as the compact host's,
 * keeps the cell on one line (see `GridCell`).
 */
export const TWO_LINE_MIN_ROW_HEIGHT_PX = 35;
/** The inert band drawn between two column groups */
export const GROUP_SEPARATOR_WIDTH_PX = 30;
/** Assumed column width for window fill estimates before real offsets resolve. */
export const COLUMN_ESTIMATE_PX = 220;
/** Per arrow-key press when a column-resize handle is focused. */
export const COLUMN_RESIZE_KEYBOARD_STEP = 16;
export const DEFAULT_ROW_OVERSCAN = 30;
export const DEFAULT_COLUMN_OVERSCAN = 8;
/** Assumed viewport size before the scroll container has been measured. */
export const FALLBACK_ROW_VIEWPORT_PX = 800;
export const FALLBACK_COLUMN_VIEWPORT_PX = 1600;
/** Scrolls a stop just far enough to show it, and not at all when it is already in view. */
export const NEAREST: ScrollIntoViewOptions = { block: 'nearest', inline: 'nearest' };
/** Distance from a viewport edge inside which a drag starts autoscrolling. */
export const AUTOSCROLL_EDGE_PX = 32;
/** Scroll advance per autoscroll frame. */
export const AUTOSCROLL_STEP_PX = 14;

/** How far below and right of the pointer a dragged rule's copy sits, clear of the drop line. */
export const RULE_DRAG_PREVIEW_OFFSET_PX = 12;
