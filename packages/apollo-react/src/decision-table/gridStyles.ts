import { cn } from '@uipath/apollo-wind';
import type { CSSProperties } from 'react';
import type { CellEdge } from './gridTypes';

/**
 * The grid's class-string vocabulary. The grid renders its own chrome (header rows, resize
 * handles, drop indicator) from these; the body classes are exported so consumer-rendered rows
 * and affordances share one look with the chrome around them.
 */

/**
 * The scroll container, drawn as a rounded card inset from its pane. Its height follows the rows, up
 * to the pane's, so a short table is not a box of empty space. The card's border is the table's outer
 * edge, which is why the last row and column drop their own (`TABLE_EDGE_CLASS`); short of the card,
 * the table draws its right edge itself (`TABLE_HUG_EDGE_CLASS`).
 */
export const GRID_FRAME_CLASS =
  'group/grid relative m-3 min-h-0 flex-initial overflow-auto rounded-lg border border-border-de-emp/60 bg-background outline-none select-none';

/** Fills the pane around the card, so a press below a short table is still a press on the grid's blank area. */
export const GRID_PANE_CLASS = 'flex min-h-0 flex-1 flex-col';

/** Drops the edges the frame already draws, whichever row and column end the table. */
export const TABLE_EDGE_CLASS =
  '[&_tr>*:last-child]:border-r-0 [&>tbody>tr:last-child>*]:border-b-0';

/**
 * The right edge of a table narrower than its frame, where the frame's border is no longer it. Drawn
 * outside the table, so once the table reaches the frame the scroll container clips it rather than
 * doubling the frame's line.
 */
export const TABLE_HUG_EDGE_CLASS =
  'shadow-[1px_0_0_0_color-mix(in_srgb,var(--color-border-de-emp)_60%,transparent)]';

/**
 * The row or column being dragged leaves a blank slot in the gap: its cells keep their lines and
 * fill, but not their content, until it is dropped.
 */
export const DRAG_SOURCE_CLASS = cn(
  '[&>tbody>tr[data-drag-source]>*]:text-transparent [&>tbody>tr[data-drag-source]>*>*]:invisible',
  '[&_:is(th,td)[data-drag-source]]:text-transparent [&_:is(th,td)[data-drag-source]>*]:invisible'
);

/**
 * The dragged unit's floating copy, under the drop line. No overflow boundary, which would unstick
 * its pinned cells: the drag cuts it at the header's foot with a clip-path instead. Its body is
 * opaque, as plain body cells are not, so the cells it passes over don't show through.
 */
export const DRAG_PREVIEW_CLASS =
  'pointer-events-none absolute top-0 left-0 z-4 empty:hidden shadow-[var(--shadow-dp-8,0_6px_20px_rgb(0_0_0/18%))] ring-1 ring-primary/40 [&_tbody]:bg-background';

/**
 * The lines between cells, all barely there so the table breathes: rows at 60% of the de-emphasised
 * border, columns at 50%. Edges are set separately so a cell can keep one and drop the other.
 */
const GRID_LINE_V_CLASS = 'border-r border-r-border-de-emp/50';
const GRID_LINE_H_CLASS = 'border-b border-b-border-de-emp/60';
/**
 * Under the header: the de-emphasised border at full strength, as the band boundary is, with a shadow
 * once rows scroll under it (`data-scrolled`). Black, as Apollo's elevations are: a shadow mixed
 * from the foreground reads as a light halo on a dark theme.
 */
const HEADER_LINE_CLASS = cn(
  'border-b border-b-border-de-emp',
  'after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-1.5 after:opacity-0 after:transition-opacity after:duration-150',
  'after:bg-[linear-gradient(to_bottom,rgb(0_0_0/8%),transparent)]',
  'group-data-[scrolled=true]/grid:after:opacity-100'
);

/**
 * The hovered row's wash: one element the table moves over the row (`useRowHover`), above the
 * body's cells and below the sticky header. `will-change` keeps the move on the compositor.
 */
export const ROW_HOVER_OVERLAY_CLASS =
  'pointer-events-none absolute top-0 left-0 z-1 will-change-transform bg-[color-mix(in_srgb,var(--color-foreground)_4%,transparent)]';

/**
 * The gutter lifts above the overlay while hovered (for its "+"), so it washes itself then, in the
 * same tint.
 */
