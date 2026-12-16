import { cn } from '@uipath/apollo-wind';
import { DROP_INDICATOR_Z_CLASS } from './gridStyles';
import type { MarkTone } from './marks';

const DECISION_TEXT_SURFACE_CLASS =
  'relative bg-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden';

export const TEXT_COLUMN_CLASS = 'mx-auto w-full max-w-3xl';

export const DECISION_TEXT_FRAME_CLASS = cn(
  'min-h-0 flex-1 overflow-auto',
  DECISION_TEXT_SURFACE_CLASS
);

/** The view sized to its rules, inside an ancestor that scrolls. */
export const DECISION_TEXT_INLINE_FRAME_CLASS = DECISION_TEXT_SURFACE_CLASS;

export const DECISION_TEXT_HEADER_CLASS =
  'group/header sticky top-0 z-2 flex flex-wrap items-center gap-x-2 rounded-t-[9px] border-b border-b-border-de-emp bg-background px-4 py-[calc(var(--spacing)*2_-_var(--apollo-control-trim,0px))] text-xs leading-4 text-foreground-de-emp';

export const HEADER_LABEL_CLASS = 'font-semibold';

export const GUTTER_CLASS = 'px-[var(--sentence-gutter,0.875rem)]';

/** The rule list: the containing block of its drop indicator. */
export const RULE_LIST_CLASS = cn('relative', GUTTER_CLASS);

export const DECISION_TEXT_BANDS_CLASS = cn(
  'grid grid-cols-[minmax(4rem,max-content)_minmax(0,1fr)] items-start gap-x-2 gap-y-2 pt-3.5 pb-4',
  GUTTER_CLASS
);

export const BAND_CAPTION_CLASS = 'text-sm leading-6 whitespace-nowrap text-foreground-de-emp';

export const BAND_COLUMNS_CLASS =
  'relative flex min-h-6 min-w-0 flex-nowrap items-start gap-1.5 data-[diff=true]:flex-wrap [&>li[data-column-id]]:shrink';

export const BAND_MORE_LINK_CLASS =
  'inline-flex h-6 min-w-0 max-w-full cursor-pointer items-center gap-1.5 rounded-md px-1 text-xs leading-4 font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary';

export const BAND_ADD_BUTTON_CLASS =
  'inline-flex size-6 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-foreground-de-emp hover:bg-background-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary';

/** Holds the measure row at no size of its own, so it adds no scroll to the view. */
export const BAND_MEASURE_CLASS =
  'pointer-events-none invisible absolute top-0 left-0 size-0 overflow-hidden';

/** Shows `data-measure-label` as generated content, so a measured copy adds no text to the page. */
export const MEASURE_LABEL_CLASS = 'before:content-[attr(data-measure-label)]';

export const BAND_MEASURE_ROW_CLASS = 'flex w-max items-start [&>li]:shrink-0';

export const BAND_MORE_DOT_CLASS = 'size-1.5 rounded-full bg-[var(--color-error-icon)]';

export const BAND_MORE_LIST_CLASS =
  'flex min-h-0 max-h-72 flex-col items-start gap-1.5 overflow-y-auto p-2';

export const MARKED_CHIP_CLASS = cn(
  'group-data-[dim=true]/row:text-foreground-de-emp',
  'data-[tone=success]:bg-[color-mix(in_srgb,var(--color-success-icon)_10%,var(--color-background))]',
  'data-[tone=error]:bg-[color-mix(in_srgb,var(--color-error-icon)_10%,var(--color-background))]',
  'data-[tone=warning]:bg-[color-mix(in_srgb,var(--color-warning-icon)_10%,var(--color-background))]',
  'forced-colors:data-[tone]:outline-1'
);

export const BAND_COLUMN_CLASS = cn(
  'inline-flex h-6 min-w-0 max-w-full shrink-0 items-center gap-1 rounded-md border border-border-de-emp bg-background px-1 text-xs leading-4 font-medium text-foreground',
  MARKED_CHIP_CLASS
);

