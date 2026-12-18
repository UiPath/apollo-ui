import { useLayoutEffect, useRef, useState } from 'react';
import type { BandMode } from './BandList';
import type { ColumnEdit, ColumnPopoverProps } from './ColumnPopover';
import type { EditorOverlayProps } from './EditorOverlay';
import type { SentenceBand } from './sentenceTypes';
import type { EditorAnchor } from './useEditorPlacement';
import type { RuleWindow } from './useRuleWindow';

export interface ColumnEditingParams<Type> {
  column: ColumnEdit<Type> | undefined;
  bands: readonly SentenceBand[];
  container: RuleWindow['container'];
  /** How many rules read each input, by column id; an input with none is read by none. */
  readers: ReadonlyMap<string, number>;
  /** How many rules set each output, by column id. */
  setters: ReadonlyMap<string, number>;
}

/** The open pill's column and the actions that settle its popover. */
export interface OpenColumnEditor<Type>
  extends Pick<
    ColumnPopoverProps<Type>,
    'column' | 'field' | 'onApply' | 'onCancel' | 'onMoreProperties'
  > {
  /** The card a click on the pill opens first, or the form its Rename opens. */
  stage: 'card' | 'form';
  ruleCount: number;
  onRename: () => void;
  onRemove: (() => void) | undefined;
  anchor: EditorAnchor;
  onDismiss: NonNullable<EditorOverlayProps['onPressOutside']>;
}

/** Plain pills, or the pills' toggle, which opens a popover or closes it from its own pill, the column whose popover is open, or null, and its editor. */
export type ColumnEditing<Type> =
  | { kind: 'plain' }
  | {
      kind: 'edit';
      pills: Pick<Extract<BandMode, { kind: 'edit' }>, 'onToggle' | 'openColumnId'>;
      editor: OpenColumnEditor<Type> | undefined;
    };

const pillOf = (section: HTMLElement | null, columnId: string): HTMLElement | undefined =>
  [...(section?.querySelectorAll<HTMLElement>('[data-band-id] li[data-column-id]') ?? [])]
    .find((item) => item.dataset.columnId === columnId)
    ?.querySelector<HTMLElement>('button') ?? undefined;

/** Which band column's card or form is open; Apply, Cancel and Escape return focus to its pill, a press outside leaves it where it lands. */
export const useColumnEditing = <Type>({
  column,
  bands,
  container,
  readers,
  setters,
}: ColumnEditingParams<Type>): ColumnEditing<Type> => {
  const [opened, setOpened] = useState<{ id: string; stage: 'card' | 'form' } | null>(null);
  const openId = opened?.id ?? null;
  const refocusRef = useRef<{
    columnId: string;
    bandId: string | undefined;
    nextId?: string;
  } | null>(null);
  const open =
    column && openId !== null
      ? bands.flatMap((band) => band.columns).find((candidate) => candidate.id === openId)
      : undefined;
  const field = column && open ? column.field(open.id) : undefined;
  if (openId !== null && !field) setOpened(null);

  useLayoutEffect(() => {
    const target = refocusRef.current;
    if (openId !== null || target === null) return;
    refocusRef.current = null;
    const section = container();
    const band = section?.querySelector<HTMLElement>(`[data-band-id="${target.bandId}"]`);
    const more = band?.querySelector<HTMLElement>('[data-band-more]');
    const add = band?.querySelector<HTMLElement>('[data-band-add] button');
    const next = target.nextId === undefined ? undefined : pillOf(section, target.nextId);
    const anyBandControl =
      section?.querySelector<HTMLElement>(
        '[data-band-id] li[data-column-id] button, [data-band-id] [data-band-add] button'
      ) ?? undefined;
    (pillOf(section, target.columnId) ?? next ?? more ?? add ?? anyBandControl)?.focus();
  }, [openId, container, bands]);

  const bandOf = (columnId: string) =>
    bands.find((band) => band.columns.some((item) => item.id === columnId));
  const close = (columnId: string, refocus: boolean) => {
    refocusRef.current = refocus ? { columnId, bandId: bandOf(columnId)?.id } : null;
    setOpened(null);
  };
  const editorOf = (
    edit: ColumnEdit<Type>,
    shown: OpenColumnEditor<Type>['column'],
    shownField: OpenColumnEditor<Type>['field']
  ): OpenColumnEditor<Type> => {
    const { onMoreProperties } = edit;
    const { onRemove } = edit;
    return {
      stage: opened?.stage ?? 'card',
      ruleCount: (shownField.kind === 'input' ? readers : setters).get(shown.id) ?? 0,
      onRename: () => setOpened({ id: shown.id, stage: 'form' }),
      onRemove:
        onRemove &&
        (() => {
          const siblings = bandOf(shown.id)?.columns ?? [];
          const at = siblings.findIndex((item) => item.id === shown.id);
          close(shown.id, true);
          if (refocusRef.current)
            refocusRef.current.nextId = (siblings[at + 1] ?? siblings[at - 1])?.id;
          onRemove(shown.id);
        }),
      column: shown,
      field: shownField,
      anchor: (section) => pillOf(section, shown.id),
      onApply: (change) => {
        if (Object.keys(change).some((key) => key !== 'kind')) edit.onCommit(shown.id, change);
        close(shown.id, true);
      },
      onCancel: () => close(shown.id, true),
      onDismiss: () => close(shown.id, false),
      onMoreProperties:
        onMoreProperties &&
        (() => {
          close(shown.id, false);
          onMoreProperties(shown.id);
        }),
    };
  };

  if (!column) return { kind: 'plain' };
  return {
    kind: 'edit',
    pills: {
      onToggle: (columnId) =>
        setOpened((current) => (current?.id === columnId ? null : { id: columnId, stage: 'card' })),
      openColumnId: open && field ? open.id : null,
    },
    editor: open && field ? editorOf(column, open, field) : undefined,
  };
};
