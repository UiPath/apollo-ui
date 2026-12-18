import { cn } from '@uipath/apollo-wind';
import { TEXT_COLUMN_CLASS } from './sentenceStyles';

export const GRAPH_FRAME_CLASS = 'relative flex min-h-0 flex-1 flex-col bg-background';

export const GRAPH_SCROLLER_CLASS =
  'min-h-0 flex-1 scroll-pt-[min(calc(var(--spacing)*12),var(--apollo-header-height,calc(var(--spacing)*12)))] overflow-auto';

export const GRAPH_COLUMN_CLASS = cn(TEXT_COLUMN_CLASS, 'flex flex-col gap-2.5 py-8 pr-8');

export const GRAPH_EMPTY_CLASS = 'm-0 px-8 py-8 text-sm text-foreground-de-emp';

export const GRAPH_MINIMAP_SLOT_CLASS = 'absolute top-[15px] left-[15px] z-10';

export const GRAPH_MINIMAP_GAP_PX = 12;

export const GRAPH_COLUMN_MIN_INSET = '2rem';

/** Room a top-level card's drag handle needs at its left: its width (up to a three-digit number and the grip) and its 6px gap. */
export const GRAPH_COLUMN_DRAG_INSET = '3.5rem';

export const graphColumnInsetOf = (
  launcherEnd: number,
  minimum: string = GRAPH_COLUMN_MIN_INSET
): string =>
  `max(${minimum}, calc(${launcherEnd + GRAPH_MINIMAP_GAP_PX}px - max(0px, (100% - 48rem) / 2)))`;

export const GRAPH_CARD_CLASS =
  'group/chapter relative flex flex-col rounded-[14px] border border-border-de-emp bg-background hover:border-[color-mix(in_oklab,var(--color-foreground)_18%,var(--color-border-de-emp))] data-[active]:border-primary data-[active]:hover:border-primary transition-[border-color] duration-200 motion-reduce:transition-none';

export const GRAPH_CARD_COLLAPSED_CLASS = '[&>:first-child]:rounded-[13px]';

export const GRAPH_CARD_TONE_CLASS = {
  error: 'border-[var(--color-error-icon)] hover:border-[var(--color-error-icon)]',
  warning: 'border-[var(--color-warning-icon)] hover:border-[var(--color-warning-icon)]',
} as const;

export const GRAPH_HEADER_CLASS =
  'group/heading sticky top-0 z-[2] m-0 flex h-11.5 h-header-11.5 cursor-pointer items-center gap-1.5 rounded-t-[13px] bg-background ps-3 pe-2 text-base font-normal';

export const GRAPH_TOGGLE_CLASS =
  'flex min-w-0 cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent p-0 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-foreground-de-emp';

export const GRAPH_NAME_CLASS =
  'min-w-0 truncate text-base leading-[min(24px,var(--apollo-host-font-l-line-height,24px))] font-semibold text-foreground';

export const GRAPH_REVEAL_CLASS =
  'opacity-0 transition-opacity group-hover/chapter:opacity-100 group-focus-within/chapter:opacity-100 group-data-[active]/chapter:opacity-100 motion-reduce:transition-none';

/** The menu and fold arrow also stay on an open card. */
const GRAPH_CONTROL_REVEAL_CLASS = cn(
  GRAPH_REVEAL_CLASS,
  'group-data-[open]/chapter:opacity-100 [@media(hover:none)]:opacity-100'
);

export const GRAPH_HIT_POLICY_CLASS = cn(
  'shrink-0 text-xs text-foreground-de-emp',
  GRAPH_REVEAL_CLASS
);

export const RULE_COUNT_CLASS = 'ms-auto shrink-0 text-xs text-foreground-de-emp';

export const GRAPH_RULE_COUNT_CLASS = cn(RULE_COUNT_CLASS, GRAPH_REVEAL_CLASS);

export const GRAPH_MARK_BUTTON_CLASS =
  'inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary';

export const MENU_BUTTON_CLASS =
  'inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0 text-foreground-de-emp hover:bg-background-hover focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-background-hover data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100';

export const GRAPH_MENU_BUTTON_CLASS = cn(MENU_BUTTON_CLASS, GRAPH_CONTROL_REVEAL_CLASS);

export const GRAPH_BODY_CLASS =
  'flex flex-col gap-3 rounded-b-[13px] border-t border-border-de-emp/60 bg-background p-3';

export const GRAPH_NEST_CLASS = 'ms-4 flex flex-col gap-2.5 pt-2.5 ps-5';

export const GRAPH_BRANCH_CLASS =
  'relative before:absolute before:-top-2.5 before:-bottom-2.5 before:-start-5 before:border-s before:border-border last:before:bottom-auto last:before:h-[23px] after:absolute after:top-[5px] after:-start-5 after:h-[18px] after:w-5 after:rounded-es-lg after:border-b after:border-s after:border-border';

export const GRAPH_REFERENCE_CLASS =
  'group/chapter flex h-11 h-header-11 items-center gap-1.5 rounded-[14px] border border-dashed border-border bg-background px-3.5 text-xs text-foreground-de-emp';