export const BAND_COLUMN_ITEM_CLASS = 'flex min-w-0 max-w-full shrink-0';

export const BAND_COLUMN_NAME_CLASS = 'min-w-0 truncate';

export const EMPTY_RULES_CLASS =
  'm-0 px-[var(--sentence-gutter,0.875rem)] py-1 text-sm leading-[var(--sentence-line,1.5rem)] text-foreground-de-emp';

export const ADD_FIRST_RULE_CLASS =
  'cursor-pointer rounded-sm border-0 bg-transparent p-0 font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary';

/** The line between rows: every row keeps the border's height, the last one too, as the estimate counts it for each rule; the line is drawn from after the number square to before the selection fill's corner. */
const ROW_SEPARATOR_CLASS = cn(
  'relative border-b-[length:var(--sentence-row-border)] border-transparent',
  'after:pointer-events-none after:absolute after:start-[calc(var(--spacing)*4_+_var(--sentence-number-slot,1.5rem))] data-[number-slot=none]:after:start-2 after:end-1.5 after:bottom-[calc(-1*var(--sentence-row-border))] after:h-[var(--sentence-row-border)] after:bg-border-de-emp last:after:hidden'
);

export const RULE_CARD_CLASS = cn(
  'group/row focus-visible:outline-none data-[dragging=true]:opacity-45',
  ROW_SEPARATOR_CLASS,
  'has-[[data-row-selected=true]]:after:hidden has-[+li_[data-row-selected=true]]:after:hidden'
);

/** A selected stop's ring: an inset outline, so it never moves a line and forced colors keep it. */
const STOP_RING_CLASS = '-outline-offset-2 outline-primary';

export const DECISION_LINK_CLASS = cn(
  STOP_RING_CLASS,
  'cursor-pointer rounded [box-decoration-break:clone] hover:bg-background-hover focus-visible:outline-2'
);

export const BAND_COLUMN_BUTTON_CLASS = cn(
  BAND_COLUMN_CLASS,
  STOP_RING_CLASS,
  'cursor-pointer hover:border-border focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary',
  'aria-expanded:border-primary aria-expanded:bg-[var(--color-background-selected)] aria-expanded:hover:border-primary'
);

export const SELECTED_CHIP_CLASS = cn(
  STOP_RING_CLASS,
  'data-[selected=true]:outline-2 data-[selected=true]:decoration-2 data-[selected=true]:border-primary focus-visible:outline-2 forced-colors:data-[tone]:data-[selected=true]:outline-2'
);

export const ROW_SURFACE_CLASS = cn(
  'relative flex items-start gap-2 rounded-md px-2 py-[var(--sentence-row-padding)] text-sm leading-[var(--sentence-line)] text-foreground',
  'group-data-[dim=true]/row:text-foreground-de-emp',
  // The fill alone is about 1.1:1 on white; the outline is the 3:1 cue WCAG 1.4.11 asks of a state.
  'data-[row-selected=true]:bg-[color-mix(in_srgb,var(--color-primary)_8%,var(--color-background))] data-[row-selected=true]:outline-2',
  STOP_RING_CLASS,
  'group-focus-visible/row:outline-2'
);

/** A rule's problem or note under its sentence: its icon, then its words. */
export const RULE_MESSAGE_CLASS =
  'mt-[var(--sentence-lines-gap)] flex min-h-[var(--sentence-line)] items-center gap-1.5 text-xs';

export const RULE_MESSAGE_TONE_CLASS = {
  success: 'text-foreground-de-emp',
  error: 'text-error-text',
  warning: 'text-warning-text',
} satisfies Record<MarkTone, string>;

/** A line's text, which may shrink and break a long word, such as a URL, so it stays inside the card. */
export const RULE_MESSAGE_TEXT_CLASS = 'min-w-0 break-words';

