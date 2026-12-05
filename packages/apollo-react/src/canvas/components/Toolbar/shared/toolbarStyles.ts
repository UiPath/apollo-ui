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
 * Compact density, for a toolbar that sits outside the zoom (the selection toolbar). The node
 * toolbar is drawn at zoom and keeps its size. Sets the button and icon size that
 * `ToolbarIconButton` reads, and a bar of button size + 2 * 4px in place of the 40px minimum.
 */
export const TOOLBAR_COMPACT_CLASS =
  '[--tb-size:min(calc(var(--spacing)*6),var(--apollo-toolbar-button-size,calc(var(--spacing)*6)))] ' +
  '[--tb-icon-size:min(calc(var(--spacing)*4),var(--apollo-toolbar-icon-size,calc(var(--spacing)*4)))] ' +
  'min-h-[min(calc(var(--spacing)*10),calc(var(--apollo-toolbar-button-size,calc(var(--spacing)*8))_+_8px))]';

export const TOOLBAR_SEPARATOR_CLASS =
  'flex-[0_0_auto] bg-(--canvas-background-overlay) self-center';
export const TOOLBAR_SEPARATOR_VERTICAL_CLASS = 'w-px h-5';
export const TOOLBAR_SEPARATOR_HORIZONTAL_CLASS = 'w-full h-px';

/** The "⋮" menu's panel. Each toolbar adds how its menu is placed. */
export const TOOLBAR_MENU_CLASS =
  'min-w-[180px] p-1 bg-(--canvas-background-raised) border border-(--canvas-background-overlay) ' +
  'rounded-md shadow-[0_4px_12px_rgba(0,0,0,0.08),0_2px_4px_rgba(0,0,0,0.04)]';

/** A "⋮" menu item. Each toolbar adds how its menu marks the highlighted and disabled item. */
export const TOOLBAR_MENU_ITEM_CLASS =
  'flex items-center gap-3 w-full py-2 px-3 rounded-[4px] text-sm text-(--canvas-foreground) ' +
  'text-left [&>svg]:shrink-0 [&>svg]:text-(--canvas-foreground)';

/** Compact density for a "⋮" menu item of a toolbar outside the zoom. Merge it after the item class. */
export const TOOLBAR_MENU_ITEM_COMPACT_CLASS =
  'py-[min(calc(var(--spacing)*2),var(--apollo-row-padding-y,calc(var(--spacing)*2)))] ' +
  'px-[min(calc(var(--spacing)*3),var(--apollo-control-padding-x,calc(var(--spacing)*3)))]';
