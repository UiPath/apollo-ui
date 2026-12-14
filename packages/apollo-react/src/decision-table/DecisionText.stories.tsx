import type { Meta, StoryObj } from '@storybook/react';
import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { FixtureDiff } from './__fixtures__/diffSentences.fixtures';
import {
  DIFF_COLUMNS,
  DIFF_POLICY,
  DIFF_RULES,
  EVERY_STATE_DIFF,
  EVERYTHING_CHANGED_DIFF,
  HIT_POLICY_DIFF,
  largeDiffTable,
  REMOVED_COLUMN_DIFF,
} from './__fixtures__/diffSentences.fixtures';
import {
  DEFAULT_STORY_TABLE,
  EDITABLE_TABLE,
  type EditableTable,
  EMPTY_TABLE,
  manyRulesTable,
  tableWithNamedInput,
  tableWithNewInput,
  wordedRules,
} from './__fixtures__/editableSentences.fixtures';
import {
  COLUMN_TYPES,
  HIT_POLICIES,
  inlineSentenceRules,
  MULTI_SENTENCE_COLUMNS,
  MULTI_SENTENCE_POLICY,
} from './__fixtures__/sentences.fixtures';
import {
  changedRulesOf,
  type HostMode,
  NUMERIC_INPUTS,
  storySuggestedInputs,
  storyTableChanged,
  storyTableOf,
  storyTableProps,
} from './__fixtures__/storyTableHost';
import type { FixtureEdit, FixtureTextProps } from './__fixtures__/textMode';
import { useStoryHistory } from './__fixtures__/useStoryHistory';
import { DecisionText } from './DecisionText';
import type { Mark, RowMark, TableMarks } from './marks';
import { liveSelection, sameSelection } from './sentenceSelection';
import type {
  DecisionTextCitations,
  SentenceCellId,
  SentenceCitation,
  SentenceRule,
  SentenceRuleHint,
  SentenceSelection,
} from './sentenceTypes';
import type { ExpressionEditorProps } from './valueTypes';

const NO_MARKS: TableMarks = { rows: new Map(), columns: new Map() };

const selectionText = (selection: SentenceSelection | null) =>
  selection
    ? [selection.rowId, selection.kind === 'cell' ? selection.columnId : 'rule'].join(' / ')
    : 'none';

const cellText = (cell: SentenceCellId | null) =>
  cell ? `${cell.rowId} / ${cell.columnId}` : 'none';

interface StoryCaptionProps {
  children: React.ReactNode;
}

const StoryCaption = ({ children }: StoryCaptionProps) => (
  <p className="text-xs text-foreground-de-emp">{children}</p>
);

/** The host's validation, as the grid's host marks its cells: a number input holding text, and an empty outcome. */
const validationMarks = (table: EditableTable): TableMarks => {
  const rows = new Map<string, RowMark>();
  for (const rule of table.rules) {
    const cells: Record<string, Mark> = {};
    for (const condition of rule.conditions) {
      if (
        NUMERIC_INPUTS.has(condition.inputId) &&
        condition.operator !== 'matches' &&
        condition.values.some((value) => Number.isNaN(Number(value)))
      ) {
        cells[condition.inputId] = { tone: 'error', title: 'Not a number', glyph: true };
      }
    }
    for (const output of table.outputs) {
      if (!rule.outcomes[output.id]) {
        cells[output.id] = { tone: 'warning', title: `No ${output.name} set`, glyph: true };
      }
    }
    if (Object.keys(cells).length > 0) rows.set(rule.rowId, { cells });
  }
  return { rows, columns: new Map() };
};

interface TableHostProps {
  initialTable: EditableTable;
  caption: string;
  mode?: HostMode;
  validate?: boolean;
  marks?: TableMarks;
  headerMark?: FixtureTextProps['headerMark'];
  renderEditor?: FixtureEdit['renderEditor'];
  /** Whether the host offers Add input in a rule's add-condition menu. */
  addInput?: boolean;
  frameClassName?: string;
}