export const RULE_HINT_TONE_CLASS = {
  hint: 'text-warning-text',
  info: 'text-foreground-de-emp',
} as const;

/** The value a rule's problem is about: a wavy underline in the problem's colour. */
export const BAD_PART_CLASS =
  'data-[bad=true]:underline data-[bad=true]:decoration-wavy data-[bad=true]:decoration-1 data-[bad=true]:underline-offset-[3px] group-data-[tone=error]/row:data-[bad=true]:decoration-[var(--color-error-icon)] group-data-[tone=warning]/row:data-[bad=true]:decoration-[var(--color-warning-icon)]';

/** The column right of the number that holds a rule's name, sentence and lines. */
export const ROW_BODY_CLASS = 'flex min-w-0 flex-1 flex-col';

/** A dragged rule's copy, fixed under the pointer. It is an `li` outside its list, so it turns off the list marker and sets its own fill. */
export const RULE_DRAG_PREVIEW_CLASS =
  'pointer-events-none fixed top-0 left-0 z-50 list-none rounded-md bg-background opacity-85 shadow-md';

/** The line centred in the gap a dragged rule drops into, across the list's gutters. */
export const RULE_DROP_INDICATOR_CLASS = cn(
  'pointer-events-none absolute inset-x-[var(--sentence-gutter,0.875rem)] h-0.5 -translate-y-1/2 rounded-full bg-primary',
  DROP_INDICATOR_Z_CLASS
);

/** The square is painted only behind a number; an unnumbered row keeps the slot for its grip. */
export const ROW_NUMBER_CLASS =
  'relative flex h-[var(--sentence-line)] min-w-[var(--sentence-number-slot,1.5rem)] shrink-0 items-center justify-center rounded px-1 text-xs tabular-nums text-foreground-de-emp data-numbered:bg-[color-mix(in_srgb,var(--color-primary)_10%,var(--color-background))]';

/** The pencil on a changed rule's number square, 4 px outside its top end corner. */
export const ROW_CHANGED_BADGE_CLASS =
  'absolute -end-1 -top-1 flex size-3 items-center justify-center rounded-full bg-background text-warning-text forced-colors:text-[CanvasText]';

export const ROW_CHANGED_ICON_CLASS = 'size-[9px]';

/** The number of a draggable row, which the grip covers while the row is hovered; it keeps its width so the sentence does not rewrap. */
export const ROW_NUMBER_TEXT_CLASS = 'group-hover/row:invisible [@media(hover:none)]:hidden';

export const LINE_CLASS = cn(
  'flex min-h-[var(--sentence-line)] items-start gap-2',
  'group-data-[change=delete]/row:**:text-foreground-de-emp! group-data-[change=delete]/row:**:line-through'
);

/** One line-height square: a line's remove action, its glyph, and a card's actions share it. */
export const LINE_SLOT_CLASS =
  'inline-flex size-[var(--sentence-line)] shrink-0 items-center justify-center';

/** A line's end: its remove actions, then its glyph, at the card's end edge. */
export const LINE_END_CLASS = 'ms-auto flex h-[var(--sentence-line)] shrink-0 items-center';

export const SENTENCE_CLASS = 'min-h-[var(--sentence-line)]';

export const RULE_TITLE_CLASS = 'flex min-h-[var(--sentence-line)] items-start gap-2 font-semibold';

export const RULE_NAME_CLASS =
  'h-[var(--sentence-line)] w-full min-w-0 bg-transparent font-semibold text-foreground outline-none';

export const INLINE_LINE_CLASS = 'inline';

export const LINES_CLASS = 'mt-[var(--sentence-lines-gap)]';

export const LINE_TEXT_CLASS = 'min-w-0 break-words';

export const CLAMPED_LINE_CLASS = 'flex flex-wrap items-baseline gap-x-2';

export const HEADING_TEXT_CLASS = cn(
  LINE_TEXT_CLASS,
  'py-px leading-[calc(var(--sentence-line)-2px)]'
);