const ROW_HOVER_GUTTER_CLASS =
  'hover:inset-shadow-[0_0_0_100vmax_color-mix(in_srgb,var(--color-foreground)_4%,transparent)]';

/** Sticky header chrome, shared by the group row and the label row. */
const STICKY_HEADER_CLASS = 'sticky z-3 bg-background';

/**
 * Layers, bottom up: pinned body cells (1); sticky headers (3); a hovered row number, so the "+"
 * on its top edge paints over the row above and the header, and the drag preview (4); pinned
 * header cells and the corner, and the hovered first row number, whose "+" straddles the corner
 * (5); the drop line (6).
 */
export const PINNED_HEADER_Z_CLASS = 'z-5';
export const DROP_INDICATOR_Z_CLASS = 'z-6';

/**
 * The group (caption) row is 33px — 32 inside plus its bottom line, as in the design — and the label
 * row sticks that far down, so the two numbers change together. Compact density: both are at most
 * the host header height.
 */
const GROUP_ROW_HEIGHT_CLASS = 'h-[min(33px,var(--apollo-header-height,33px))]';
const HEADER_ROW_TOP_CLASS = 'top-[min(33px,var(--apollo-header-height,33px))]';

/** A group row cell; the group's colour identity comes from its `toneClassName`. */
export const GROUP_CELL_CLASS = cn(
  STICKY_HEADER_CLASS,
  'top-0',
  GROUP_ROW_HEIGHT_CLASS,
  GRID_LINE_V_CLASS,
  GRID_LINE_H_CLASS,
  // `align-middle` stated, not inherited: a host that resets `th` to top would otherwise lift the caption.
  'px-2 py-0 text-left align-middle text-xs font-semibold'
);

/** The group row above ungrouped columns and the gutters. */
export const GROUP_GUTTER_CLASS = cn(
  STICKY_HEADER_CLASS,
  'top-0',
  GROUP_ROW_HEIGHT_CLASS,
  GRID_LINE_V_CLASS,
  GRID_LINE_H_CLASS
);

/** The input band's fill for the breadcrumb point. Keep in sync with `GROUP_TONE_CLASS.inputs`, which Tailwind needs as a literal. */
const INPUT_BAND_FILL = 'color-mix(in srgb, var(--color-primary) 8%, var(--color-background))';

const breadcrumbEdge = (direction: string) =>
  `linear-gradient(${direction}, ${INPUT_BAND_FILL} calc(50% - 0.5px), var(--color-border-de-emp) 50%, transparent calc(50% + 0.5px))`;

/** The point joining the input band to the output band: the input fill as two triangles, each with a hairline on its slanted edge. */
export const BREADCRUMB_POINT_STYLE: CSSProperties = {
  backgroundImage: `${breadcrumbEdge('to top right')}, ${breadcrumbEdge('to bottom right')}`,
  backgroundSize: '10px 50%',
  backgroundPosition: '0 0, 0 100%',
  backgroundRepeat: 'no-repeat',
  paddingLeft: 18,
};

/**
 * The output band's teal, set as `--grid-output-hue` on the element that uses it; every output
 * colour (caption, fill, body tint) is mixed from it, as the input side is from primary. Apollo has
 * no theme-aware teal, so cyan-700 is mixed with the foreground: darker on a light theme, lighter on
 * a dark one, legible as caption text on both.
 */
export const OUTPUT_HUE_CLASS =
  '[--grid-output-hue:color-mix(in_srgb,var(--color-cyan-700)_75%,var(--color-foreground))]';

/**
 * The standard group tones (`GridColumnGroup.toneClassName` values): a caption in the band's hue
 * over a light fill of it. Inputs take the theme's primary blue; outputs the teal above.
 */
export const GROUP_TONE_CLASS = {
  annotation: 'text-foreground-de-emp',
  inputs: 'text-primary bg-[color-mix(in_srgb,var(--color-primary)_8%,var(--color-background))]',
  outputs: cn(
    OUTPUT_HUE_CLASS,
    'text-[var(--grid-output-hue)] bg-[color-mix(in_srgb,var(--grid-output-hue)_8%,var(--color-background))]'
  ),
} as const;

export const OUTPUT_BAND_DOT_CLASS = cn(OUTPUT_HUE_CLASS, 'bg-[var(--grid-output-hue)]');