/** A host that owns the table and the selection, words the table back after every write, and refuses an empty condition. */
const TableHost = ({
  initialTable,
  caption,
  mode = 'edit',
  validate = false,
  marks: fixedMarks,
  headerMark,
  renderEditor,
  addInput = true,
  frameClassName = 'h-[600px]',
}: TableHostProps) => {
  const {
    state: host,
    set: setHost,
    onUndo,
    onRedo,
  } = useStoryHistory(() => storyTableOf(initialTable));
  const { table } = host;
  const [selected, setSelected] = useState<SentenceSelection | null>(null);
  const [hovered, setHovered] = useState<SentenceCellId | null>(null);
  const [openedDecision, setOpenedDecision] = useState<string | null>(null);
  const [moreProperties, setMoreProperties] = useState<string | null>(null);
  const rules = useMemo(() => wordedRules(table), [table]);
  const suggestions = useMemo(storySuggestedInputs, []);
  const marks = useMemo(
    () => fixedMarks ?? (validate ? validationMarks(table) : NO_MARKS),
    [fixedMarks, table, validate]
  );
  const [addedRowId, setAddedRowId] = useState<string | null>(null);
  const [addPending, setAddPending] = useState(false);
  const editedRowIds = useMemo(() => {
    const words = (rule: (typeof table.rules)[number]) =>
      JSON.stringify([rule.conditions, rule.outcomes]);
    const initial = new Map(initialTable.rules.map((rule) => [rule.rowId, words(rule)]));
    return new Set(
      table.rules
        .filter((rule) => {
          const before = initial.get(rule.rowId);
          return before !== undefined && before !== words(rule);
        })
        .map((rule) => rule.rowId)
    );
  }, [initialTable, table.rules]);
  const changedRowIds = useMemo(() => changedRulesOf(initialTable, table), [initialTable, table]);
  const knownRowIds = useRef<ReadonlySet<string>>(new Set(table.rules.map((rule) => rule.rowId)));
  useEffect(() => {
    const added = table.rules.find((rule) => !knownRowIds.current.has(rule.rowId));
    knownRowIds.current = new Set(table.rules.map((rule) => rule.rowId));
    if (addPending && added) {
      setAddedRowId(added.rowId);
      setAddPending(false);
    }
  }, [table.rules, addPending]);
  const ruleHints = useMemo(() => {
    const notes = new Map<string, SentenceRuleHint>();
    for (const rowId of editedRowIds) {
      notes.set(rowId, { kind: 'info', text: 'Citations removed because the rule changed' });
    }
    const added = table.rules.find((rule) => rule.rowId === addedRowId);
    if (added && added.conditions.length === 0 && selected?.rowId === added.rowId) {
      notes.set(added.rowId, { kind: 'hint', text: 'Add a condition with + Condition' });
    }
    return notes;
  }, [table.rules, addedRowId, editedRowIds, selected]);
  const writeTable = (next: typeof host) => setHost(() => next);

  useEffect(() => {
    setSelected((current) => {
      const live = liveSelection(rules, current);
      return sameSelection(live, current) ? current : live;
    });
  }, [rules]);

  const { columns, hitPolicy, edit, onPolicyChange, onAddRule } = storyTableProps({
    state: host,
    onChange: writeTable,
    onSelect: setSelected,
    onMoreProperties: setMoreProperties,
    renderEditor,
  });

  return (
    <div className={`flex flex-col gap-2 ${frameClassName}`}>
      <DecisionText
        name="Discount"
        table={{ rules, ...columns, hitPolicy }}
        hitPolicies={HIT_POLICIES}
        columnTypes={COLUMN_TYPES}
        ariaLabel="Rules"
        dataTestId="decision-text"
        numbered
        marks={marks}
        ruleHints={ruleHints}
        changedRules={changedRowIds}
        headerMark={headerMark}
        onCellHover={setHovered}
        mode={
          mode === 'read'
            ? { kind: 'read', selected: null }
            : mode === 'edit'
              ? {
                  kind: 'edit',
                  selected,
                  onSelect: setSelected,
                  edit: addInput ? edit : { ...edit, onAddInput: undefined },
                  onPolicyChange,
                  onAddRule: () => {
                    setAddPending(true);
                    onAddRule();
                  },
                  onAddColumn: (kind) =>
                    setHost((current) => ({
                      ...current,
                      table:
                        kind === 'input'
                          ? tableWithNewInput(current.table)[0]
                          : {
                              ...current.table,
                              nextId: current.table.nextId + 1,
                              outputs: [
                                ...current.table.outputs,
                                {
                                  id: `output-${current.table.nextId}`,
                                  name: `Output ${current.table.outputs.length + 1}`,
                                },
                              ],
                            },
                    })),
                  inputSuggestions: {
                    items: suggestions,
                    onPick: (item) =>
                      setHost((current) => {
                        const [next, columnId] = tableWithNamedInput(current.table, item.label);
                        return {
                          ...current,
                          table: next,
                          columnEdits: {
                            ...current.columnEdits,
                            [columnId]: { binding: item.value ?? item.label },
                          },
                        };
                      }),
                  },
                  onUndo,
                  onRedo,
                  onUndoChanges: storyTableChanged(storyTableOf(initialTable), host)
                    ? () => setHost(() => storyTableOf(initialTable))
                    : undefined,
                }
              : { kind: 'select', selected, onSelect: setSelected }
        }
        onOpenDecision={setOpenedDecision}
      />
      <StoryCaption>
        Selected: {selectionText(selected)} · Hovered: {cellText(hovered)} · Opened decision:{' '}
        {openedDecision ?? 'none'} · More properties: {moreProperties ?? 'none'}
      </StoryCaption>
      <StoryCaption>{caption}</StoryCaption>
    </div>
  );
};