export const MUTED_TEXT_CLASS =
  'text-foreground-de-emp group-data-[tone]/row:text-[color-mix(in_srgb,var(--color-foreground-de-emp)_80%,var(--color-foreground))]';

export const MORE_VALUES_CLASS = cn('shrink-0 font-medium whitespace-nowrap', MUTED_TEXT_CLASS);

export const LINE_BULLET_CLASS =
  'mt-2.5 size-1 shrink-0 rounded-full bg-foreground-disable forced-colors:bg-[CanvasText]';

export const LINE_VERDICT_CLASS = {
  matched: 'mt-[5px] size-3.5 shrink-0 text-success-icon forced-colors:text-[CanvasText]',
  unmatched: 'mt-[5px] size-3.5 shrink-0 text-error-icon forced-colors:text-[CanvasText]',
} as const;

export const MATCHED_LINE_CLASS =
  'rounded-md [&[data-matched]_[data-tone]]:bg-transparent data-[matched=true]:bg-[color-mix(in_srgb,var(--color-success-icon)_10%,transparent)] data-[matched=false]:bg-[color-mix(in_srgb,var(--color-error-icon)_10%,transparent)]';

export const CONDITION_MATCHED_CLASS =
  'rounded [box-decoration-break:clone] [&[data-matched]_[data-tone]]:bg-transparent data-[matched=true]:bg-[color-mix(in_srgb,var(--color-success-icon)_10%,transparent)] data-[matched=false]:bg-[color-mix(in_srgb,var(--color-error-icon)_10%,transparent)]';

/** A column's name in a sentence: an input's and an output's look the same. */
const NAME_TOKEN_CLASS =
  'font-medium text-foreground group-data-[dim=true]/row:text-foreground-de-emp';

export const TOKEN_KIND_CLASS = {
  input: NAME_TOKEN_CLASS,
  output: NAME_TOKEN_CLASS,
  value: 'rounded font-medium text-foreground',
} as const;

export const EDITABLE_VALUE_CLASS =
  'data-[tone=warning]:underline data-[tone=warning]:decoration-wavy data-[tone=warning]:decoration-1 data-[tone=warning]:underline-offset-[3px] data-[tone=warning]:decoration-[var(--color-warning-icon)]';

/** A condition is ringed whole while one of its values has keyboard focus; its values drop their own ring. */
/** The focus ring is a box shadow: an outline on an inline box also wraps its children, so the line-tall remove button would bulge out of it. */
export const CONDITION_CLASS =
  'group/condition rounded [box-decoration-break:clone] ring-primary outline-offset-1 outline-primary group-data-[editable=true]/row:cursor-pointer in-data-[row-selected=true]:hover:bg-background-hover has-[[data-stop]:focus-visible]:ring-2 forced-colors:has-[[data-stop]:focus-visible]:outline-2 [&_[data-stop]]:outline-none!';

export const OUTPUT_VALUE_CLASS =
  'rounded font-semibold text-foreground-link hover:bg-background-hover group-data-[dim=true]/row:text-foreground-de-emp';

export const EMPTY_OUTPUT_VALUE_CLASS =
  'inline-flex items-center rounded-md border border-dashed border-border px-1.5 text-sm leading-[calc(var(--sentence-line)-4px)] text-foreground-de-emp';

export const LINE_MARK_CLASS = LINE_SLOT_CLASS;

/** A line's glyph as the keyboard's trigger for its message. */
export const FOCUSABLE_LINE_MARK_CLASS = cn(
  LINE_SLOT_CLASS,
  'rounded border-0 bg-transparent p-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary'
);

export const MARK_GLYPH_CLASS = 'size-3.5 forced-colors:text-[CanvasText]';

export const MARK_TOOLTIP_ANCHOR_CLASS = 'pointer-events-none fixed';

export const MARK_TOOLTIP_CLASS = 'max-w-[320px] data-[state=closed]:animate-none!';

