import {
  CommandGroup,
  CommandItem,
  cn,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Search,
  Tooltip,
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipTrigger,
  VariablePickerContent,
  type VariablePickerItem,
} from '@uipath/apollo-wind';
import { Plus } from 'lucide-react';
import type React from 'react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { BandColumn, type BandColumnProps } from './BandColumn';
import type { LineTextLabels } from './LineText';
import { MarkTooltip } from './MarkTooltip';
import type { TableMarks } from './marks';
import {
  BAND_ADD_BUTTON_CLASS,
  BAND_COLUMNS_CLASS,
  BAND_MEASURE_CLASS,
  BAND_MEASURE_ROW_CLASS,
  BAND_MORE_DOT_CLASS,
  BAND_MORE_LINK_CLASS,
  BAND_MORE_LIST_CLASS,
  MEASURE_LABEL_CLASS,
  POPOVER_SURFACE_CLASS,
} from './sentenceStyles';
import type { BandColumnView, SentenceBand, SentenceNameToken } from './sentenceTypes';
import { useBandFit } from './useBandFit';

/** Pinned under the scrolling suggestions, so "New input…" shows without a scroll to the end of a long list. */
const NEW_INPUT_GROUP_CLASS = cn(
  'sticky bottom-0 border-t border-border-subtle p-1',
  POPOVER_SURFACE_CLASS
);

const NEW_INPUT_ITEM_CLASS = 'h-8 gap-1.5 rounded px-2 text-xs';

/** A cmdk value no variable id takes, so "New input…" never shares the selection of a suggestion. */
const NEW_INPUT_VALUE = 'decision-text:new-input';

/** apollo-wind's picker paints its list grey and highlights rows white; on the white popover rows highlight light blue instead. */
const INPUT_PICKER_CLASS =
  'bg-transparent [&_[data-slot=command-list]]:bg-transparent [&_[data-slot=command-item]:hover]:bg-primary/10 [&_[data-slot=command-item][data-selected=true]]:bg-primary/10';

/** How many of a band's columns show before the rest fold into "+N more" where the row cannot be measured. */
export const BAND_VISIBLE_COLUMNS = 3;

export interface BandOverflowLabels extends Pick<LineTextLabels, 'moreValues'> {
  searchInputs: (count: number) => string;
  searchOutputs: (count: number) => string;
  clearBandSearch: string;
  moreWithErrors: (count: number) => string;
  noMatchingInputs: string;
  noMatchingOutputs: string;
}

export interface BandAddLabels {
  bandAddInput: string;
  bandAddOutput: string;
  /** The placeholder of the suggested inputs' search. */
  searchSuggestedInputs: string;
  newInput: string;
}

/** The inputs the Inputs band's "+" lists, and what picking one does. */
export interface InputSuggestions {
  items: readonly VariablePickerItem[];
  onPick: (item: VariablePickerItem) => void;
}

export interface BandListProps {
  band: SentenceBand;
  marks: TableMarks['columns'];
  /** Prefix of its columns' badge ids, each followed by the column's index. */
  badgeIdPrefix: string;
  labels: BandColumnProps['labels'] & BandOverflowLabels & BandAddLabels;
  mode: BandMode;
  /** Adds a column to the band; no button when null. */
  onAddColumn: ((kind: SentenceNameToken['kind']) => void) | null;
  /** With it the Inputs "+" opens a searchable list of these and "New input…"; without it the "+" adds an empty input. */
  inputSuggestions?: InputSuggestions;
}

/** Plain pills; a diff's, with each column's change by id; or buttons that open the column whose popover is open, or null, under `editorId`. */
export type BandMode =
  | { kind: 'read' }
  | { kind: 'diff'; changes: ReadonlyMap<string, NonNullable<BandColumnProps['change']>> }
  | {
      kind: 'edit';
      onToggle: Extract<BandColumnProps['pill'], { kind: 'button' }>['onToggle'];
      openColumnId: string | null;
      editorId: string;
    };

const columnIdOf = (row: Element, target: EventTarget | null): string | null =>
  target instanceof Element && row.contains(target)
    ? (target.closest<HTMLElement>('[data-column-id]')?.dataset.columnId ?? null)
    : null;