/**
 * The full-strength line closing the inputs band, on its last column's header and every row. Sets only
 * the colour, so the cell must already draw `border-r`.
 */
export const BAND_BOUNDARY_CLASS = 'border-r-border-de-emp';

/**
 * The inert band between two column groups. Neutral down its whole height, so it reads as chrome
 * between the two bands' hues rather than as a third.
 */
export const SEPARATOR_GROUP_CELL_CLASS = cn(
  STICKY_HEADER_CLASS,
  'top-0',
  GROUP_ROW_HEIGHT_CLASS,
  GRID_LINE_H_CLASS,
  'bg-[color-mix(in_srgb,var(--color-foreground-de-emp)_8%,var(--color-background))]',
  // Closes the band beyond it. The left edge needs nothing: the band cell before this one draws
  // its own right border, and `border-separate` would paint the pair as 2px.
  GRID_LINE_V_CLASS
);

/** Header row — as neutral as the band row above it. */
export const SEPARATOR_HEADER_CELL_CLASS = cn(
  STICKY_HEADER_CLASS,
  HEADER_ROW_TOP_CLASS,
  HEADER_LINE_CLASS,
  'bg-[color-mix(in_srgb,var(--color-foreground-de-emp)_5%,var(--color-background))]',
  'text-center align-middle text-foreground-de-emp',
  // As in the band row: the header before this one draws the left edge, this draws the right.
  GRID_LINE_V_CLASS
);

/** A separator column's body cells. */
export const SEPARATOR_BODY_CELL_CLASS = cn(
  GRID_LINE_V_CLASS,
  GRID_LINE_H_CLASS,
  'bg-[color-mix(in_srgb,var(--color-foreground-de-emp)_5%,var(--color-background))]'
);

/**
 * A marked row's wash on its separator and gutters. An overlay rather than a fill, as `IN_RANGE_CLASS` is, so
 * the band shows through and the row reads as one wash across it. Same strengths as the cells' `CELL_MARK_CLASS`.
 * A rule added or deleted keeps its change's wash alone, as its cells do; an updated rule keeps the
 * tone, which its unchanged cells still show.
 */
export const ROW_MARK_OVERLAY_CLASS = [
  'group-data-[tone=success]/row:[&:not([data-change=add]_*,[data-change=delete]_*)]:bg-[image:linear-gradient(color-mix(in_srgb,var(--color-success-icon)_15%,transparent),color-mix(in_srgb,var(--color-success-icon)_15%,transparent))]',
  'group-data-[tone=error]/row:[&:not([data-change=add]_*,[data-change=delete]_*)]:bg-[image:linear-gradient(color-mix(in_srgb,var(--color-error-icon)_5%,transparent),color-mix(in_srgb,var(--color-error-icon)_5%,transparent))]',
  'group-data-[tone=warning]/row:[&:not([data-change=add]_*,[data-change=delete]_*)]:bg-[image:linear-gradient(color-mix(in_srgb,var(--color-warning-icon)_5%,transparent),color-mix(in_srgb,var(--color-warning-icon)_5%,transparent))]',
].join(' ');

/**
 * The class that drops one border, by edge — what `GridColumnGroup.omitCellBorders` resolves to.
 * Written out per edge because Tailwind's scanner only sees complete class strings.
 */
export const OMIT_BORDER_CLASS = {
  top: 'border-t-0',
  right: 'border-r-0',
  bottom: 'border-b-0',
  left: 'border-l-0',
} as const satisfies Record<CellEdge, string>;

/**
 * The left edge of a column frozen to the right of the grid
 * (a trailing gutter, a trailing result column).
 */
const FROZEN_LEFT_EDGE_CLASS =
  'shadow-[-1px_0_0_0_color-mix(in_srgb,var(--color-border-de-emp)_60%,transparent)]';

/** Body tint carried by every output cell, so the outputs read as one band down the table. */
export const OUTPUT_CELL_TINT_CLASS = cn(
  OUTPUT_HUE_CLASS,
  'bg-[color-mix(in_srgb,var(--grid-output-hue)_4%,var(--color-background))]'
);

/** A body cell's lines; consumers add their own fill and padding. */
export const BODY_CELL_CLASS = cn(GRID_LINE_V_CLASS, GRID_LINE_H_CLASS, 'p-0');

