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