const meta: Meta = {
  title: 'Text',
  parameters: { layout: 'padded' },
};
export default meta;

const ERRORS_TABLE: EditableTable = {
  ...EDITABLE_TABLE,
  rules: [
    {
      rowId: 'e1',
      outcomes: { risk: '"high"' },
      conditions: [
        { inputId: 'age', operator: 'is less than', values: ['"25"'], joiner: ', ' },
        { inputId: 'channel', operator: 'is', values: ['"kiosk"'], joiner: ', ' },
      ],
    },
    {
      rowId: 'e2',
      outcomes: { risk: '' },
      conditions: [
        { inputId: 'age', operator: 'is between', values: ['25', '60'], joiner: ' and ' },
      ],
    },
    {
      rowId: 'e3',
      outcomes: { risk: '"review"' },
      conditions: [{ inputId: 'age', operator: 'is at most', values: ['30'], joiner: ', ' }],
    },
    {
      rowId: 'e4',
      outcomes: { risk: '"standard"' },
      conditions: [
        { inputId: 'age', operator: 'is greater than', values: ['60'], joiner: ', ' },
        { inputId: 'income', operator: 'is greater than', values: ['40000'], joiner: ', ' },
      ],
    },
    {
      rowId: 'e5',
      outcomes: { risk: '"high"' },
      conditions: [
        { inputId: 'age', operator: 'is greater than', values: ['60'], joiner: ', ' },
        { inputId: 'income', operator: 'is at most', values: ['40000'], joiner: ', ' },
      ],
    },
    { rowId: 'e6', outcomes: { risk: '"review"' }, conditions: [] },
  ],
};

const ERRORS_MARKS: TableMarks = {
  rows: new Map<string, RowMark>([
    [
      'e1',
      {
        cells: {
          age: {
            tone: 'error',
            glyph: true,
            title: 'Type mismatch: age is a number, "25" is text',
          },
          channel: { tone: 'warning', glyph: true, title: '"kiosk" is not an allowed channel' },
        },
      },
    ],
    [
      'e2',
      {
        tone: 'error',
        glyph: true,
        title: 'Set a risk.',
        cells: { risk: { tone: 'error', glyph: true, title: 'Set a risk.' } },
      },
    ],
    ['e3', { tone: 'warning', glyph: true, title: 'Overlaps rule 2' }],
    [
      'e4',
      {
        tone: 'success',
        cells: {
          age: { matched: true, title: 'age: 67' },
          income: { matched: true, title: 'income: 52000' },
        },
      },
    ],
    [
      'e5',
      {
        cells: {
          age: { tone: 'success', matched: true, title: 'age: 67' },
          income: { tone: 'error', matched: false, title: 'income: 52000' },
        },
      },
    ],
    ['e6', { dim: true, title: 'Not evaluated' }],
  ]),
  columns: new Map([
    ['income', { tone: 'warning', glyph: true, title: 'income has no allowed values' }],
  ]),
};