export const FROZEN_RIGHT_CELL_CLASS = cn(
  BODY_CELL_CLASS,
  'sticky right-0 z-1 bg-background',
  FROZEN_LEFT_EDGE_CLASS
);

/**
 * A marked cell's wash, from its own `data-tone` or its row's. The `:not([data-tone])` guard makes
 * the two selectors disjoint, so every cell matches exactly one of them. A change under review takes
 * the wash instead (`CELL_CHANGE_CLASS`): the guard also skips a cell with a change of its own, or in
 * a rule added or deleted whole, and the tone keeps its glyph and title. The hue is an apollo-core
 * `--color-*-icon`, which resolves on every element under the theme class.
 */
export const CELL_MARK_CLASS = [
  'group-data-[tone=success]/row:[&:not([data-tone],[data-change],[data-change=add]_*,[data-change=delete]_*)]:bg-[color-mix(in_srgb,var(--color-success-icon)_15%,var(--color-background))]',
  'group-data-[tone=error]/row:[&:not([data-tone],[data-change],[data-change=add]_*,[data-change=delete]_*)]:bg-[color-mix(in_srgb,var(--color-error-icon)_5%,var(--color-background))]',
  'group-data-[tone=warning]/row:[&:not([data-tone],[data-change],[data-change=add]_*,[data-change=delete]_*)]:bg-[color-mix(in_srgb,var(--color-warning-icon)_5%,var(--color-background))]',
  'group-data-[dim=true]/row:text-foreground-de-emp',
  'data-[tone=success]:[&:not([data-change],[data-change=add]_*,[data-change=delete]_*)]:bg-[color-mix(in_srgb,var(--color-success-icon)_10%,var(--color-background))]',
  'data-[tone=error]:[&:not([data-change],[data-change=add]_*,[data-change=delete]_*)]:bg-[color-mix(in_srgb,var(--color-error-icon)_10%,var(--color-background))]',
  'data-[tone=warning]:[&:not([data-change],[data-change=add]_*,[data-change=delete]_*)]:bg-[color-mix(in_srgb,var(--color-warning-icon)_10%,var(--color-background))]',
].join(' ');

/**
 * A change under review, from the cell's own `data-change` or its row's: green for an added rule or
 * column, red and struck through for a deleted one, amber for each cell an update rewrote. The row's
 * selectors skip a cell with a change of its own, so the two are disjoint as `CELL_MARK_CLASS`'s are
 * and the cell's own wins by rule, not by the order Tailwind emits them. The hues are the text view's
 * (`CHANGED_CHIP_CLASS`, `ROW_CHANGE_CLASS`), which a test holds them to.
 */
export const CELL_CHANGE_CLASS = [
  'data-[change=add]:bg-[color-mix(in_srgb,var(--color-success-icon)_12%,var(--color-background))]',
  'data-[change=update]:bg-[color-mix(in_srgb,var(--color-warning-icon)_18%,var(--color-background))]',
  'data-[change=delete]:bg-[color-mix(in_srgb,var(--color-error-icon)_8%,var(--color-background))]',
  'data-[change=delete]:text-foreground-de-emp data-[change=delete]:line-through',
  'group-data-[change=add]/row:not-data-[change]:bg-[color-mix(in_srgb,var(--color-success-icon)_12%,var(--color-background))]',
  'group-data-[change=delete]/row:not-data-[change]:bg-[color-mix(in_srgb,var(--color-error-icon)_8%,var(--color-background))]',
  'group-data-[change=delete]/row:not-data-[change]:text-foreground-de-emp group-data-[change=delete]/row:not-data-[change]:line-through',
  // A replaced rule's old and new halves read as one block, with no grid line between them.
  'group-data-[pair=old]/row:border-b-transparent',
].join(' ');

/**
 * A row under review, on the consumer's `<tr>`: a moved rule and the row for the place it left,
 * outlined together while either is hovered (`data-link-hover`), in grey, as blue means selected.
 * An outline on the row runs unbroken past every cell's grid line and closes at both ends, where
 * one drawn per cell would stop at each.
 */
export const LINKED_ROW_CLASS =
  'data-[link-hover]:outline-1 data-[link-hover]:-outline-offset-1 data-[link-hover]:outline-foreground-de-emp';