export const GRAPH_REFERENCE_CHIP_CLASS =
  'inline-flex h-6 cursor-pointer items-center gap-1 rounded-md border border-[color-mix(in_srgb,var(--sentence-output-hue)_35%,transparent)] bg-background px-2 align-middle text-xs font-medium text-[var(--sentence-output-hue)] hover:bg-[color-mix(in_srgb,var(--sentence-output-hue)_8%,var(--color-background))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export const GRAPH_OUTPUT_HUE_CLASS =
  '[--sentence-output-hue:var(--color-purple-600)] dark:[--sentence-output-hue:var(--color-purple-300)]';

export const MINIMAP_FLOATING_CLASS =
  'rounded-xl border border-border-subtle bg-surface-raised p-1 text-foreground shadow-lg backdrop-blur-sm';

export const MINIMAP_TRIGGER_CLASS =
  'h-8 h-control-8 gap-2 rounded-md px-3 px-button-3 text-sm font-medium text-foreground future:text-foreground hover:bg-muted data-[state=open]:bg-accent [&_svg]:size-4';

export const MINIMAP_CONTENT_CLASS =
  'flex max-h-[min(440px,var(--radix-popover-content-available-height))] w-[296px] flex-col overflow-hidden border-border-subtle bg-background p-0 shadow-lg future:bg-(--color-background-overlay)';

export const MINIMAP_ROW_CLASS =
  'flex min-w-0 cursor-pointer items-center gap-1.5 rounded-[4px] pe-1.5 text-xs whitespace-nowrap text-foreground-de-emp select-none data-[selected]:bg-accent data-[selected]:text-foreground data-[current]:font-semibold data-[current]:text-primary';

export const GRAPH_POLICY_SEPARATOR_CLASS = cn(
  'shrink-0 text-xs text-foreground-de-emp',
  GRAPH_REVEAL_CLASS
);

/** The fold arrow at the heading's end; it turns from right to down as its card opens. */
export const GRAPH_FOLD_CLASS = cn(
  'inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0 text-foreground-de-emp hover:bg-background-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4 [&_svg]:transition-transform [&_svg]:duration-200 motion-reduce:[&_svg]:transition-none group-data-[open]/chapter:[&_svg]:rotate-90',
  GRAPH_CONTROL_REVEAL_CLASS
);

/** The wrapper of a draggable card; `data-drop` names what the drag shows on the card, which the wrapper styles without the card re-rendering. */
export const GRAPH_DRAG_WRAPPER_CLASS = cn(
  'group/drag relative data-[drop=dragged]:opacity-45',
  'data-[drop=nest]:[&>[data-graph-card]]:border-primary',
  'data-[drop=nest]:[&>[data-graph-card]]:bg-[color-mix(in_oklab,var(--color-primary)_4%,var(--color-background))]',
  'data-[drop=nest]:[&>[data-graph-card]>:first-child]:bg-[color-mix(in_oklab,var(--color-primary)_4%,var(--color-background))]',
  'data-[drop=refused]:[&>[data-graph-card]]:border-dashed data-[drop=refused]:[&>[data-graph-card]]:border-[var(--color-error-icon)]'
);

export const GRAPH_DRAG_HANDLE_CLASS =
  'absolute right-[calc(100%+6px)] top-[11px] z-[2] flex h-6 items-center gap-0.5 rounded-md border border-border-de-emp bg-background pl-1.5 pr-0.5 text-foreground-de-emp touch-none opacity-0 [@media(hover:none)]:opacity-100 group-hover/drag:opacity-100 group-focus-within/drag:opacity-100 group-data-[drop=dragged]/drag:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export const GRAPH_DRAG_PATH_CLASS = 'font-mono text-[10px] leading-none';

export const GRAPH_DRAG_GRIP_CLASS =
  'grid h-5 w-4 cursor-grab place-items-center rounded hover:bg-background-hover hover:text-foreground';

const GRAPH_DROP_LINE_CLASS =
  'pointer-events-none absolute inset-x-0 h-0.5 rounded-full bg-primary';

export const GRAPH_DROP_LINE_BEFORE_CLASS = cn(GRAPH_DROP_LINE_CLASS, '-top-[7px]');

export const GRAPH_DROP_LINE_AFTER_CLASS = cn(GRAPH_DROP_LINE_CLASS, '-bottom-[7px]');

const GRAPH_DROP_CHIP_CLASS =
  'pointer-events-none absolute left-3 top-[calc(100%+6px)] z-[5] whitespace-nowrap rounded-md px-2 py-1 text-xs';

export const GRAPH_DROP_NEST_CHIP_CLASS = cn(
  GRAPH_DROP_CHIP_CLASS,
  'bg-foreground text-background'
);

export const GRAPH_DROP_REFUSED_CHIP_CLASS = cn(
  GRAPH_DROP_CHIP_CLASS,
  'bg-[var(--color-error-icon)] text-background'
);

export const PREVIEW_OPACITY = 0.7;

export const PREVIEW_MAX_HEIGHT_PX = 240;

const PREVIEW_FADE_PX = 48;

/** `data-cut` is set when the card is taller than the limit; its last rows then fade out. */
export const GRAPH_DRAG_PREVIEW_CLASS = cn(
  'pointer-events-none overflow-hidden',
  `data-[cut]:[mask-image:linear-gradient(to_bottom,black_calc(100%-${PREVIEW_FADE_PX}px),transparent)]`
);