/** The story's expression editor: a monospace input in its own shadow root, as a host's code editor would mount. */
const ShadowExpressionEditor = ({ value, ariaLabel, onChange, onReady }: ExpressionEditorProps) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const opened = useRef({ value, ariaLabel, onChange, onReady });
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const { value, ariaLabel, onChange, onReady } = opened.current;
    const input = document.createElement('input');
    input.value = value;
    input.setAttribute('aria-label', ariaLabel);
    input.setAttribute('data-testid', 'decision-text-host-editor');
    input.style.cssText = 'width: 100%; font-family: monospace; padding: 4px 8px';
    input.addEventListener('input', () => onChange(input.value));
    (host.shadowRoot ?? host.attachShadow({ mode: 'open' })).append(input);
    onReady({ focus: () => input.focus() });
    return () => {
      onReady(null);
      input.remove();
    };
  }, []);
  return <div ref={hostRef} className="overflow-hidden rounded-md border border-input" />;
};

const renderExpressionEditor = (props: ExpressionEditorProps) => (
  <ShadowExpressionEditor {...props} />
);

const TABLES = { rules: DEFAULT_STORY_TABLE, empty: EMPTY_TABLE } as const;

const MODE_CAPTIONS: Record<HostMode, string> = {
  read: 'Read: the rules only, nothing selects or edits.',
  select: 'Select: click a value or a rule to select it, arrows move, nothing edits.',
  edit: "Edit: click a value, a column or a rule's ⋯ to edit; Add rule adds an empty rule and selects it.",
};

interface RulesArgs {
  mode: HostMode;
  table: keyof typeof TABLES;
  validate: boolean;
  editor: 'popover' | 'host';
  addInput: boolean;
}

export const Default: StoryObj<RulesArgs> = {
  args: { mode: 'edit', table: 'rules', validate: false, editor: 'popover', addInput: true },
  argTypes: {
    mode: {
      control: 'inline-radio',
      options: ['read', 'select', 'edit'],
      description: 'What the host wires: rules only, then selection, then editing.',
    },
    table: { control: 'inline-radio', options: Object.keys(TABLES) },
    validate: { control: 'boolean', description: 'Mark invalid values after every write.' },
    editor: {
      control: 'inline-radio',
      options: ['popover', 'host'],
      description:
        "Under Edit expression: the popover's text field, or the host's editor in a shadow root.",
    },
    addInput: {
      control: 'boolean',
      description:
        "Offer Add input in a rule's + menu. Off, a rule that reads every input says so in the menu.",
    },
  },
  render: ({ mode, table, validate, editor, addInput }) => (
    <TableHost
      key={table}
      initialTable={TABLES[table]}
      mode={mode}
      validate={validate}
      renderEditor={editor === 'host' ? renderExpressionEditor : undefined}
      addInput={addInput}
      caption={MODE_CAPTIONS[mode]}
    />
  ),
};

export const Errors: StoryObj = {
  render: () => (
    <TableHost
      initialTable={ERRORS_TABLE}
      marks={ERRORS_MARKS}
      headerMark={{ tone: 'error', glyph: true, title: 'Unique: rules 2 and 3 overlap' }}
      caption="Validation and run marks on values, rules, a column and the header; hover a glyph for its message."
    />
  ),
};

const TWO_OUTPUTS_DISCOUNTS: Record<string, string> = { r1: '0', r2: '5', r3: '10' };

const TWO_OUTPUTS_TABLE: EditableTable = {
  ...EDITABLE_TABLE,
  outputs: [...EDITABLE_TABLE.outputs, { id: 'discount', name: 'discount' }],
  rules: EDITABLE_TABLE.rules.map((rule) => ({
    ...rule,
    outcomes: { ...rule.outcomes, discount: TWO_OUTPUTS_DISCOUNTS[rule.rowId] ?? '0' },
  })),
};

export const TwoOutputs: StoryObj = {
  render: () => (
    <TableHost
      initialTable={TWO_OUTPUTS_TABLE}
      mode="edit"
      caption="Two outputs: each outcome follows its output's name, so the sentence stays clear."
    />
  ),
};

const MANY_INPUTS_TABLE: EditableTable = {
  ...EDITABLE_TABLE,
  inputs: [
    ...EDITABLE_TABLE.inputs,
    { id: 'region', name: 'region' },
    { id: 'tenure', name: 'tenure' },
  ],
};

export const ManyInputs: StoryObj = {
  render: () => (
    <TableHost
      initialTable={MANY_INPUTS_TABLE}
      marks={{
        rows: new Map(),
        columns: new Map([['tenure', { tone: 'error', glyph: true, title: 'tenure has no type' }]]),
      }}
      caption="Five inputs: two fold into +2 more, whose red dot marks the hidden error; + adds an input or output."
    />
  ),
};

const UM_POLICY = { id: 'um-policy', name: 'UM policy' };

