import type {
  SentenceBandColumn,
  SentenceCellId,
  SentenceLine,
  SentenceNameToken,
  SentencePart,
  SentenceRule,
  SentenceValueId,
} from '../sentenceTypes';
import type { RangeEnds, ValueCommit } from '../valueTypes';
import type { SentenceColumns } from './sentences.fixtures';

/** A commit of a condition by its operator. */
export type ConditionCommit<Op> = Exclude<ValueCommit<Op>, { kind: 'outcome' | 'expression' }>;

/** A column of the story table. */
type EditableColumn = Pick<SentenceBandColumn<unknown>, 'id' | 'name'>;

/** An input of the story table, and the decision that produces it, by id and by name, when another one does. */
type EditableInput = EditableColumn &
  Pick<Extract<SentenceNameToken, { kind: 'input' }>, 'producedBy'> &
  Pick<SentenceBandColumn<unknown>, 'outcomeOf'>;

/** One condition of a rule: its input, its operator words, its values, what joins them, and a range's ends. */
interface EditableCondition {
  inputId: string;
  operator: string;
  values: string[];
  joiner: string;
  ends?: RangeEnds;
}

/** One rule of the story table: its outcome per output and its conditions. */
interface EditableRule {
  rowId: string;
  name?: string;
  outcomes: Readonly<Record<string, string>>;
  conditions: EditableCondition[];
}

/** A small decision table a story host edits and words back into sentences. */
export interface EditableTable {
  inputs: EditableInput[];
  outputs: EditableColumn[];
  rules: EditableRule[];
  nextId: number;
}

const inputToken = (input: EditableInput): SentenceNameToken => ({
  kind: 'input',
  columnId: input.id,
  text: input.name,
  producedBy: input.producedBy,
});

const outputToken = (output: EditableColumn): SentenceNameToken => ({
  kind: 'output',
  columnId: output.id,
  text: output.name,
});

const conditionParts = (input: EditableInput, condition: EditableCondition): SentencePart[] => [
  inputToken(input),
  ` ${condition.operator} `,
  ...condition.values.flatMap((text, index): SentencePart[] => [
    ...(index === 0 ? [] : [condition.joiner]),
    { kind: 'value', columnId: input.id, index, text },
  ]),
];

/** The rule's conditions in input order, each with its input. */
const orderedConditions = (table: EditableTable, rule: EditableRule) =>
  table.inputs.flatMap((input) => {
    const condition = rule.conditions.find((candidate) => candidate.inputId === input.id);
    return condition ? [{ input, condition }] : [];
  });

/** The table's rules, worded: up to two conditions in the lead, more as lines. */
export const wordedRules = (table: EditableTable): SentenceRule[] =>
  table.rules.map((rule) => {
    const conditions = orderedConditions(table, rule);
    const heading = table.outputs.flatMap((output, index): SentencePart[] => [
      ...(index === 0 ? [] : [' · ']),
      outputToken(output),
      ' is ',
      { kind: 'value', columnId: output.id, index: 0, text: rule.outcomes[output.id] ?? '' },
    ]);
    if (conditions.length === 0) {
      return { rowId: rule.rowId, name: rule.name, heading, lead: ['in every case'], lines: [] };
    }
    if (conditions.length <= 2) {
      const lead = conditions.flatMap(({ input, condition }, index): SentencePart[] => [
        index === 0 ? 'when ' : ' and ',
        ...conditionParts(input, condition),
      ]);
      return { rowId: rule.rowId, name: rule.name, heading, lead, lines: [] };
    }
    const lines = conditions.map(
      ({ input, condition }): SentenceLine => ({
        columnId: input.id,
        parts: conditionParts(input, condition),
      })
    );
    return {
      rowId: rule.rowId,
      name: rule.name,
      heading,
      lead: ['when all of these are true:'],
      lines,
    };
  });