export const MARK_TOOLTIP_TEXT_CLASS = 'flex items-center gap-1.5 whitespace-pre-line text-xs';

/** The text view's and graph text view's popovers, menus and dialogs are white. In the future themes `bg-background` and `bg-popover` are grey; only the overlay token is white there. */
export const POPOVER_SURFACE_CLASS = 'bg-background future:bg-(--color-background-overlay)';

export const VALUE_EDITOR_CLASS = cn(
  'fixed inset-auto m-0 mt-1 w-72 min-w-0 max-w-full rounded-md border border-border-de-emp p-3 text-sm text-popover-foreground shadow-md backdrop:bg-transparent future:rounded-lg',
  POPOVER_SURFACE_CLASS
);

export const COLUMN_EDITOR_CLASS = cn(VALUE_EDITOR_CLASS, 'w-80');

export const POPOVER_CLASS = 'flex min-w-0 flex-col gap-3';

export const POPOVER_HEADER_CLASS = 'flex min-w-0 items-center gap-1.5';

export const POPOVER_ICON_CLASS = 'flex shrink-0 text-foreground-de-emp [&_svg]:size-3.5';

/** A band chip's icon slot, one fixed size whatever the host's icon, so a measured chip matches its shown copy. */
export const BAND_ICON_SLOT_CLASS = cn(
  POPOVER_ICON_CLASS,
  'size-[18px] items-center justify-center overflow-hidden rounded bg-[color-mix(in_srgb,var(--color-primary)_10%,var(--color-background))]'
);

export const POPOVER_TITLE_CLASS =
  'min-w-0 truncate text-sm leading-[min(20px,var(--apollo-host-font-m-line-height,20px))] font-semibold text-foreground';

export const POPOVER_FIELD_CLASS = 'h-8 h-control-8 min-w-0';

export const POPOVER_OPTION_CLASS = 'flex min-w-0 items-center gap-1.5';

export const COLUMN_FIELD_CLASS = 'flex min-w-0 flex-col gap-1';

export const COLUMN_FIELD_LABEL_CLASS = 'text-xs font-semibold';

export const COLUMN_REQUIRED_CLASS = 'text-error-text';

export const COLUMN_CODE_FIELD_CLASS = cn(POPOVER_FIELD_CLASS, 'font-mono');

export const COLUMN_HINT_CLASS = 'text-[11px] leading-4 text-foreground-de-emp';

export const POPOVER_ERROR_CLASS = 'text-[11px] leading-4 text-error-text';

export const VALUE_POPOVER_CHOICES_CLASS = 'flex min-w-0 flex-col gap-1';

export const ALLOWED_VALUES_CLASS = 'flex max-h-48 flex-col gap-0 overflow-y-auto';

export const ALLOWED_VALUE_CLASS =
  'flex h-7 h-row-7 min-w-0 items-center gap-2 rounded px-1 hover:bg-background-hover';

export const ALLOWED_VALUE_LABEL_CLASS = 'min-w-0 flex-1 cursor-pointer truncate text-sm';

export const RANGE_INCLUDED_CLASS = 'shrink-0 cursor-pointer text-xs text-foreground-de-emp';

export const ADD_VALUE_CLASS = 'flex min-w-0 items-center gap-1';

export const ADD_VALUE_BUTTON_CLASS = 'h-8 h-control-8 shrink-0 px-2 [&_svg]:size-4';

/** Links on their own line above Cancel and Apply. */
export const POPOVER_FOOTER_CLASS = 'flex flex-col gap-2 border-t border-border-de-emp pt-3';

export const POPOVER_LINKS_CLASS = 'flex min-w-0 flex-wrap items-center gap-3';

export const POPOVER_LINK_CLASS = 'h-auto px-0 text-xs';

export const POPOVER_ACTIONS_CLASS = 'flex shrink-0 items-center justify-end gap-2';