/** The four display cases: a quote with its source, a source, a quote, and a page alone. */
const CITED_RULE_CITATIONS: readonly SentenceCitation[] = [
  {
    kind: 'block',
    page: 6,
    blockId: 4,
    box: { x: 72, y: 96, width: 420, height: 32 },
    source: UM_POLICY,
    quote: 'Prior authorization applies to applicants under 25.',
  },
  { kind: 'box', page: 2, box: { x: 72, y: 136, width: 420, height: 32 }, source: UM_POLICY },
  { kind: 'page', page: 3, quote: 'Standard risk is the default band.' },
  { kind: 'page', page: 4 },
];

const CITED_TABLE: EditableTable = {
  ...EDITABLE_TABLE,
  rules: [
    ...EDITABLE_TABLE.rules,
    {
      rowId: 'r4',
      outcomes: { risk: '"low"' },
      conditions: [{ inputId: 'age', operator: 'is less than', values: ['18'], joiner: ', ' }],
    },
  ],
};

const CitedHost: React.FC = () => {
  const rules = useMemo(() => wordedRules(CITED_TABLE), []);
  const [selected, setSelected] = useState<SentenceSelection | null>(null);
  const [opened, setOpened] = useState<SentenceCitation | null>(null);
  const { columns, hitPolicy } = storyTableProps({
    state: storyTableOf(CITED_TABLE),
    onChange: () => {},
    onSelect: setSelected,
    onMoreProperties: () => {},
    renderEditor: undefined,
  });
  const citations = useMemo(
    (): DecisionTextCitations => ({
      kind: 'cited',
      decision: [
        {
          kind: 'page',
          page: 1,
          source: UM_POLICY,
          quote: 'Risk bands follow the underwriting guide.',
        },
      ],
      rules: new Map(
        rules.flatMap((rule, index): [string, readonly SentenceCitation[]][] => {
          const own = CITED_RULE_CITATIONS[index];
          return own ? [[rule.rowId, [own]]] : [];
        })
      ),
      onOpenCitation: setOpened,
    }),
    [rules]
  );
  return (
    <div className="flex h-[600px] flex-col gap-2">
      <DecisionText
        name="Discount"
        citations={citations}
        table={{ rules, ...columns, hitPolicy }}
        hitPolicies={HIT_POLICIES}
        columnTypes={COLUMN_TYPES}
        ariaLabel="Rules"
        dataTestId="decision-text"
        numbered
        mode={{ kind: 'select', selected, onSelect: setSelected }}
      />
      <StoryCaption>
        Opened citation:{' '}
        {opened
          ? `page ${opened.page}${opened.source ? `, ${opened.source.name}` : ''}${opened.kind === 'block' ? `, block ${opened.blockId}` : ''}`
          : 'none'}
      </StoryCaption>
      <StoryCaption>
        Select a rule to show its citation as a line under its sentence. The four rules show the
        four cases: quote and source, source, quote, and page alone. In read mode every rule shows
        its citations.
      </StoryCaption>
    </div>
  );
};

export const Citations: StoryObj = {
  render: () => <CitedHost />,
};

const LARGE_TABLE = manyRulesTable(50_000, 10_000, 50);

export const LargeTable: StoryObj = {
  render: () => (
    <TableHost
      initialTable={LARGE_TABLE}
      validate
      caption={`${LARGE_TABLE.rules.length.toLocaleString('en-US')} rules over ${LARGE_TABLE.inputs.length} inputs, windowed, on the same editing stack.`}
    />
  ),
};

/** A validation warning on a changed value, so both marks show. */
const DIFF_MARKS: TableMarks = {
  rows: new Map([
    ['r5', { cells: { age: { tone: 'warning', glyph: true, title: 'Overlaps rule 4' } } }],
  ]),
  columns: new Map(),
};

const LARGE_DIFF = largeDiffTable(300);

interface DiffScenario {
  rules?: readonly SentenceRule[];
  changes: Omit<FixtureDiff, 'mode'>;
  marks?: TableMarks;
  caption: string;
}