/** A band's first columns, then a "+N more" link opening a searchable list of all of them; a diff shows every column. */
export const BandList: React.FC<BandListProps> = ({
  band,
  marks,
  badgeIdPrefix,
  labels,
  mode,
  onAddColumn,
  inputSuggestions,
}) => {
  const [query, setQuery] = useState('');
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const suggestionItems = useMemo(
    () => [...(inputSuggestions?.items ?? [])],
    [inputSuggestions?.items]
  );
  const moreRef = useRef<HTMLDivElement>(null);
  const moreContainer = useCallback(() => moreRef.current, []);
  const fit = useBandFit();
  const fitted = fit.count ?? BAND_VISIBLE_COLUMNS;
  const [more, setMore] = useState({ open: false, focused: false, count: fitted });
  const moreOpen = more.open && mode.kind !== 'diff';
  const holding = (more.open || more.focused) && mode.kind !== 'diff';
  const visible = mode.kind === 'diff' ? band.columns.length : holding ? more.count : fitted;
  const holdMore = (next: { open?: boolean; focused?: boolean }) =>
    setMore((was) => ({
      ...was,
      ...next,
      count: was.open || was.focused ? was.count : visible,
    }));
  const rowElement = useRef<HTMLUListElement | null>(null);
  const { rowRef } = fit;
  const attachRow = useCallback(
    (element: HTMLUListElement | null) => {
      rowElement.current = element;
      rowRef(element);
    },
    [rowRef]
  );
  const interactedOutside = useRef(false);
  const onCloseAutoFocus = (event: Event) => {
    const outside = interactedOutside.current;
    interactedOutside.current = false;
    const row = rowElement.current;
    const active = row?.ownerDocument.activeElement;
    const movedAway =
      active instanceof Element &&
      active !== row?.ownerDocument.body &&
      !row?.contains(active) &&
      !moreRef.current?.contains(active);
    if (outside || movedAway || fitted < band.columns.length) return;
    const chips = row?.querySelectorAll<HTMLElement>(':scope > li[data-column-id]');
    const last = chips?.[chips.length - 1];
    const fallback =
      row?.querySelector<HTMLElement>(':scope > [data-band-add] button') ??
      last?.querySelector<HTMLElement>('button') ??
      last;
    if (!fallback) return;
    event.preventDefault();
    if (!fallback.matches('button')) fallback.tabIndex = -1;
    fallback.focus();
  };
  const openId = mode.kind === 'edit' ? mode.openColumnId : null;
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const shown = band.columns.filter(
    (column, index) => index < visible || column.id === openId || column.id === focusedId
  );
  const hidden = band.columns.filter((column) => !shown.includes(column));
  if ((more.open || more.focused) && (mode.kind === 'diff' || hidden.length === 0)) {
    setMore({ open: false, focused: false, count: fitted });
    setQuery('');
  }
  const hiddenError = hidden.some((column) => marks.get(column.id)?.tone === 'error');
  const needle = query.trim().toLocaleLowerCase();
  const found = band.columns.flatMap((column, index) =>
    column.name.toLocaleLowerCase().includes(needle) ? [{ column, index }] : []
  );
  const isOutputs = band.id === 'outputs';
  const search = isOutputs ? labels.searchOutputs : labels.searchInputs;
  const addLabel = isOutputs ? labels.bandAddOutput : labels.bandAddInput;
  const suggestions = isOutputs || !inputSuggestions?.items.length ? undefined : inputSuggestions;
  if (suggestionsOpen && (!onAddColumn || !suggestions)) setSuggestionsOpen(false);
  const addButton = (
    <button
      type="button"
      className={BAND_ADD_BUTTON_CLASS}
      aria-label={addLabel}
      onClick={suggestions ? undefined : () => onAddColumn?.(isOutputs ? 'output' : 'input')}
    >
      <Plus aria-hidden className="size-3.5" />
    </button>
  );
  const chip = (column: BandColumnView, badgeId: string) => (
    <BandColumn
      key={column.id}
      column={column}
      mark={marks.get(column.id)}
      badgeId={badgeId}
      change={mode.kind === 'diff' ? mode.changes.get(column.id) : undefined}
      labels={labels}
      pill={
        mode.kind === 'edit'
          ? {
              kind: 'button',
              onToggle: mode.onToggle,
              openEditorId: column.id === mode.openColumnId ? mode.editorId : null,
            }
          : { kind: 'plain' }
      }
    />
  );
  return (
    <ul
      ref={attachRow}
      className={BAND_COLUMNS_CLASS}
      aria-label={band.label}
      data-diff={mode.kind === 'diff' || undefined}
      onFocus={(event) => setFocusedId(columnIdOf(event.currentTarget, event.target))}
      onBlur={(event) => setFocusedId(columnIdOf(event.currentTarget, event.relatedTarget))}
    >
      {shown.map((column, columnIndex) => chip(column, `${badgeIdPrefix}-${columnIndex}`))}
      {hidden.length > 0 && (
        <li className="flex min-w-0 shrink" data-band-more-item>
          <Popover
            open={moreOpen}
            onOpenChange={(open) => {
              if (!open) setQuery('');
              holdMore({ open });
            }}
          >
            <PopoverTrigger asChild>
              <button
                type="button"
                className={BAND_MORE_LINK_CLASS}
                data-band-more
                data-error={hiddenError}
                onFocus={() => holdMore({ focused: true })}
                onBlur={() => holdMore({ focused: false })}
                aria-label={hiddenError ? labels.moreWithErrors(hidden.length) : undefined}
              >
                {hiddenError && <span aria-hidden className={BAND_MORE_DOT_CLASS} />}
                <span className="min-w-0 truncate" title={labels.moreValues(hidden.length)}>
                  {labels.moreValues(hidden.length)}
                </span>
              </button>
            </PopoverTrigger>
            <PopoverContent
              ref={moreRef}
              onInteractOutside={() => {
                interactedOutside.current = true;
              }}
              onCloseAutoFocus={onCloseAutoFocus}
              align="start"
              className={cn(
                'flex max-h-[var(--radix-popover-content-available-height)] w-72 flex-col p-0',
                POPOVER_SURFACE_CLASS
              )}
              aria-label={band.label}
            >
              <div className="border-b border-border-subtle p-2">
                <Search
                  value={query}
                  onValueChange={setQuery}
                  placeholder={search(band.columns.length)}
                  aria-label={search(band.columns.length)}
                  strings={{ clear: labels.clearBandSearch }}
                />
              </div>
              {found.length > 0 ? (
                <ul className={BAND_MORE_LIST_CLASS} aria-label={band.label}>
                  {found.map(({ column, index }) => chip(column, `${badgeIdPrefix}-more-${index}`))}
                </ul>
              ) : (
                <output className="block p-3 text-xs text-foreground-de-emp">
                  {isOutputs ? labels.noMatchingOutputs : labels.noMatchingInputs}
                </output>
              )}
              <MarkTooltip container={moreContainer} dataTestId={`${badgeIdPrefix}-more`} />
            </PopoverContent>
          </Popover>
        </li>
      )}
      {onAddColumn && (
        <li className="flex shrink-0" data-band-add>
          <TooltipProvider>
            <Popover open={suggestionsOpen} onOpenChange={setSuggestionsOpen}>
              <Tooltip>
                <TooltipTrigger asChild>
                  {suggestions ? <PopoverTrigger asChild>{addButton}</PopoverTrigger> : addButton}
                </TooltipTrigger>
                <TooltipPortal>
                  <TooltipContent>{addLabel}</TooltipContent>
                </TooltipPortal>
              </Tooltip>
              {suggestions && (
                <PopoverContent
                  align="start"
                  className={cn(
                    'flex max-h-[var(--radix-popover-content-available-height)] w-72 flex-col p-0',
                    POPOVER_SURFACE_CLASS
                  )}
                  aria-label={addLabel}
                >
                  <VariablePickerContent
                    className={INPUT_PICKER_CLASS}
                    items={suggestionItems}
                    placeholder={labels.searchSuggestedInputs}
                    emptyText={labels.noMatchingInputs}
                    insertLabel={labels.bandAddInput}
                    onSelect={(item) => {
                      setSuggestionsOpen(false);
                      suggestions.onPick(item);
                    }}
                    footer={
                      <CommandGroup className={NEW_INPUT_GROUP_CLASS}>
                        <CommandItem
                          value={NEW_INPUT_VALUE}
                          className={NEW_INPUT_ITEM_CLASS}
                          onSelect={() => {
                            setSuggestionsOpen(false);
                            onAddColumn('input');
                          }}
                        >
                          <Plus aria-hidden className="size-3.5" />
                          {labels.newInput}
                        </CommandItem>
                      </CommandGroup>
                    }
                  />
                </PopoverContent>
              )}
            </Popover>
          </TooltipProvider>
        </li>
      )}
      {mode.kind !== 'diff' && (
        <li aria-hidden className={BAND_MEASURE_CLASS} data-band-measure>
          <ul ref={fit.measureRef} className={BAND_MEASURE_ROW_CLASS}>
            {band.columns.map((column, index) => (
              <BandColumn
                key={column.id}
                column={column}
                mark={marks.get(column.id)}
                badgeId={`${badgeIdPrefix}-measure-${index}`}
                change={undefined}
                labels={labels}
                pill={{ kind: 'measure' }}
              />
            ))}
            {band.columns.slice(1).map((column, index) => {
              const left = band.columns.slice(index + 1);
              const error = left.some((each) => marks.get(each.id)?.tone === 'error');
              return (
                <li key={column.id} className={BAND_MORE_LINK_CLASS} data-more-for={index + 1}>
                  {error && <span className={BAND_MORE_DOT_CLASS} />}
                  <span
                    className={MEASURE_LABEL_CLASS}
                    data-measure-label={labels.moreValues(left.length)}
                  />
                </li>
              );
            })}
            {onAddColumn && <li className={BAND_ADD_BUTTON_CLASS} data-band-add />}
          </ul>
        </li>
      )}
    </ul>
  );
};