export const POPOVER_APPLY_DIMMED_CLASS = 'aria-disabled:opacity-50';

/** A condition line the open editor adds: its value reads as a placeholder until the host words it. */
export const PENDING_LINE_CLASS =
  '[&_[data-kind=value]]:rounded-md [&_[data-kind=value]]:border [&_[data-kind=value]]:border-dashed [&_[data-kind=value]]:border-border [&_[data-kind=value]]:px-1.5 [&_[data-kind=value]]:font-normal [&_[data-kind=value]]:text-foreground-de-emp';

export const RULE_ACTIONS_ROW_CLASS =
  'mt-[var(--sentence-lines-gap)] flex h-[var(--sentence-line)] items-center gap-1';

export const RULE_CONDITION_BUTTON_CLASS =
  'h-[var(--sentence-line)] gap-1 px-1.5 text-xs text-foreground-de-emp hover:text-foreground [&_svg]:size-3.5';

export const RULE_ACTION_CLASS = cn(
  LINE_SLOT_CLASS,
  'text-foreground-de-emp hover:text-foreground'
);

export const RULE_DRAG_HANDLE_CLASS =
  'absolute inset-0 m-auto hidden size-3.5 cursor-grab touch-none text-foreground-de-emp group-hover/row:block [@media(hover:none)]:block';

export const CITATION_LINES_CLASS = 'mt-[var(--sentence-lines-gap,2px)] flex min-w-0 flex-col';

export const CITATION_LINE_CLASS =
  'h-[var(--sentence-line,1.5rem)] max-w-full justify-start gap-1.5 text-xs font-normal text-foreground-de-emp hover:text-foreground [&_svg]:size-3.5 [&_svg]:shrink-0';

export const CITATION_TEXT_CLASS = 'min-w-0 truncate';

export const CLAUSE_CLASS = 'group/clause flex items-start gap-2';

export const CLAUSE_TEXT_CLASS = 'min-w-0';

export const REMOVE_CONDITION_CLASS = cn(
  LINE_SLOT_CLASS,
  'align-top text-foreground-de-emp hover:text-foreground'
);

/** Zero width, not `display: none` or `sr-only`, so Tab still reaches it and it keeps its line height. */
export const REMOVE_CONDITION_ON_HOVER_CLASS =
  'max-w-0 overflow-hidden opacity-0 group-hover/condition:max-w-none group-hover/condition:opacity-100 group-focus-within/condition:max-w-none group-focus-within/condition:opacity-100';

export const ADD_RULE_LINK_CLASS =
  'h-auto w-fit gap-1 rounded-md px-2 py-[calc(var(--spacing)*1.5_-_var(--apollo-control-trim,0px))] text-foreground-de-emp future:text-foreground-de-emp hover:text-foreground [&_svg]:size-3.5';

export const ADD_RULE_FOOTER_CLASS = cn('pt-2 pb-4', GUTTER_CLASS);

/** In a graph card, whose body already pads its bottom. */
export const ADD_RULE_CARD_FOOTER_CLASS = cn('pt-2', GUTTER_CLASS);

/** Keeps a selected last rule's fill off the view's bottom edge when no Add rule footer follows; a graph card's body pads it already. */
export const RULE_LIST_END_CLASS = 'h-2';

export const POLICY_TRIGGER_CLASS =
  'inline-flex h-6 items-center gap-0.5 rounded-md px-1 text-xs font-normal text-foreground-de-emp future:text-foreground-de-emp hover:bg-background-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary aria-expanded:bg-background-hover aria-expanded:text-foreground [&_svg]:size-3.5';

export const POLICY_MENU_CLASS = cn('w-[380px] max-w-[calc(100vw-2rem)]', POPOVER_SURFACE_CLASS);

export const POLICY_SUBMENU_CLASS = cn('w-[320px] max-w-[calc(100vw-2rem)]', POPOVER_SURFACE_CLASS);