/**
 * The linked row's outline across a sticky cell, a pinned column's or the gutter: a positioned, opaque
 * cell paints over its row's outline, so it draws the outline's top and bottom over itself, out to its
 * own grid lines so they meet the row's. On a pseudo-element, so the cell's own hover, selection and
 * range shadows stay as they are. GridCell carries it when pinned; a consumer's own sticky cells add it.
 */
export const LINKED_STICKY_CELL_CLASS = [
  "group-data-[link-hover]/row:after:pointer-events-none group-data-[link-hover]/row:after:absolute group-data-[link-hover]/row:after:content-['']",
  'group-data-[link-hover]/row:after:top-0 group-data-[link-hover]/row:after:-right-px group-data-[link-hover]/row:after:-bottom-px group-data-[link-hover]/row:after:left-0',
  'group-data-[link-hover]/row:after:border-y group-data-[link-hover]/row:after:border-foreground-de-emp',
  // The table's last row has no bottom grid line to reach over (`TABLE_EDGE_CLASS`), so its line stays in the cell.
  'group-data-[link-hover]/row:group-last/row:after:bottom-0',
].join(' ');

/**
 * A changed column's header, in the same hues as its cells. A deleted one needs only the strike: every
 * header's text is already muted, as a deleted cell's turns.
 */
export const HEADER_CHANGE_CLASS = [
  'data-[change=add]:bg-[color-mix(in_srgb,var(--color-success-icon)_12%,var(--color-background))]',
  'data-[change=update]:bg-[color-mix(in_srgb,var(--color-warning-icon)_18%,var(--color-background))]',
  'data-[change=delete]:bg-[color-mix(in_srgb,var(--color-error-icon)_8%,var(--color-background))] data-[change=delete]:line-through',
].join(' ');

/**
 * A changed row's gutter: its wash, rail and number, coloured as the text view's are, and the left end
 * of a linked row's outline. Complete without `CELL_CHANGE_CLASS`, whose muted deleted text would grey
 * the number. A change wins over a tone's rail.
 */
export const ROW_GUTTER_CHANGE_CLASS = [
  'group-data-[change=add]/row:bg-[color-mix(in_srgb,var(--color-success-icon)_12%,var(--color-background))]',
  'group-data-[change=delete]/row:bg-[color-mix(in_srgb,var(--color-error-icon)_8%,var(--color-background))]',
  'group-data-[change]/row:border-l-2 group-data-[change]/row:font-semibold',
  'group-data-[change=add]/row:border-l-success group-data-[change=add]/row:text-success',
  'group-data-[change=update]/row:border-l-warning-icon group-data-[change=update]/row:text-warning-text',
  'group-data-[change=delete]/row:border-l-error group-data-[change=delete]/row:text-error group-data-[change=delete]/row:line-through',
  'group-data-[pair=old]/row:border-b-transparent',
  LINKED_STICKY_CELL_CLASS,
  'group-data-[link-hover]/row:after:border-l',
].join(' ');

/** A short note under a cell's text, such as how far its rule moved, as small as a column's old name. */
export const CELL_NOTE_CLASS =
  'block max-w-full truncate text-xs leading-4 font-normal text-foreground-de-emp';

/** A changed column's old name or subtitle, struck through above the one it has now. */
export const PREVIOUS_HEADER_TEXT_CLASS =
  'block truncate text-xs font-normal text-foreground-de-emp line-through decoration-foreground-de-emp';

/**
 * A cell with a second line, its old value or a note, in the one-line row's height: two 17px lines
 * need 34px, so `GridCell` uses it only in a row of `TWO_LINE_MIN_ROW_HEIGHT_PX` or more.
 */
export const TWO_LINE_CELL_SURFACE_CLASS = 'flex-col items-start justify-center py-0';

/** The text an updated cell held, struck through above what it holds now, at the cell's own size. */
export const PREVIOUS_CELL_TEXT_CLASS =
  'block max-w-full truncate text-sm leading-[17px] font-normal text-foreground-de-emp line-through decoration-foreground-de-emp';

/**
 * The old value in a row too short for two lines: struck through ahead of the value, on its line, and
 * capped at half the cell so the value it was replaced by stays in view.
 */
export const PREVIOUS_INLINE_CELL_TEXT_CLASS =
  'mr-1.5 min-w-0 max-w-1/2 shrink-0 truncate font-normal text-foreground-de-emp line-through decoration-foreground-de-emp';