/** The table's inputs and outputs. */
export const tableColumns = ({ inputs, outputs }: EditableTable): SentenceColumns => ({
  inputs: inputs.map(({ id, name, outcomeOf }) => ({
    id,
    name,
    type: 'text',
    ...(outcomeOf === undefined ? {} : { outcomeOf }),
  })),
  outputs: outputs.map(({ id, name }) => ({ id, name, type: 'text' })),
});

/** Whether a column of the table is one of its outputs. */
export const isOutput = (table: EditableTable, columnId: string): boolean =>
  table.outputs.some((output) => output.id === columnId);

const mapRule = (
  table: EditableTable,
  rowId: string,
  change: (rule: EditableRule) => EditableRule
): EditableTable => ({
  ...table,
  rules: table.rules.map((rule) => (rule.rowId === rowId ? change(rule) : rule)),
});

/** The table with one value written: an outcome, a condition's value, or a new `is` condition. */
export const tableWithValue = (
  table: EditableTable,
  target: SentenceValueId,
  text: string
): EditableTable =>
  mapRule(table, target.rowId, (rule) => {
    if (isOutput(table, target.columnId)) {
      return { ...rule, outcomes: { ...rule.outcomes, [target.columnId]: text } };
    }
    const existing = rule.conditions.find((condition) => condition.inputId === target.columnId);
    if (!existing) {
      return text === ''
        ? rule
        : {
            ...rule,
            conditions: [
              ...rule.conditions,
              { inputId: target.columnId, operator: 'is', values: [text], joiner: ', ' },
            ],
          };
    }
    const values = existing.values.map((value, index) => (index === target.index ? text : value));
    return {
      ...rule,
      conditions: rule.conditions.map((condition) =>
        condition === existing ? { ...condition, values } : condition
      ),
    };
  });

/** A condition commit's values, and a range's ends. */
const writtenValuesOf = (
  commit: ConditionCommit<string>
): Pick<EditableCondition, 'values' | 'ends'> => {
  switch (commit.kind) {
    case 'single':
      return { values: [commit.value] };
    case 'range':
      return { values: [commit.low, commit.high], ends: commit.ends };
    case 'list':
      return { values: [...commit.values] };
    case 'valueless':
      return { values: [] };
  }
};

/** The table with a condition's committed operator words, values and range ends written, the condition added when the rule has none. */
export const tableWithCondition = (
  table: EditableTable,
  target: SentenceValueId,
  commit: ConditionCommit<string>
): EditableTable =>
  mapRule(table, target.rowId, (rule) => {
    const { values, ends } = writtenValuesOf(commit);
    const written: EditableCondition = {
      inputId: target.columnId,
      operator: commit.operator,
      values,
      joiner: ends ? ' and ' : ', ',
      ends,
    };
    const held = rule.conditions.some((condition) => condition.inputId === target.columnId);
    return {
      ...rule,
      conditions: held
        ? rule.conditions.map((condition) =>
            condition.inputId === target.columnId ? written : condition
          )
        : [...rule.conditions, written],
    };
  });

/** The table with one value written as an expression: an outcome as is, a condition as `matches` it. */
export const tableWithExpression = (
  table: EditableTable,
  target: SentenceValueId,
  text: string
): EditableTable =>
  isOutput(table, target.columnId)
    ? tableWithValue(table, target, text)
    : mapRule(table, target.rowId, (rule) => ({
        ...rule,
        conditions: [
          ...rule.conditions.filter((condition) => condition.inputId !== target.columnId),
          { inputId: target.columnId, operator: 'matches', values: [text], joiner: ', ' },
        ],
      }));

/** The table with one cell cleared: an outcome emptied, or a condition removed. */
export const tableWithoutCell = (table: EditableTable, cell: SentenceCellId): EditableTable =>
  mapRule(table, cell.rowId, (rule) =>
    isOutput(table, cell.columnId)
      ? { ...rule, outcomes: { ...rule.outcomes, [cell.columnId]: '' } }
      : {
          ...rule,
          conditions: rule.conditions.filter((condition) => condition.inputId !== cell.columnId),
        }
  );

