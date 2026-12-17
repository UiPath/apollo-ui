import { useState } from 'react';
import type { AllowedValueListProps } from './AllowedValueList';
import type { PopoverSelectOption } from './PopoverSelect';
import type { RangeFieldsProps } from './RangeFields';
import type { ValueChecklistProps } from './ValueChecklist';
import type { HeldValues, RangeEnds, ValueCommit, ValueFieldData, ValueShape } from './valueTypes';

/** An operator the select offers by its place among the host's, worded, with how many values it takes. */
export interface OperatorChoice extends PopoverSelectOption {
  place: number;
  shape: ValueShape;
}

const NO_OPERATORS: readonly OperatorChoice[] = [];

const BOTH_INCLUDED: RangeEnds = { lowInclusive: true, highInclusive: true };

const filled = (values: readonly string[]): string[] => [
  ...new Set(values.filter((value) => value.trim() !== '')),
];

/** The To a range takes from its From: twice a positive number, a number plus 100 otherwise, else the From itself. */
export const rangeEndAfter = (low: string): string => {
  const number = Number(low);
  if (low.trim() === '' || !Number.isFinite(number)) return low;
  return String(number > 0 ? number * 2 : number + 100);
};

/** The host's operators as the select offers them. */
export const operatorsOf = (field: ValueFieldData<number>): readonly OperatorChoice[] =>
  field.kind === 'condition'
    ? field.operators.map(({ operator, label, shape }) => ({
        id: String(operator),
        place: operator,
        label,
        shape,
      }))
    : NO_OPERATORS;

const heldValuesOf = (held: HeldValues<number>): readonly string[] => {
  switch (held.shape) {
    case 'single':
      return [held.value];
    case 'range':
      return [held.low, held.high];
    case 'list':
      return held.values;
    case 'valueless':
      return [];
  }
};

/** The messages that say why Apply is off. */
export interface DraftProblemLabels {
  /** A condition being added that has no value yet, e.g. "Enter a value". */
  missingValue: string;
  /** A range with an empty end, e.g. "Enter both ends". */
  missingEnd: string;
  /** A list with no value checked, e.g. "Check a value". */
  noValueChecked: string;
}

/** Why the draft cannot be applied yet. */
export type DraftProblem = keyof DraftProblemLabels;

/** `hidesHeld` when the cell holds a value that allowed values show in place of, which a blank pick would hide. */
const problemOf = (
  commit: ValueCommit<number>,
  adds: boolean,
  hidesHeld: boolean
): DraftProblem | null => {
  switch (commit.kind) {
    case 'range':
      return commit.low.trim() === '' || commit.high.trim() === '' ? 'missingEnd' : null;
    case 'list':
      return commit.values.length > 0 ? null : 'noValueChecked';
    case 'valueless':
      return null;
    case 'expression':
      return (adds || hidesHeld) && commit.text.trim() === '' ? 'missingValue' : null;
    default:
      return (adds || hidesHeld) && commit.value.trim() === '' ? 'missingValue' : null;
  }
};

/** The commit and problem a change to the draft will produce. */
export interface DraftPreview {
  commit: ValueCommit<number>;
  problem: DraftProblem | null;
}

/** The popover's draft: its operator, the values, range ends and listed values it takes, and what it commits. */
export interface ShapeDraft {
  /** A condition's operators and the picked one; null for an outcome or an expression. */
  picker: { operators: readonly OperatorChoice[]; operator: number } | null;
  shape: ValueShape;
  values: readonly string[];
  text: string;
  high: string;
  ends: RangeEnds;
  allowedValues: readonly string[];
  listed: readonly string[];
  checked: readonly string[];
  /** The values of a list the condition held when it opened, else none. */
  heldList: readonly string[];
  /** The value the host holds at a sentence index: a condition's by index, else the whole cell's. */
  heldValueAt: (index: number) => string | undefined;
  /** The text in a list's add field, which a commit adds to the list. */
  adding: string;
  current: ValueCommit<number>;
  /** The commit of one value picked in place of the text. */
  commitOf: (text: string) => ValueCommit<number>;
  /** Why Apply is off, or null while the draft can be applied. */
  problem: DraftProblem | null;
  /** The single checked value while it is the only one, which cannot be unchecked. */
  lastChecked: string | undefined;
  /** What `current` and `problem` become once `changeOperator` runs, known before the state updates. */
  withOperator: (place: number) => DraftPreview;
  /** What `current` and `problem` become once `setText` runs, known before the state updates. */
  withText: (text: string) => DraftPreview;
  setText: AllowedValueListProps['onChoose'];
  setRange: RangeFieldsProps['onChange'];
  toggle: ValueChecklistProps['onToggle'];
  add: NonNullable<ValueChecklistProps['onAdd']>;
  setAdding: ValueChecklistProps['onAddingChange'];
  changeOperator: (place: number) => void;
}

/**
 * `index` is the value the user clicked, which a list or range keeps once its operator takes one value.
 * An empty value commits the held one, else the first allowed value. An empty To follows the From.
 */