/** A marked row's rail and number, in the gutter beside it; a change under review takes the rail instead. */
export const ROW_GUTTER_MARK_CLASS = [
  'group-data-[tone=success]/row:group-not-data-[change]/row:border-l-2 group-data-[tone=success]/row:group-not-data-[change]/row:border-l-success',
  'group-data-[tone=success]/row:group-not-data-[change]/row:font-semibold group-data-[tone=success]/row:group-not-data-[change]/row:text-success',
  'group-data-[tone=error]/row:group-not-data-[change]/row:border-l-2 group-data-[tone=error]/row:group-not-data-[change]/row:border-l-error group-data-[tone=error]/row:group-not-data-[change]/row:text-error',
  'group-data-[tone=warning]/row:group-not-data-[change]/row:border-l-2 group-data-[tone=warning]/row:group-not-data-[change]/row:border-l-warning group-data-[tone=warning]/row:group-not-data-[change]/row:text-warning',
  'group-data-[dim=true]/row:text-foreground-de-emp',
].join(' ');

/** A column header: no fill, muted medium-weight labels, the stronger line beneath. */
export const HEADER_CELL_CLASS = cn(
  STICKY_HEADER_CLASS,
  HEADER_ROW_TOP_CLASS,
  GRID_LINE_V_CLASS,
  HEADER_LINE_CLASS,
  'px-2 py-[calc(var(--spacing)*2_-_var(--apollo-control-trim,0px))] text-left align-top text-foreground-de-emp'
);

/** The top-left corner over the row numbers, one cell spanning every header row. */
export const TOP_LEFT_CORNER_CELL_CLASS = cn(
  STICKY_HEADER_CLASS,
  'top-0 left-0',
  PINNED_HEADER_Z_CLASS,
  GRID_LINE_V_CLASS,
  HEADER_LINE_CLASS,
  'p-0 text-center align-middle text-foreground-de-emp'
);

export const FROZEN_RIGHT_HEADER_CELL_CLASS = cn(
  HEADER_CELL_CLASS,
  'right-0',
  PINNED_HEADER_Z_CLASS,
  FROZEN_LEFT_EDGE_CLASS
);

export const FROZEN_RIGHT_GROUP_CELL_CLASS = cn(
  GROUP_GUTTER_CLASS,
  'right-0',
  PINNED_HEADER_Z_CLASS,
  FROZEN_LEFT_EDGE_CLASS
);

/**
 * A band's caption and its "+", on one line and no wider than the band: a narrow band truncates the
 * caption so the "+" stays in it. Sticky, so while any of the band is in view its caption is too, held
 * just past the pinned columns (the grid publishes where they end as `--grid-pinned-left`) at the band
 * cell's own inset. The band cell is its containing block, so as the band scrolls out its right edge
 * pushes the caption with it and the next band's caption takes the place.
 */
export const BAND_LABEL_ROW_CLASS =
  'sticky left-[calc(var(--grid-pinned-left,0px)+0.5rem)] flex w-fit max-w-full items-center gap-2 whitespace-nowrap';

/** The label row inside a header cell: the name, and its mark. */
export const HEADER_LABEL_ROW_CLASS = 'flex items-center justify-between gap-1 text-xs font-medium';

/**
 * The resize affordance: a wide invisible grab strip with a thin visible line inside it, so the
 * pointer target is forgiving while the border stays hairline.
 */
export const RESIZE_HANDLE_CLASS = [
  'absolute top-0 -right-0.75 z-3 h-full w-1.5 cursor-col-resize touch-none focus-visible:outline-none',
  "after:absolute after:top-0 after:right-0.75 after:h-full after:w-0.5 after:bg-transparent after:content-['']",
  'hover:after:bg-primary focus-visible:after:bg-primary',
].join(' ');

/**
 * Where an insert "+" also sits on the header's edge: the handle starts below the name line,
 * leaving it that stretch.
 */
export const RESIZE_HANDLE_BELOW_INSERT_CLASS = 'top-6 h-[calc(100%-1.5rem)]';

/**
 * The row-number gutter, pinned to the left edge. Sticky makes it a stacking context, so it lifts
 * while hovered, or the "+" on its top edge paints under the row above. The first row's lifts to
 * the corner's level, which its "+" straddles; the body comes later in the DOM, so it paints over.
 */