/** The table with a new input column, and that column's id. */
export const tableWithNewInput = (table: EditableTable): [EditableTable, string] => {
  const id = `input-${table.nextId}`;
  return [
    {
      ...table,
      nextId: table.nextId + 1,
      inputs: [...table.inputs, { id, name: `Input ${table.inputs.length + 1}` }],
    },
    id,
  ];
};

/** The table with a new input of the given name. */
export const tableWithNamedInput = (
  table: EditableTable,
  name: string
): [EditableTable, string] => {
  const [next, id] = tableWithNewInput(table);
  return [
    { ...next, inputs: next.inputs.map((input) => (input.id === id ? { ...input, name } : input)) },
    id,
  ];
};

/** The table without an input or an output, and the conditions and outcomes that used it. */
export const tableWithoutColumn = (table: EditableTable, columnId: string): EditableTable => ({
  ...table,
  inputs: table.inputs.filter((input) => input.id !== columnId),
  outputs: table.outputs.filter((output) => output.id !== columnId),
  rules: table.rules.map((rule) => ({
    ...rule,
    outcomes: Object.fromEntries(
      Object.entries(rule.outcomes).filter(([outputId]) => outputId !== columnId)
    ),
    conditions: rule.conditions.filter((condition) => condition.inputId !== columnId),
  })),
});

const ruleIndexOf = (table: EditableTable, rowId: string): number =>
  table.rules.findIndex((rule) => rule.rowId === rowId);

const withRules = (
  table: EditableTable,
  index: number,
  remove: number,
  ...added: EditableRule[]
): EditableTable => {
  const rules = [...table.rules];
  rules.splice(index, remove, ...added);
  return { ...table, rules, nextId: table.nextId + added.length };
};

/** The table with an empty rule inserted at `index`, and that rule's id. */
export const tableWithRuleAt = (table: EditableTable, index: number): [EditableTable, string] => {
  const rowId = `rule-${table.nextId}`;
  return [withRules(table, index, 0, { rowId, outcomes: {}, conditions: [] }), rowId];
};

/** The table with a copy of a rule after it, and the copy's id. */
export const tableWithDuplicate = (
  table: EditableTable,
  rowId: string
): [EditableTable, string] => {
  const index = ruleIndexOf(table, rowId);
  const rule = table.rules[index];
  const copyId = `rule-${table.nextId}`;
  return rule
    ? [withRules(table, index + 1, 0, { ...rule, rowId: copyId }), copyId]
    : [table, rowId];
};

/** The table with a rule's outcomes and conditions emptied. */
export const tableWithClearedRule = (table: EditableTable, rowId: string): EditableTable =>
  mapRule(table, rowId, (rule) => ({ ...rule, outcomes: {}, conditions: [] }));

/** The table with a rule renamed; an empty name leaves it unnamed. */
export const tableWithRuleName = (
  table: EditableTable,
  rowId: string,
  name: string
): EditableTable => mapRule(table, rowId, (rule) => ({ ...rule, name: name || undefined }));

/** The table with the rule at `from` moved to `to`, kept inside the table. */
export const tableWithMovedRule = (
  table: EditableTable,
  from: number,
  to: number
): EditableTable => {
  const rule = table.rules[from];
  const at = Math.max(0, Math.min(table.rules.length - 1, to));
  if (!rule || at === from) return table;
  const rules = table.rules.filter((candidate) => candidate !== rule);
  rules.splice(at, 0, rule);
  return { ...table, rules };
};

/** The table without a rule. */
export const tableWithoutRule = (table: EditableTable, rowId: string): EditableTable => ({
  ...table,
  rules: table.rules.filter((rule) => rule.rowId !== rowId),
});

