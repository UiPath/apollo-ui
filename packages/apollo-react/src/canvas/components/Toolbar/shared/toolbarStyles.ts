// The canvas toolbars' shared surfaces, so the node toolbar and the selection toolbar cannot drift
// apart. Internal: not exported from the package.

export type ToolbarSide = 'top' | 'bottom' | 'left' | 'right';

export const TOOLBAR_CONTAINER_CLASS =
  'flex items-center gap-1 p-1 shrink-0 bg-(--canvas-background-raised) ' +
  'border border-(--canvas-background-overlay) rounded-xl shadow-[0_2px_6px_rgba(0,0,0,0.08)] ' +
  'pointer-events-auto';

/** A 40px cross-axis minimum, so a single-action toolbar still reads as a bar. */
export const TOOLBAR_CONTAINER_DIRECTION_CLASS: Record<ToolbarSide, string> = {
  top: 'flex-row min-h-10',
  bottom: 'flex-row min-h-10',
  left: 'flex-col min-w-10',
  right: 'flex-col min-w-10',
};

/**
 * Compact density: the button and icon size that `ToolbarIconButton` reads. Without a host profile
 * they are the old 24px button and 16px icon.
 */
export const TOOLBAR_COMPACT_SIZE_CLASS =
  '[--tb-size:min(calc(var(--spacing)*6),var(--apollo-toolbar-button-size,calc(var(--spacing)*6)))] ' +
  '[--tb-icon-size:min(calc(var(--spacing)*4),var(--apollo-toolbar-icon-size,calc(var(--spacing)*4)))]';

/**
 * Compact density for the selection toolbar, which sits outside the zoom. The button and icon size,
 * and a bar of button size + 2 * 4px in place of the 40px minimum.
 */
export const TOOLBAR_COMPACT_CLASS = `${TOOLBAR_COMPACT_SIZE_CLASS} min-h-[min(calc(var(--spacing)*10),calc(var(--apollo-toolbar-button-size,calc(var(--spacing)*8))_+_8px))]`;

/**
 * Compact density for the cross-axis minimum of the node toolbar. Merge it after
 * `TOOLBAR_CONTAINER_DIRECTION_CLASS`. The node toolbar is drawn in the canvas zoom, so it scales
 * with the nodes. At zoom 100% it has the size of the compact chrome: the button + 2 * 4px of
 * padding + 2 * 1px of border, `min(40px, var(--apollo-toolbar-button-size, 30px) + 10px)`. Without
 * a host profile this is the old 40px. The `host:` variant puts the class after `min-h-10`, so it
 * wins, and a style sheet without the variant keeps `min-h-10`. The node toolbar positioner uses
 * the same value for its offset.
 */
export const TOOLBAR_COMPACT_DIRECTION_CLASS: Record<ToolbarSide, string> = {
  top: 'host:min-h-[min(calc(var(--spacing)*10),calc(var(--apollo-toolbar-button-size,calc(var(--spacing)*7.5))_+_10px))]',
  bottom:
    'host:min-h-[min(calc(var(--spacing)*10),calc(var(--apollo-toolbar-button-size,calc(var(--spacing)*7.5))_+_10px))]',
  left: 'host:min-w-[min(calc(var(--spacing)*10),calc(var(--apollo-toolbar-button-size,calc(var(--spacing)*7.5))_+_10px))]',
  right:
    'host:min-w-[min(calc(var(--spacing)*10),calc(var(--apollo-toolbar-button-size,calc(var(--spacing)*7.5))_+_10px))]',
};

export const TOOLBAR_SEPARATOR_CLASS =
  'flex-[0_0_auto] bg-(--canvas-background-overlay) self-center';
export const TOOLBAR_SEPARATOR_VERTICAL_CLASS = 'w-px h-5';
export const TOOLBAR_SEPARATOR_HORIZONTAL_CLASS = 'w-full h-px';

/** The "⋮" menu's panel. Each toolbar adds how its menu is placed. */
export const TOOLBAR_MENU_CLASS =
  'min-w-[180px] p-1 p-dialog-1 bg-(--canvas-background-raised) border border-(--canvas-background-overlay) ' +
  'rounded-md shadow-[0_4px_12px_rgba(0,0,0,0.08),0_2px_4px_rgba(0,0,0,0.04)]';

/** A "⋮" menu item. Each toolbar adds how its menu marks the highlighted and disabled item. */
export const TOOLBAR_MENU_ITEM_CLASS =
  'flex items-center gap-3 w-full py-2 px-3 rounded-[4px] text-sm text-(--canvas-foreground) ' +
  'text-left [&>svg]:shrink-0 [&>svg]:text-(--canvas-foreground)';

/**
 * Compact density for a "⋮" menu item of the selection toolbar. Merge it after the item class. The
 * apollo-wind menu item gives the 24px floor (`row-min`).
 */
export const TOOLBAR_MENU_ITEM_COMPACT_CLASS =
  'py-[min(calc(var(--spacing)*2),var(--apollo-row-padding-y,calc(var(--spacing)*2)))] ' +
  'px-[min(calc(var(--spacing)*3),var(--apollo-row-padding-x,calc(var(--spacing)*3)))]';

/**
 * Compact density for a "⋮" menu item of the node toolbar: the density twins of `py-2` and `px-3`,
 * and the row floor. In a host profile the row is 24px: 2 * 2px of padding and one line of the host
 * text, with the floor. Without a host profile the twins have the values of `py-2` and `px-3`, and
 * there is no floor. A style sheet without the twins keeps `py-2` and `px-3`.
 */
export const TOOLBAR_MENU_ITEM_DENSITY_CLASS = 'py-row-2 px-row-3 row-min';