const DIFF_SCENARIOS = {
  'every state': {
    changes: EVERY_STATE_DIFF,
    marks: DIFF_MARKS,
    caption:
      'Every change at once: rules added, changed, removed and moved; values added, changed and removed; columns added, changed and removed; the hit policy.',
  },
  'no changes': {
    changes: {},
    caption: 'Nothing changed: compact folds the whole table, full shows it unpainted.',
  },
  'everything changed': {
    changes: EVERYTHING_CHANGED_DIFF,
    caption: 'Every rule added or changed, and the old first rule removed: compact folds nothing.',
  },
  'removed column': {
    changes: REMOVED_COLUMN_DIFF,
    caption:
      "An input removed: its pill stays struck where it stood, and rule 4's condition on it is struck in its card.",
  },
  'hit policy': {
    changes: HIT_POLICY_DIFF,
    caption: 'Only the hit policy changed: the header shows it before and after.',
  },
  'large table': {
    rules: LARGE_DIFF.rules,
    changes: LARGE_DIFF.diff,
    caption:
      '300 rules, 5 changed: in compact, each shown rule keeps its number in the whole table.',
  },
} satisfies Record<string, DiffScenario>;

const DIFF_MODE_CAPTIONS: Record<FixtureDiff['mode'], string> = {
  compact:
    'Compact: two unchanged rules kept each side of a change, longer runs folded; open a fold to show its rules.',
  full: 'Full: every rule, the changed ones painted.',
};

interface DiffArgs {
  mode: FixtureDiff['mode'];
  scenario: keyof typeof DIFF_SCENARIOS;
}

const DiffHost = ({ mode, scenario }: DiffArgs) => {
  const { rules = DIFF_RULES, changes, marks, caption }: DiffScenario = DIFF_SCENARIOS[scenario];
  const diff = useMemo(() => ({ mode, ...changes }), [mode, changes]);
  return (
    <div className="flex h-[640px] flex-col gap-2">
      <DecisionText
        name="Discount"
        key={scenario}
        table={{ rules, ...DIFF_COLUMNS, hitPolicy: DIFF_POLICY }}
        hitPolicies={HIT_POLICIES}
        columnTypes={COLUMN_TYPES}
        numbered
        marks={marks}
        ariaLabel="Rules"
        dataTestId="diff"
        mode={{ kind: 'diff', diff }}
      />
      <StoryCaption>{DIFF_MODE_CAPTIONS[mode]}</StoryCaption>
      <StoryCaption>{caption}</StoryCaption>
    </div>
  );
};

export const Diff: StoryObj<DiffArgs> = {
  args: { mode: 'full', scenario: 'every state' },
  argTypes: {
    mode: { control: 'inline-radio', options: ['compact', 'full'] },
    scenario: { control: 'select', options: Object.keys(DIFF_SCENARIOS) },
  },
  render: (args) => <DiffHost {...args} />,
};

const STACKED_RULES = inlineSentenceRules(300);
const STACKED_IDS = ['first', 'second', 'third'] as const;

interface ScrollingArgs {
  scroll: 'self' | 'container';
}

const StackedHost = ({ scroll }: ScrollingArgs) => {
  const [selected, setSelected] = useState<Record<string, SentenceSelection | null>>({});
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  return (
    <div
      ref={setContainer}
      className="h-[600px] scroll-pt-4 overflow-auto border border-border-de-emp"
      data-testid="stacked-scroller"
    >
      {STACKED_IDS.map((id) => (
        <div
          key={id}
          className={scroll === 'self' ? 'flex h-[360px] flex-col' : 'flex flex-col'}
          data-testid={`stacked-${id}`}
        >
          <DecisionText
            name="Discount"
            table={{
              rules: STACKED_RULES,
              ...MULTI_SENTENCE_COLUMNS,
              hitPolicy: MULTI_SENTENCE_POLICY,
            }}
            hitPolicies={HIT_POLICIES}
            columnTypes={COLUMN_TYPES}
            ariaLabel={`Rules of ${id}`}
            dataTestId={`text-${id}`}
            numbered
            scroll={scroll === 'container' ? { container } : 'self'}
            mode={{
              kind: 'select',
              selected: selected[id] ?? null,
              onSelect: (next) => setSelected((current) => ({ ...current, [id]: next })),
            }}
          />
        </div>
      ))}
    </div>
  );
};

export const Scrolling: StoryObj<ScrollingArgs> = {
  args: { scroll: 'container' },
  argTypes: {
    scroll: {
      control: 'inline-radio',
      options: ['self', 'container'],
      description: 'Each view in its own frame, or all three in the one container.',
    },
  },
  render: ({ scroll }) => <StackedHost key={scroll} scroll={scroll} />,
};