/** An option without the radio dot: the picked one shows `POLICY_CHECK_CLASS` instead. */
export const POLICY_ITEM_CLASS = 'relative [&_.lucide-circle]:hidden';

export const POLICY_CHECK_CLASS =
  'absolute left-2 flex size-3.5 items-center justify-center [&_svg]:size-4';

export const POLICY_OPTION_CLASS = 'flex min-w-0 flex-1 flex-col gap-0.5 py-0.5';

export const POLICY_OPTION_TITLE_CLASS = 'flex items-center gap-1.5';

export const POLICY_OPTION_LABEL_CLASS = 'text-foreground';

export const POLICY_OPTION_CODE_CLASS =
  'shrink-0 px-1.5 py-0 font-mono leading-4 text-foreground-de-emp';

export const POLICY_HINT_CLASS = 'text-xs text-foreground-de-emp';

/** A changed value's or column's wash, the Business Rules table diff's: green added, amber changed, red and struck removed; a validation tone underlines it. */
export const CHANGED_CHIP_CLASS = cn(
  'data-[change=add]:bg-[color-mix(in_srgb,var(--color-success-icon)_12%,var(--color-background))]! data-[change=add]:text-foreground!',
  'data-[change=update]:bg-[color-mix(in_srgb,var(--color-warning-icon)_18%,var(--color-background))]! data-[change=update]:text-foreground!',
  'data-[change=delete]:bg-[color-mix(in_srgb,var(--color-error-icon)_8%,var(--color-background))]! data-[change=delete]:text-foreground-de-emp! data-[change=delete]:line-through',
  'data-[change]:data-[tone=error]:shadow-[inset_0_-2px_0_var(--color-error-icon)] data-[change]:data-[tone=warning]:shadow-[inset_0_-2px_0_var(--color-warning-icon)] data-[change]:data-[tone=success]:shadow-[inset_0_-2px_0_var(--color-success-icon)]',
  'forced-colors:data-[change]:outline-1'
);

/** A condition value's room around its wash. */
export const CHANGED_VALUE_CLASS = 'data-[change]:px-0.5';

/** A value's old text, struck before or after what the cell holds now; a removed one keeps its red wash. */
export const STRUCK_VALUE_CLASS = cn(
  'rounded px-0.5 font-normal text-foreground-de-emp line-through decoration-foreground-de-emp',
  'data-[change=delete]:bg-[color-mix(in_srgb,var(--color-error-icon)_8%,var(--color-background))]'
);

/** A removed condition's line: struck, on the red wash. */
export const REMOVED_LINE_CLASS =
  'rounded-md bg-[color-mix(in_srgb,var(--color-error-icon)_8%,transparent)] text-foreground-de-emp line-through **:text-foreground-de-emp!';

/** An added condition's line, on the green wash. */
export const ADDED_LINE_CLASS =
  'rounded-md bg-[color-mix(in_srgb,var(--color-success-icon)_12%,transparent)]';

/** A changed card's start border in the change's colour, and an added or removed card's wash; a removed card is struck. */
export const ROW_CHANGE_CLASS = cn(
  'group-data-[change]/row:border-s-2',
  'group-data-[change=add]/row:border-s-success! group-data-[change=update]/row:border-s-warning-icon! group-data-[change=delete]/row:border-s-error!',
  'group-data-[change=add]/row:bg-[color-mix(in_srgb,var(--color-success-icon)_12%,var(--color-background))]',
  'group-data-[change=delete]/row:bg-[color-mix(in_srgb,var(--color-error-icon)_8%,var(--color-background))]'
);

/** A changed card's number and sign, in the change's colour. */
export const ROW_NUMBER_CHANGE_CLASS = cn(
  'gap-0.5 group-data-[change]/row:font-semibold',
  'group-data-[change=add]/row:text-success group-data-[change=update]/row:text-warning-text group-data-[change=delete]/row:text-error'
);

export const CHANGE_SIGN_CLASS = 'font-mono';