export const ROW_NUMBER_CELL_CLASS = cn(
  'group/gutter sticky left-0 z-1 bg-background px-1 text-center align-middle whitespace-nowrap text-foreground-de-emp',
  GRID_LINE_V_CLASS,
  GRID_LINE_H_CLASS,
  ROW_HOVER_GUTTER_CLASS,
  'hover:z-4 focus-within:z-4',
  'data-[row=0]:hover:z-5 data-[row=0]:focus-within:z-5'
);

/**
 * 14px, a step above the 12px body text, since mono faces tend to run small. The line height stays
 * the cell surface's 17px, which the built-in editor inherits from the cell along with the font.
 */
export const MONO_CELL_TEXT_CLASS = 'font-mono text-sm leading-[17px]';

/**
 * Every reveal below marks its `opacity-100`: a sibling micro-frontend publishes `opacity-0`
 * unlayered into the shared document, and an unlayered declaration outranks a layered utility
 * whatever its selector, so the resting state would win over the hover.
 */

/** A drag indicator's pill; each one adds where it sits and the hover that reveals it. */
const DRAG_INDICATOR_BASE_CLASS =
  'absolute cursor-grab rounded-full bg-border opacity-0 hover:bg-primary';

/**
 * An insert's line, shown while its "+" is pointed at or has keyboard focus; each one adds its
 * geometry. Not on mouse focus: a clicked "+" keeps focus, and its line would stay lit after.
 */
const INSERT_LINE_BASE_CLASS =
  'pointer-events-none absolute bg-primary opacity-0 group-hover/insert:opacity-100! group-has-[:focus-visible]/insert:opacity-100!';

/** An insert's "+"; each one adds the hover that reveals it, and takes presses only once revealed. */
const INSERT_BUTTON_BASE_CLASS =
  'absolute top-1/2 left-1/2 inline-flex size-3.5 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full ' +
  'border border-border bg-background p-0 text-foreground-de-emp opacity-0 hover:border-primary hover:bg-primary hover:text-background ' +
  'future:text-foreground-de-emp future:hover:text-background [&_svg]:size-2.5 ' +
  'focus-visible:opacity-100! pointer-events-none focus-visible:pointer-events-auto!';

/**
 * The whole header drags; this pill on its top line says so, without a grip that would shift the
 * name.
 */
export const COLUMN_DRAG_INDICATOR_CLASS = cn(
  DRAG_INDICATOR_BASE_CLASS,
  '-top-[1.5px] left-1/2 z-4 h-[3px] w-4 -translate-x-1/2 transition-[opacity,background-color] duration-150 group-hover/header:opacity-100!'
);

/**
 * The "+" straddling a header's left edge, adding a column before it. The zone overhangs the
 * previous header, so it takes no presses, and the "+" takes them only while its own header is
 * hovered.
 */
export const INSERT_COLUMN_ZONE_CLASS =
  'group/insert pointer-events-none absolute top-0 -left-1.5 z-4 h-6 w-3';
export const INSERT_COLUMN_LINE_CLASS = cn(
  INSERT_LINE_BASE_CLASS,
  'top-0 left-1/2 h-12 w-0.5 -translate-x-1/2 transition-opacity duration-150'
);
export const INSERT_COLUMN_CLASS = cn(
  INSERT_BUTTON_BASE_CLASS,
  'transition-opacity duration-150 group-hover/header:opacity-100! group-hover/header:pointer-events-auto!'
);

/**
 * The column insert's twin on a row's top edge, adding a row above it, with the same pointer
 * rules. A row's controls show at once where a header's fade in: rows are swept past, headers
 * aimed at.
 */
export const INSERT_ROW_ZONE_CLASS =
  'group/insert pointer-events-none absolute -top-1.5 left-0 z-2 h-3 w-full';
export const INSERT_ROW_LINE_CLASS = cn(
  INSERT_LINE_BASE_CLASS,
  'top-1/2 left-0 h-0.5 w-full -translate-y-1/2'
);
export const INSERT_ROW_CLASS = cn(
  INSERT_BUTTON_BASE_CLASS,
  'group-hover/gutter:opacity-100! group-hover/gutter:pointer-events-auto!'
);

/** The column drag indicator's twin, on the gutter's left. */
export const ROW_DRAG_INDICATOR_CLASS = cn(
  DRAG_INDICATOR_BASE_CLASS,
  'top-1/2 left-0.5 z-1 h-4 w-[3px] -translate-y-1/2 group-hover/gutter:opacity-100!'
);