export const useShapeDraft = (
  field: ValueFieldData<number>,
  value: string,
  adds: boolean,
  index = 0
): ShapeDraft => {
  const opened =
    field.kind === 'condition'
      ? heldValuesOf(field.held)
      : [field.kind === 'expression' ? field.expression : value];
  const [values, setValues] = useState<readonly string[]>(opened);
  const [ends, setEnds] = useState(
    field.kind === 'condition' && field.held.shape === 'range' ? field.held.ends : BOTH_INCLUDED
  );
  const [held] = useState(() => filled(opened));
  const [entries, setEntries] = useState(held);
  const [adding, setAdding] = useState('');
  const [operator, setOperator] = useState(() =>
    field.kind === 'condition' ? field.held.operator : undefined
  );
  const operators = operatorsOf(field);
  const allowedValues = filled(field.allowedValues);
  const shapeOf = (place: number | undefined): ValueShape =>
    operators.find((option) => option.place === place)?.shape ?? 'single';
  const valuesAfter = (place: number): readonly string[] => {
    const addressed = values[index] ?? values[0] ?? '';
    if (shapeOf(place) === 'single' && shapeOf(operator) !== 'single') return [addressed];
    if (shapeOf(place) === 'range' && shapeOf(operator) !== 'range') {
      const low = addressed.trim() === '' ? (held[0] ?? '') : addressed;
      return [low, rangeEndAfter(low)];
    }
    return values;
  };
  const heldRange = field.kind === 'condition' && field.held.shape === 'range' ? field.held : null;
  const singleOr = (single: string): string =>
    single.trim() !== '' ? single : (held[index] ?? held[0] ?? allowedValues[0] ?? '');
  const typed = adding.trim();
  const rankAmongHeld = (candidate: string, ordered: readonly string[]) => {
    const heldAt = held.indexOf(candidate);
    return heldAt < 0 ? held.length + ordered.indexOf(candidate) : heldAt;
  };
  const derive = (
    place: number | undefined,
    nextValues: readonly string[],
    nextEntries: readonly string[]
  ) => {
    const nextShape = shapeOf(place);
    const [nextText = '', nextHigh = ''] = nextValues;
    const nextListed = filled([...allowedValues, ...nextEntries]);
    const offered = new Set(nextListed);
    const nextChecked = filled(nextValues).filter((candidate) => offered.has(candidate));
    const withCheckedOf = (option: string): string[] => {
      const ordered = filled([...nextChecked, option]);
      const rank = (candidate: string) => rankAmongHeld(candidate, ordered);
      return ordered.sort((left, right) => rank(left) - rank(right));
    };
    const commitOf = (single: string): ValueCommit<number> => {
      if (field.kind === 'outcome') return { kind: 'outcome', value: single };
      if (field.kind === 'expression' || place === undefined)
        return { kind: 'expression', text: single };
      switch (nextShape) {
        case 'range': {
          const low = single.trim() !== '' ? single : (heldRange?.low ?? held[0] ?? nextHigh);
          const highOr = nextHigh.trim() !== '' ? nextHigh : (heldRange?.high ?? '');
          const high = highOr.trim() !== '' ? highOr : rangeEndAfter(low);
          return { kind: 'range', operator: place, low, high, ends };
        }
        case 'list': {
          const listed = typed ? withCheckedOf(typed) : nextChecked;
          const fallback = held.length > 0 ? held : allowedValues.slice(0, 1);
          return { kind: 'list', operator: place, values: listed.length > 0 ? listed : fallback };
        }
        case 'valueless':
          return { kind: 'valueless', operator: place };
        default:
          return { kind: 'single', operator: place, value: singleOr(single) };
      }
    };
    const commit = commitOf(nextText);
    return {
      shape: nextShape,
      text: nextText,
      high: nextHigh,
      listed: nextListed,
      checked: nextChecked,
      withChecked: withCheckedOf,
      commitOf,
      commit,
      problem: problemOf(commit, adds, held.length > 0 && allowedValues.length > 0),
    };
  };
  const now = derive(operator, values, entries);
  const { shape, text, high, listed, checked, withChecked, commitOf } = now;
  const lastChecked = checked.length === 1 ? checked[0] : undefined;
  const previewOf = (outcome: ReturnType<typeof derive>): DraftPreview => ({
    commit: outcome.commit,
    problem: outcome.problem,
  });

  return {
    picker: operator === undefined ? null : { operators, operator },
    shape,
    values,
    text,
    high,
    ends,
    allowedValues,
    listed,
    checked,
    heldList: field.kind === 'condition' && field.held.shape === 'list' ? field.held.values : [],
    heldValueAt: (index: number) => (field.kind === 'condition' ? opened[index] : opened[0]),
    adding,
    current: now.commit,
    commitOf,
    problem: now.problem,
    lastChecked,
    withOperator: (place: number) =>
      previewOf(
        derive(
          place,
          valuesAfter(place),
          shapeOf(place) === 'list' ? filled([...entries, ...values]) : entries
        )
      ),
    withText: (next: string) => previewOf(derive(operator, [next, ...values.slice(1)], entries)),
    setText: (next: string) => setValues([next, ...values.slice(1)]),
    setRange: (low: string, nextHigh: string, nextEnds: RangeEnds) => {
      setValues([low, nextHigh, ...values.slice(2)]);
      setEnds(nextEnds);
    },
    toggle: (option: string, on: boolean) => {
      if (!on && option === lastChecked) return;
      setValues(on ? withChecked(option) : checked.filter((candidate) => candidate !== option));
    },
    add: (option: string) => {
      setEntries(filled([...entries, option]));
      setValues(withChecked(option));
      setAdding('');
    },
    setAdding,
    changeOperator: (place: number) => {
      if (shapeOf(place) === 'list') setEntries(filled([...entries, ...values]));
      setValues(valuesAfter(place));
      setOperator(place);
    },
  };
};
