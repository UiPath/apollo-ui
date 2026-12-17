import { useState } from 'react';
import type { CellEdit, DecisionTextEdit, DecisionTextEditLabels } from './decisionTextTypes';
import { hostCommitOf, refusedValuesOf, viewFieldOf } from './hostValues';
import type { SentenceBandColumn, SentenceCellId, SentenceValueId } from './sentenceTypes';
import { type EditState, type EditVoice, useEditState } from './useEditState';
import { valueKey } from './useValueEditing';
import type { OperatorOffer, ValueFieldData } from './valueTypes';

/** The open value's key, the cell it is of, and the host's field its editor opened on. */
interface OpenField<Op> {
  key: string;
  value: SentenceValueId;
  field: ValueFieldData<Op>;
}

/** One render's open value key, known once the edit state is. */
interface RenderedKey {
  key: string | null;
  value: SentenceValueId | null;
}

/** The host's edit with each operator by its place in the field its editor opened on, its allowed values live, and each refusal worded with its column's name. */
const wordedEditOf = <Op, Type, Refusal>(
  {
    onCommit,
    onChangeInput,
    onClearCell,
    wordRefusal,
    valueField: hostField,
    column: _column,
    ...rest
  }: DecisionTextEdit<Op, Type, Refusal>,
  opened: OpenField<Op> | null,
  rendered: RenderedKey,
  keep: (open: OpenField<Op>) => void,
  columnNameOf: (columnId: string) => string,
  labels: Pick<DecisionTextEditLabels, 'operatorNotOffered'>
): CellEdit => {
  const keptField = () => (opened && opened.key === rendered.key ? opened.field : null);
  const isOpenCell = (cell: SentenceCellId): boolean =>
    rendered.value !== null &&
    rendered.value.rowId === cell.rowId &&
    rendered.value.columnId === cell.columnId;
  const valueField = (cell: SentenceCellId): ValueFieldData<Op> => {
    const live = hostField(cell);
    if (!isOpenCell(cell)) return live;
    const kept = keptField();
    if (kept) return { ...kept, allowedValues: live.allowedValues };
    if (rendered.key !== null && rendered.value !== null) {
      keep({ key: rendered.key, value: rendered.value, field: live });
    }
    return live;
  };
  const offersOf = (cell: SentenceCellId): readonly OperatorOffer<Op>[] => {
    const field = isOpenCell(cell) ? (keptField() ?? hostField(cell)) : hostField(cell);
    return field.kind === 'condition' ? field.operators : [];
  };
  return {
    ...rest,
    valueField: (cell) => viewFieldOf(valueField(cell)),
    onCommit: (value, commit, move) => {
      const hostCommit = hostCommitOf(commit, offersOf(value));
      if (!hostCommit) return undefined;
      const refusal = onCommit(value, hostCommit, move);
      return refusal === undefined
        ? undefined
        : wordRefusal(refusal, {
            action: 'commit',
            column: columnNameOf(value.columnId),
            values: refusedValuesOf(hostCommit),
          });
    },
    onChangeInput:
      onChangeInput &&
      ((from, to, commit) => {
        const live = hostField(to);
        const hostCommit = hostCommitOf(commit, live.kind === 'condition' ? live.operators : []);
        if (!hostCommit) return labels.operatorNotOffered(columnNameOf(to.columnId));
        const refusal = onChangeInput(from, to, hostCommit);
        return refusal === undefined
          ? undefined
          : wordRefusal(refusal, {
              action: 'commit',
              column: columnNameOf(to.columnId),
              values: refusedValuesOf(hostCommit),
            });
      }),
    onClearCell: (cell) => {
      const refusal = onClearCell(cell);
      return refusal === undefined
        ? undefined
        : wordRefusal(refusal, { action: 'clear', column: columnNameOf(cell.columnId) });
    },
  };
};

/** The view's edit state on the host's edit: each open value keeps the field its editor opened on, and each refusal is worded with its column's name. */
export const useHostValueEdit = <Op, Type, Refusal>(
  edit: DecisionTextEdit<Op, Type, Refusal> | undefined,
  columns: readonly Pick<SentenceBandColumn<Type>, 'id' | 'name'>[],
  labels: DecisionTextEditLabels,
  voice: EditVoice
): EditState => {
  const [openField, setOpenField] = useState<OpenField<Op> | null>(null);
  const rendered: RenderedKey = { key: null, value: null };
  const columnNameOf = (columnId: string): string =>
    columns.find((column) => column.id === columnId)?.name ?? '';
  const state = useEditState(
    edit && wordedEditOf(edit, openField, rendered, setOpenField, columnNameOf, labels),
    labels,
    voice
  );
  rendered.value = state.edit?.editing ?? null;
  rendered.key = rendered.value ? valueKey(rendered.value) : null;
  if (openField && openField.key !== rendered.key) setOpenField(null);
  return state;
};