/**
 * A row's own action (run, update expected, delete), on a ghost `size="3xs"` icon `Button`. Apollo's ghost and link
 * variants recolour text under the Future themes, so a colour that must hold there needs a `future:` twin.
 */
const ROW_ACTION_BUTTON_CLASS =
  'text-foreground-de-emp hover:bg-background-hover hover:text-foreground [&_svg]:size-3.5';

/**
 * A row action that is disabled while its test runs. It keeps its pointer events: Apollo's disabled look drops them,
 * which hid the tooltip and let a click fall through to the cell and select the row. So it restates the disabled look
 * itself, in colour rather than Apollo's opacity, which would also fade the tooltip trigger.
 */
export const LOCKABLE_ROW_ACTION_BUTTON_CLASS =
  `${ROW_ACTION_BUTTON_CLASS} disabled:pointer-events-auto disabled:cursor-default disabled:opacity-100 disabled:bg-transparent ` +
  'disabled:text-foreground-disable future:disabled:text-foreground-disable';

/** The destructive row action. */
export const DELETE_ROW_BUTTON_CLASS = `${ROW_ACTION_BUTTON_CLASS} hover:text-error-text future:hover:text-error-text`;

/**
 * A row action revealed on its own, rather than with the row's other actions as a group.
 * `will-change` keeps the reveal on the compositor: without it, each opacity change of this in-flow
 * button laid its row out again, once per scroll step for a pointer resting on the table.
 */
export const DELETE_ROW_CLASS = `${DELETE_ROW_BUTTON_CLASS} size-[22px] rounded opacity-0 will-change-[opacity] group-hover/row:opacity-100! focus-visible:opacity-100!`;

/**
 * The cell surface: one row height minus its bottom border, border-box so a row can never grow.
 *
 * Sized from `--grid-row-height`, which the grid publishes on the table from its `rowHeightPx`.
 * The vertical padding centres the text by subtracting that border and the line box below, so the
 * `17px` here and the `leading-[17px]` must stay the same number.
 */
export const CELL_SURFACE_CLASS =
  'box-border h-[calc(var(--grid-row-height)_-_1px)] truncate px-2 py-[calc((var(--grid-row-height)_-_1px_-_17px)_/_2)] leading-[17px]';

/** The range tint is a background image so it composes over a pinned cell's opaque background. */
export const IN_RANGE_CLASS =
  'bg-[image:linear-gradient(color-mix(in_srgb,var(--color-primary)_10%,transparent),color-mix(in_srgb,var(--color-primary)_10%,transparent))]';

/** The transient note's visible form, for the cases a sighted user must not miss. */
export const LIVE_NOTE_CLASS =
  'sticky bottom-2 left-2 z-5 w-fit max-w-[calc(100%-16px)] rounded border border-border-de-emp bg-background-secondary ' +
  'px-2.5 px-control-2.5 py-[calc(var(--spacing)*1.5_-_var(--apollo-control-trim,0px))] text-xs text-foreground shadow-[0_2px_8px_rgb(0_0_0/12%)]';

/**
 * The footer row's add action, on a `text` `Button`. The `<td>` spans the whole table, so the button alone is stuck to
 * the container's left edge — otherwise it would scroll off with the columns on a wide table.
 */
export const FOOTER_ACTION_CLASS = 'sticky left-0 w-fit';

/**
 * The built-in plain cell editor. A raw `<input>` on purpose: it is the cell's own surface, and Apollo's `Input` is a
 * form field whose border, height and padding would all have to be undone to fit inside the row. Border-box at the
 * cell surface height, or the padding grows the edited row past the height every spacer and scroll target assumes.
 */
export const CELL_EDITOR_CLASS =
  'box-border h-[calc(var(--grid-row-height)_-_1px)] w-full border-0 bg-background px-2 ' +
  'py-[calc((var(--grid-row-height)_-_1px_-_17px)_/_2)] [font:inherit] text-foreground outline-none';

/** An empty cell's hint, as the column shows it in place of a value. */
export const EMPTY_HINT_CLASS = 'text-foreground-de-emp italic';

/** `EMPTY_HINT_CLASS` as a text field's placeholder. */
export const EMPTY_HINT_PLACEHOLDER_CLASS =
  'placeholder:font-normal placeholder:text-foreground-de-emp placeholder:italic';