/** The grid story's table (age, income and channel to risk), as an editable model. */
export const EDITABLE_TABLE: EditableTable = {
  inputs: [
    { id: 'age', name: 'age' },
    { id: 'income', name: 'income', producedBy: 'net-income', outcomeOf: 'Net income' },
    { id: 'channel', name: 'channel', producedBy: 'sales-channel', outcomeOf: 'Sales channel' },
  ],
  outputs: [{ id: 'risk', name: 'risk' }],
  rules: [
    {
      rowId: 'r1',
      outcomes: { risk: '"high"' },
      conditions: [
        { inputId: 'age', operator: 'is less than', values: ['25'], joiner: ', ' },
        { inputId: 'income', operator: 'is at most', values: ['40000'], joiner: ', ' },
      ],
    },
    {
      rowId: 'r2',
      name: 'Standard risk',
      outcomes: { risk: '"standard"' },
      conditions: [
        { inputId: 'age', operator: 'is between', values: ['25', '60'], joiner: ' and ' },
        { inputId: 'income', operator: 'is greater than', values: ['40000'], joiner: ', ' },
        { inputId: 'channel', operator: 'is one of', values: ['"web"', '"app"'], joiner: ', ' },
      ],
    },
    {
      rowId: 'r3',
      outcomes: { risk: '"review"' },
      conditions: [{ inputId: 'age', operator: 'is greater than', values: ['60'], joiner: ', ' }],
    },
  ],
  nextId: 1,
};

/** The editable table with a yes or no `member` input, which rule r3 reads. */
export const DEFAULT_STORY_TABLE: EditableTable = {
  ...EDITABLE_TABLE,
  inputs: [...EDITABLE_TABLE.inputs, { id: 'member', name: 'member' }],
  rules: EDITABLE_TABLE.rules.map((rule) =>
    rule.rowId === 'r3'
      ? {
          ...rule,
          conditions: [
            ...rule.conditions,
            { inputId: 'member', operator: 'is', values: ['yes'], joiner: ', ' },
          ],
        }
      : rule
  ),
};

/** The table with no rules, as a host starts a new one. */
export const EMPTY_TABLE: EditableTable = { ...EDITABLE_TABLE, rules: [] };

/** A rule, a rule with no risk yet, and a last rule with no conditions. */
export const RULE_KINDS_TABLE: EditableTable = {
  ...EDITABLE_TABLE,
  rules: [
    {
      rowId: 'r1',
      outcomes: { risk: '"high"' },
      conditions: [
        { inputId: 'age', operator: 'is less than', values: ['25'], joiner: ', ' },
        { inputId: 'income', operator: 'is at most', values: ['40000'], joiner: ', ' },
      ],
    },
    {
      rowId: 'r2',
      outcomes: {},
      conditions: [{ inputId: 'age', operator: 'is greater than', values: ['60'], joiner: ', ' }],
    },
    { rowId: 'r3', outcomes: { risk: '"standard"' }, conditions: [] },
  ],
};

/** `count` rules cycling through the editable table's, each with its own id, after one rule whose channel lists `values` values and one with a condition on each of `inputs` more inputs. */
export const manyRulesTable = (count: number, values: number, inputs: number): EditableTable => {
  const extra = Array.from(
    { length: inputs },
    (_, index): EditableColumn => ({ id: `input-${index + 1}`, name: `Input ${index + 1}` })
  );
  return {
    ...EDITABLE_TABLE,
    inputs: [...EDITABLE_TABLE.inputs, ...extra],
    nextId: inputs + 1,
    rules: [
      {
        rowId: 'long-list',
        outcomes: { risk: '"review"' },
        conditions: [
          {
            inputId: 'channel',
            operator: 'is one of',
            values: Array.from({ length: values }, (_, index) => `"Channel ${index + 1}"`),
            joiner: ', ',
          },
        ],
      },
      {
        rowId: 'many-inputs',
        outcomes: { risk: '"review"' },
        conditions: extra.map((input, index) => ({
          inputId: input.id,
          operator: 'is',
          values: [`${index + 1}`],
          joiner: ', ',
        })),
      },
      ...Array.from({ length: count }, (_, index): EditableRule => {
        const source = EDITABLE_TABLE.rules[index % EDITABLE_TABLE.rules.length];
        return {
          rowId: `row-${index}`,
          outcomes: source?.outcomes ?? {},
          conditions: source?.conditions ?? [],
        };
      }),
    ],
  };
};