/** The decision header's "Undo changes" text button. It does not shrink or wrap, so the name truncates first. */
export const UNDO_CHANGES_BUTTON_CLASS =
  'inline-flex h-[22px] shrink-0 cursor-pointer items-center gap-1 rounded border-0 bg-transparent px-1.5 text-xs font-medium whitespace-nowrap text-warning-text hover:bg-background-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring forced-colors:text-[CanvasText] [&_svg]:size-3 [&_svg]:shrink-0';

export const MOVED_ICON_CLASS = 'size-3';

export const HIT_POLICY_CHANGE_CLASS = cn(HEADER_LABEL_CLASS, 'inline-flex items-baseline gap-1');

export const FOLD_ROW_CLASS = ROW_SEPARATOR_CLASS;

export const FOLD_BUTTON_CLASS =
  'w-full justify-start rounded-lg border border-dashed border-border-de-emp text-foreground-de-emp';

/** The hit policy's words after the rule count, read-only. */
export const POLICY_WORDS_CLASS = 'shrink-0 text-xs text-foreground-de-emp';

/** The dot between the rule count and the hit policy. */
export const POLICY_SEPARATOR_CLASS = 'shrink-0 text-xs text-foreground-de-emp';

/** The condition being edited, drawn in its sentence; its fields and buttons stand where its words were. */
export const CONDITION_EDITOR_CLASS = 'group/condition rounded [box-decoration-break:clone]';

const CONDITION_EDITOR_BUTTON_CLASS =
  'inline-block h-[var(--sentence-line)] max-w-full cursor-pointer truncate rounded px-0.5 align-top leading-[var(--sentence-line)] hover:bg-primary/10 data-[state=open]:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary';

export const CONDITION_EDITOR_BUTTON_KIND_CLASS = {
  name: cn(CONDITION_EDITOR_BUTTON_CLASS, 'font-medium text-foreground'),
  operator: cn(CONDITION_EDITOR_BUTTON_CLASS, 'text-foreground-de-emp'),
  value: cn(
    CONDITION_EDITOR_BUTTON_CLASS,
    'font-medium text-foreground data-[empty]:font-normal data-[empty]:text-foreground-de-emp'
  ),
} as const;

export const CONDITION_EDITOR_WORD_CLASS = 'text-foreground-de-emp';

/** A text field at the height of the sentence line; `--condition-field-chars` sets its width in characters. */
export const CONDITION_EDITOR_FIELD_CLASS =
  'inline-block h-[var(--sentence-line)] min-w-0 w-[calc(var(--condition-field-chars)*1ch+0.5rem)] max-w-full rounded px-1 py-0 align-top text-sm font-medium text-foreground focus-visible:ring-offset-0 future:h-[var(--sentence-line)] future:rounded future:py-0 future:focus-visible:ring-offset-0';

export const CONDITION_EDITOR_LIST_CLASS = cn(
  'w-64 max-w-[calc(100vw-1rem)] p-2',
  POPOVER_SURFACE_CLASS
);

export const DESTRUCTIVE_MENU_ITEM_CLASS =
  'text-destructive focus:bg-destructive/10 focus:text-destructive';

/** The box under an entered condition: it floats, so it adds no height to the line. */
export const CONDITION_CELL_BAR_CLASS = cn(
  'fixed inset-auto z-50 m-0 mt-1 flex w-max max-w-[min(20rem,calc(100vw-1rem))] flex-col gap-1.5 rounded-md border border-border-de-emp p-2 text-xs text-popover-foreground shadow-md future:rounded-lg',
  POPOVER_SURFACE_CLASS
);

export const CONDITION_CELL_BAR_ENDS_CLASS = 'flex flex-wrap items-center gap-x-4 gap-y-1';

export const CONDITION_CELL_BAR_END_CLASS = 'flex items-center gap-1.5';

export const CONDITION_CELL_BAR_ACTIONS_CLASS = 'flex justify-end';
