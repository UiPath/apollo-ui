import type { OperatorChoice } from './useShapeDraft';
import type { ValuePopoverLabels } from './ValuePopover';

/** The strings of the controls drawn inside a condition's sentence. */
export interface ConditionEditorLabels {
  /** The heading above the inputs a condition can change to. */
  changeInputTo: string;
  removeThisCondition: string;
  /** The input name button's accessible name, e.g. "income, input". */
  conditionInput: (name: string) => string;
  /** The operator button's accessible name, e.g. "Operator: is". */
  operatorIs: (label: string) => string;
  conditionValue: string;
  /** The word between the two ends of a range. */
  rangeAnd: string;
}

/** An entry of the menu on a condition's input name. */
export type NameMenuEntry =
  | { kind: 'decision'; text: string }
  | { kind: 'label'; text: string }
  | { kind: 'input'; columnId: string; name: string }
  | { kind: 'separator' }
  | { kind: 'remove'; text: string };

/** An entry of the list on a condition's operator. */
export type OperatorMenuEntry =
  | { kind: 'operator'; place: number; label: string; checked: boolean }
  | { kind: 'separator' }
  | { kind: 'expression'; text: string };

/** The input name menu: Open decision for a produced input, the inputs the rule has no condition on, when the host can change one, then Remove this condition. */
export const nameMenuEntriesOf = ({
  unused,
  canChange,
  producer,
  labels,
}: {
  unused: readonly { id: string; name: string }[];
  canChange: boolean;
  producer?: { label: string };
  labels: Pick<ConditionEditorLabels, 'changeInputTo' | 'removeThisCondition'>;
}): NameMenuEntry[] => [
  ...(producer
    ? [
        { kind: 'decision', text: producer.label } satisfies NameMenuEntry,
        { kind: 'separator' } satisfies NameMenuEntry,
      ]
    : []),
  ...(canChange && unused.length > 0
    ? [
        { kind: 'label', text: labels.changeInputTo } satisfies NameMenuEntry,
        ...unused.map(({ id, name }): NameMenuEntry => ({ kind: 'input', columnId: id, name })),
        { kind: 'separator' } satisfies NameMenuEntry,
      ]
    : []),
  { kind: 'remove', text: labels.removeThisCondition },
];

/** The operator list: each operator with the current one checked, then Edit expression. */
export const operatorMenuEntriesOf = ({
  operators,
  current,
  labels,
}: {
  operators: readonly OperatorChoice[];
  current: number;
  labels: Pick<ValuePopoverLabels, 'editExpression'>;
}): OperatorMenuEntry[] => [
  ...operators.map(
    ({ place, label }): OperatorMenuEntry => ({
      kind: 'operator',
      place,
      label,
      checked: place === current,
    })
  ),
  { kind: 'separator' },
  { kind: 'expression', text: labels.editExpression },
];
