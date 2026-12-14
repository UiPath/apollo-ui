import { setupI18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import {
  act,
  cleanup,
  fireEvent,
  type RenderResult,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import type React from 'react';
import { useCallback, useLayoutEffect, useState } from 'react';
import { type Mock, onTestFinished, vi } from 'vitest';
import {
  EDITABLE_TABLE,
  type EditableTable,
  tableColumns,
  tableWithNewInput,
  tableWithoutCell,
  tableWithoutRule,
  tableWithValue,
  wordedRules,
} from './__fixtures__/editableSentences.fixtures';
import {
  installEscapeCloseRequest,
  installModalInertness,
  pressOutside,
} from './__fixtures__/modalDialog';
import {
  CHANNEL,
  COLUMN_TYPES,
  COUNTRY,
  channel,
  country,
  type FixtureOffer,
  type FixtureOperator,
  type FixturePick,
  type FixtureRefusal,
  type FixtureType,
  GRID_SENTENCE_COLUMNS,
  GRID_SENTENCE_POLICY,
  GRID_SENTENCE_RULES,
  HIT_POLICIES,
  inlineRule,
  longValueListRule,
  MULTI_SENTENCE_COLUMNS,
  MULTI_SENTENCE_POLICY,
  MULTI_SENTENCE_RULES,
  manyColumns,
  manyLinesRule,
  manySentenceRules,
  NO_COLUMNS,
  OPERATOR_WORDS,
  offerOf,
  valueList,
  wordRefusal,
} from './__fixtures__/sentences.fixtures';
import {
  type FixtureEdit,
  type FlatTextProps,
  outcomeField,
  textPropsOf,
} from './__fixtures__/textMode';
import type { ColumnEdit, ColumnFieldData } from './ColumnPopover';
import type { ColumnTypeOption } from './columnTypes';
import { FALLBACK_ROW_VIEWPORT_PX } from './constants';
import { DecisionText } from './DecisionText';
import type { CellCommitMove } from './gridTypes';
import type { RowMark, TableMarks } from './marks';
import { valueTokenOf } from './sentenceParts';
import { READ_RULE_ROWS, sentenceRuleOffsets } from './sentenceRuleHeights';
import type {
  SentenceCellId,
  SentencePart,
  SentenceRule,
  SentenceSelection,
  SentenceValueId,
  SentenceValueToken,
} from './sentenceTypes';
import { SENTENCE_RULE_OVERSCAN } from './useRuleWindow';
import type { ExpressionEditorProps, HeldValues, ValueCommit, ValueFieldData } from './valueTypes';

vi.unmock('@uipath/apollo-wind/components/ui/tooltip');

/** A host's expression editor on the contract: an input that reports its text and hands over its focus. */
const HostInput = ({ value, ariaLabel, onChange, onReady }: ExpressionEditorProps) => {
  const attach = useCallback(
    (input: HTMLInputElement | null) => onReady(input && { focus: () => input.focus() }),
    [onReady]
  );
  return (
    <input
      ref={attach}
      aria-label={ariaLabel}
      data-testid="host-editor"
      value={value}
      onChange={(event) => onChange(event.currentTarget.value)}
    />
  );
};
const hostInput = (props: ExpressionEditorProps) => <HostInput {...props} />;

let uninstallEscape: () => void = () => {};
beforeAll(() => {
  uninstallEscape = installEscapeCloseRequest();
});
afterAll(() => uninstallEscape());

type ViewProps = Partial<FlatTextProps>;

const view = (props: ViewProps = {}) => (
  <DecisionText
    name="Discount"
    {...textPropsOf({
      rules: MULTI_SENTENCE_RULES,
      ...MULTI_SENTENCE_COLUMNS,
      hitPolicy: MULTI_SENTENCE_POLICY,
      ariaLabel: 'Rules',
      dataTestId: 'nl',
      ...props,
    })}
  />
);
const renderView = (props: ViewProps = {}) => render(view(props));

const card = (rowId: string) => screen.getByTestId(`nl-row-${rowId}`);

/** The Tab stops inside a rule card, the card itself left out. */
const innerTabStops = (rowId: string) => [...card(rowId).querySelectorAll('[tabindex="0"]')];

/** The rule cards that are Tab stops. */
const tabbableCards = () => [...document.querySelectorAll('li[data-row-id][tabindex="0"]')];
const ruleLine = (rowId: string, index: 0 | 1) =>
  card(rowId).querySelector('[data-sentence]')?.firstElementChild?.firstElementChild?.children[
    index
  ];
const mountedRows = () => [...document.querySelectorAll<HTMLElement>('li[data-row-id]')];
const rowMarks = (rows: Record<string, RowMark>): TableMarks => ({
  rows: new Map(Object.entries(rows)),
  columns: new Map(),
});
const isHiddenFromReaders = (element: Element) =>
  element.closest('[aria-hidden="true"], [hidden]') !== null;
const valueChip = (rowId: string, columnId: string) => {
  const chip = card(rowId).querySelector<HTMLElement>(
    `[data-kind="value"][data-column-id="${columnId}"]`
  );
  if (!chip) throw new Error(`no ${columnId} value in ${rowId}`);
  return chip;
};
const scrollTo = (px: number) => {
  const frame = screen.getByTestId('nl');
  frame.scrollTop = px;
  fireEvent.scroll(frame);
};

type SelectableProps = Omit<ViewProps, 'selected' | 'diff'> & {
  initial?: SentenceSelection | null;
};

const Selectable = ({ initial = null, onSelect, ...props }: SelectableProps) => {
  const [selected, setSelected] = useState(initial);
  return view({
    rules: GRID_SENTENCE_RULES,
    ...GRID_SENTENCE_COLUMNS,
    hitPolicy: GRID_SENTENCE_POLICY,
    ...props,
    selected,
    onSelect: (next) => {
      onSelect?.(next);
      setSelected(next);
    },
  });
};
const renderSelectable = (props: SelectableProps = {}) => {
  const onSelect = vi.fn();
  const rendered = render(<Selectable onSelect={onSelect} {...props} />);
  return { onSelect, ...rendered };
};
/** Presses a key where focus is, returning whether the view left it unclaimed. */
const press = (key: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key, ...init });
/** The focused stop as `row` (a rule) or `row:column` (a cell), else the focused element's testid. */
const focusedStop = () => {
  const element = document.activeElement;
  if (!(element instanceof HTMLElement)) return null;
  const rowId = element.closest<HTMLElement>('li[data-row-id]')?.dataset.rowId;
  if (rowId && element.dataset.columnId) return `${rowId}:${element.dataset.columnId}`;
  return element.dataset.rowId ?? element.dataset.testid ?? element.tagName;
};
const deleteFromMenu = (rule: HTMLElement, position: number) => {
  fireEvent.click(within(rule).getByRole('button', { name: `Rule ${position} actions` }));
  fireEvent.click(
    within(screen.getByRole('menu')).getByRole('menuitem', { name: `Delete rule ${position}` })
  );
};
const walk = (...keys: string[]) =>
  keys.map((key) => {
    press(key);
    return focusedStop();
  });
/** Runs a host's answer a moment after the call that asked for it, as a host that saves first does. */
const later = (answer: () => void) => {
  void Promise.resolve().then(answer);
};
const settleLater = () => act(async () => {});
/** A press as Safari on macOS makes one: the pressed control takes no focus, and unless mousedown is prevented the focused element blurs to the body before the click. */
const safariPress = (target: HTMLElement) => {
  const focused = document.activeElement;
  fireEvent.pointerDown(target);
  if (fireEvent.mouseDown(target) && focused instanceof HTMLElement) act(() => focused.blur());
  fireEvent.pointerUp(target);
  fireEvent.mouseUp(target);
  fireEvent.click(target);
};
const rect = (left: number, right: number): DOMRect => ({
  left,
  right,
  x: left,
  width: right - left,
  top: 0,
  bottom: 24,
  y: 0,
  height: 24,
  toJSON: () => ({}),
});

interface EditSpies {
  onSelect: Mock<NonNullable<ViewProps['onSelect']>>;
  onStartEdit: Mock<NonNullable<FixtureEdit['onStartEdit']>>;
  onCommit: Mock<
    (value: SentenceValueId, text: string, move: CellCommitMove, operator?: FixtureOperator) => void
  >;
  onCommitValues: Mock<FixtureEdit['onCommit']>;
  onCancel: Mock<NonNullable<FixtureEdit['onCancel']>>;
  onClearCell: Mock<FixtureEdit['onClearCell']>;
}

interface EditingHostProps extends Omit<SelectableProps, 'initial' | 'onSelect' | 'edit'> {
  spies: EditSpies;
  initial?: SentenceSelection | null;
  initialEditing?: SentenceValueId | null;
  refuse?: boolean;
  renderEditor?: FixtureEdit['renderEditor'];
  valueField?: FixtureEdit['valueField'];
  column?: FixtureEdit['column'];
  inputIds?: FixtureEdit['inputIds'];
}

const EditingHost = ({
  spies,
  initialEditing = null,
  refuse = false,
  renderEditor,
  valueField = outcomeField,
  column,
  inputIds,
  ...props
}: EditingHostProps) => {
  const [editing, setEditing] = useState(initialEditing);
  const [refusals, setRefusals] = useState(0);
  return (
    <Selectable
      {...props}
      onSelect={spies.onSelect}
      edit={{
        ...editWith({ onClearCell: spies.onClearCell }),
        editing,
        renderEditor,
        valueField,
        column,
        inputIds,
        onStartEdit: (value) => {
          spies.onStartEdit(value);
          setEditing(value);
        },
        onCommit: (value, commit, move) => {
          spies.onCommitValues(value, commit, move);
          const text = commit.kind === 'expression' ? commit.text : (valuesOf(commit)[0] ?? '');
          const operator = 'operator' in commit ? commit.operator : undefined;
          if (operator === undefined) spies.onCommit(value, text, move);
          else spies.onCommit(value, text, move, operator);
          if (refuse) setRefusals(refusals + 1);
          else setEditing(null);
        },
        onCancel: () => {
          spies.onCancel();
          setEditing(null);
        },
      }}
    />
  );
};

const renderEditing = (props: Omit<EditingHostProps, 'spies'> = {}, container?: HTMLElement) => {
  const spies: EditSpies = {
    onSelect: vi.fn(),
    onStartEdit: vi.fn(),
    onCommit: vi.fn(),
    onCommitValues: vi.fn(),
    onCancel: vi.fn(),
    onClearCell: vi.fn(),
  };
  const rendered = render(<EditingHost spies={spies} {...props} />, { container });
  return { ...spies, ...rendered };
};

const valueChips = (rowId: string, columnId: string) => [
  ...card(rowId).querySelectorAll<HTMLElement>(`[data-kind="value"][data-column-id="${columnId}"]`),
];
const valueChipAt = (rowId: string, columnId: string, index: number) => {
  const chip = valueChips(rowId, columnId)[index];
  if (!chip) throw new Error(`no ${columnId} value ${index} in ${rowId}`);
  return chip;
};
const secondAge = () => valueChipAt('r2', 'age', 1);
const editor = () => screen.getByTestId('nl-editor') as HTMLInputElement;
const r2Age = (index: number): SentenceValueId => ({ rowId: 'r2', columnId: 'age', index });
const valuesOf = (commit: ValueCommit<FixtureOperator>): readonly string[] => {
  switch (commit.kind) {
    case 'outcome':
    case 'single':
      return [commit.value];
    case 'range':
      return [commit.low, commit.high];
    case 'list':
      return commit.values;
    case 'valueless':
      return [];
    case 'expression':
      throw new Error(`an expression commit, ${commit.text}`);
  }
};
type ConditionField = Extract<ValueFieldData<FixtureOperator>, { kind: 'condition' }>;
const conditionField = (
  operators: readonly FixtureOffer[],
  held: HeldValues<FixtureOperator>,
  more: Partial<Pick<ConditionField, 'expression' | 'allowedValues'>> = {}
): ConditionField => ({
  kind: 'condition',
  allowedValues: [],
  expression: '',
  operators,
  held,
  ...more,
});
const single = (operator: FixtureOperator, value = ''): HeldValues<FixtureOperator> => ({
  shape: 'single',
  operator,
  value,
});
const editWith = (overrides: Partial<FixtureEdit> = {}): FixtureEdit => ({
  editing: null,
  onStartEdit: vi.fn(),
  onCommit: vi.fn(),
  onCancel: vi.fn(),
  onClearCell: vi.fn(),
  onDeleteRule: vi.fn(),
  valueField: outcomeField,
  wordRefusal,
  ...overrides,
});

describe('DecisionText', () => {
  describe('layout', () => {
    describe('line ends', () => {
      const editable = (selected: SentenceSelection | null = null, rules = GRID_SENTENCE_RULES) =>
        render(
          view({
            rules,
            ...GRID_SENTENCE_COLUMNS,
            selected,
            onSelect: vi.fn(),
            edit: editWith({ onRenameRule: vi.fn() }),
            marks: rowMarks({
              r2: { cells: { risk: { tone: 'warning', title: 'Overlaps', glyph: true } } },
            }),
          })
        );
      const endOf = (line: Element) => line.querySelector(':scope > [data-line-end]');

      it('ends a marked line in one slot holding its glyph, and no line with a remove action', () => {
        render(
          view({
            selected: null,
            onSelect: vi.fn(),
            edit: editWith(),
            marks: rowMarks({
              m1: { cells: { debt: { tone: 'error', title: 'Never', glyph: true } } },
            }),
          })
        );
        const lines = [...document.querySelectorAll('li[data-row-id] li[data-column-id]')];
        expect(lines.length).toBeGreaterThan(0);
        for (const line of lines) {
          const end = endOf(line);
          expect(end === null || end === line.lastElementChild).toBe(true);
          expect(end?.querySelector('[data-rule-action="clear"]') ?? null).toBeNull();
        }
        expect(
          endOf(card('m1').querySelector('li[data-column-id="debt"]') as Element)
        ).not.toBeNull();
        expect(document.querySelector('li[data-row-id] [style*="padding-inline-end"]')).toBeNull();
      });

      it('puts a line condition remove action right after that condition, not in the line end', () => {
        render(
          view({
            selected: { kind: 'cell', rowId: 'm1', columnId: 'debt' },
            onSelect: vi.fn(),
            edit: editWith(),
          })
        );
        const remove = card('m1')
          .querySelector('[data-condition="debt"]')
          ?.querySelector(':scope > [data-rule-action="clear"]');
        expect(remove).not.toBeNull();
        expect(remove?.closest('[data-line-end]')).toBeNull();
        expect(remove?.nextElementSibling).toBeNull();
      });

      it('rings the selected condition whole, not its values', () => {
        render(
          view({
            selected: { kind: 'cell', rowId: 'm1', columnId: 'debt' },
            onSelect: vi.fn(),
            edit: editWith(),
          })
        );
        const condition = card('m1').querySelector('[data-condition="debt"]');
        expect(condition?.querySelector('[data-selected="true"]')).not.toBeNull();
        expect(condition).toHaveClass(
          'has-[[data-stop]:focus-visible]:ring-2',
          '[&_[data-stop]]:outline-none!'
        );
      });

      it('ends the first line with its glyph at the edge, leaving no room for card actions', () => {
        render(
          view({
            selected: { kind: 'rule', rowId: 'm3' },
            onSelect: vi.fn(),
            edit: editWith(),
            marks: rowMarks({
              m3: { cells: { score: { tone: 'warning', title: 'Overlaps', glyph: true } } },
            }),
          })
        );
        const end = card('m3').querySelector('[data-sentence] [data-line-end]');
        expect(end?.lastElementChild?.querySelector('[data-glyph]')).not.toBeNull();
        expect(card('m3').querySelector('[data-actions-reserve]')).toBeNull();
      });

      it("shares one slot size between a condition's remove action, a glyph and the menu button", () => {
        editable({ kind: 'cell', rowId: 'r2', columnId: 'age' });
        const slot = (element: Element | null | undefined) =>
          element?.className.split(' ').includes('size-[var(--sentence-line)]');
        expect(slot(card('r2').querySelector('[data-rule-action="clear"]'))).toBe(true);
        expect(slot(card('r2').querySelector('[data-glyph]')?.parentElement)).toBe(true);
        expect(slot(card('r2').querySelector('[data-rule-action="rule"]'))).toBe(true);
      });

      it('shows the actions row only on the selected rule in edit mode', () => {
        editable({ kind: 'rule', rowId: 'r2' });
        expect(card('r1').querySelector('[data-rule-actions]')).toBeNull();
        expect(card('r3').querySelector('[data-rule-actions]')).toBeNull();
        const row = card('r2').querySelector('[data-rule-actions]');
        expect(row).not.toBeNull();
        expect(
          within(card('r2')).getByRole('button', { name: 'Add condition to rule 2' })
        ).toHaveTextContent('Condition');
        cleanup();
        render(view({ selected: { kind: 'rule', rowId: 'm2' }, onSelect: vi.fn() }));
        expect(document.querySelector('[data-rule-actions]')).toBeNull();
      });

      it('puts the actions row last in the rule, after its title, sentence, lines and notes', () => {
        render(
          view({
            rules: MULTI_SENTENCE_RULES.map((rule, index) =>
              index === 0 ? { ...rule, name: 'Prime' } : rule
            ),
            selected: { kind: 'rule', rowId: 'm1' },
            onSelect: vi.fn(),
            edit: editWith(),
            ruleHints: new Map([['m1', { kind: 'info', text: 'Changed' }]]),
          })
        );
        const body = card('m1').firstElementChild?.lastElementChild;
        expect(body?.lastElementChild).toHaveAttribute('data-rule-actions');
        expect(body?.firstElementChild).toHaveAttribute('data-rule-title');
        expect(body?.querySelector('[data-rule-title] [data-rule-actions]')).toBeNull();
      });
    });

    it('shows the decision name before the hit policy on the header line', () => {
      renderView();
      expect(screen.getByTestId('nl-name')).toHaveTextContent('Discount');
      expect(screen.getByTestId('nl-header').firstElementChild).toBe(screen.getByTestId('nl-name'));
    });

    it('reads the header count, then the policy and its hint, then each band caption followed by its column names', () => {
      renderView();
      expect(screen.getByTestId('nl-header')).toHaveTextContent(
        'Discount5 rules·CollectReturns the matches as a list.'
      );
      const bands = screen.getByTestId('nl-bands');
      expect([...bands.querySelectorAll('[data-band-id]')].map((band) => band.textContent)).toEqual(
        ['InputsCredit ScoreDebt RatioCountry+2 more', 'OutputsDecisionCredit LimitReason']
      );
    });

    it("draws a band column's type glyph before its name, hidden from its accessible name", () => {
      renderView({
        inputs: [{ id: 'score', name: 'Credit Score', type: 'number' }],
        outputs: [],
        columnTypes: [
          { type: 'number', label: 'Number', icon: <svg data-testid="type-icon" />, example: '1' },
        ],
      });
      const column = within(screen.getByTestId('nl-bands')).getByRole('listitem');
      expect(column.firstElementChild).toHaveAttribute('aria-hidden', 'true');
      expect(column.firstElementChild).toContainElement(screen.getByTestId('type-icon'));
      expect(column).toHaveTextContent(/^Credit Score$/);
    });

    it("draws a column's glyph from the host's types, and any value's for a type they lack", () => {
      renderView({
        inputs: [
          { id: 'score', name: 'Credit Score', type: 'number' },
          { id: 'note', name: 'Note', type: 'text' },
          { id: 'start', name: 'Start', type: 'date' },
        ],
      });
      const glyphOf = (columnId: string) =>
        screen
          .getByTestId('nl-bands')
          .querySelector(`[data-column-id="${columnId}"]`)
          ?.querySelector('svg')
          ?.getAttribute('class');
      expect(['score', 'note', 'start'].map(glyphOf)).toEqual([
        'lucide lucide-hash',
        'lucide lucide-type',
        'lucide lucide-braces',
      ]);
    });

    it.each([
      ['no outputs', { outputs: [] }, ['Inputs']],
      ['no inputs', { inputs: [] }, ['Outputs']],
    ])('leaves out the band of a side with %s', (_, columns, captions) => {
      renderView(columns);
      expect(
        [...screen.getByTestId('nl-bands').querySelectorAll('[data-band-id]')].map(
          (band) => band.firstElementChild?.textContent
        )
      ).toEqual(captions);
    });

    it('shows no bands without inputs or outputs', () => {
      renderView(NO_COLUMNS);
      expect(screen.queryByTestId('nl-bands')).toBeNull();
    });

    it('puts a row heading first, then its lead, then one line per condition', () => {
      renderView();
      const row = card('m1');
      expect(
        [...row.querySelectorAll('li')].map((line) => [line.dataset.columnId, line.textContent])
      ).toEqual([
        ['score', 'Credit Score is between 700 and 850'],
        ['debt', 'Debt Ratio is greater than 0 and less than 0.4'],
        ['country', 'Country is one of "US", "CA", "MX", "GB", "DE"'],
        ['start', 'Start Date is 2026-01-01'],
        ['channel', 'Channel is "web"'],
      ]);
      expect(ruleLine('m1', 0)?.textContent).toBe(
        'Decision is "approve" · Credit Limit is 25000 · Reason is "prime"'
      );
      expect(ruleLine('m1', 1)?.textContent).toBe('when all of these are true:');
    });

    it('words a row without lines on one line, its result then its lead', () => {
      renderView();
      const row = card('m3');
      expect(ruleLine('m3', 0)?.parentElement).toBe(ruleLine('m3', 1)?.parentElement);
      expect(ruleLine('m3', 1)).toHaveClass('inline');
      expect(row.querySelector('ul')).toBeNull();
      expect(row.textContent).toBe(
        'Decision is "decline" · Credit Limit is 0 · Reason is "low score" ' +
          'when Credit Score is less than 600 and Channel is not "branch"'
      );
    });

    it("opens a named rule's card with its name as a bold title, and a blank name with none", () => {
      const names = ['Terminal: confirmed sanctions match', '  ', ''];
      renderView({
        rules: MULTI_SENTENCE_RULES.map((rule, index) => ({ ...rule, name: names[index] })),
      });
      const title = card('m1').querySelector('[data-rule-title]');
      expect(title).toHaveTextContent('Terminal: confirmed sanctions match');
      expect(title).toHaveClass('font-semibold');
      const body = card('m1').firstElementChild?.lastElementChild;
      expect(body?.firstElementChild).toBe(title);
      expect(card('m1')).toHaveAccessibleName(
        expect.stringMatching(/^Terminal: confirmed sanctions match Decision is "approve"/)
      );
      expect(card('m2')).toHaveAccessibleName(expect.stringMatching(/^Decision is /));
      expect(card('m2').querySelector('[data-rule-title]')).toBeNull();
      expect(card('m3').querySelector('[data-rule-title]')).toBeNull();
      expect(card('m4').querySelector('[data-rule-title]')).toBeNull();
    });

    it('shows an empty output as a value to set', () => {
      renderView();
      expect(valueChip('m2', 'reason')).toHaveTextContent('Set a value');
      expect(valueChip('m2', 'reason')).toHaveClass('border-dashed');
    });

    it('reads a catch-all with the lead the host sends', () => {
      renderView({ hitPolicy: { kind: 'policy', policy: 'first' } });
      expect(card('m5')).toHaveTextContent('in every case');
      expect(card('m5')).not.toHaveTextContent('Otherwise');
    });

    it('quiets the policy trigger at rest, and outlines a selected rule at rest with no ring', () => {
      renderView({ onSelect: vi.fn(), edit: editWith(), selected: { kind: 'rule', rowId: 'm2' } });
      expect(screen.getByTestId('nl-policy')).toHaveClass('text-foreground-de-emp');
      const surface = card('m2').querySelector('[data-row-selected="true"]') ?? card('m2');
      expect(surface.className).not.toContain('data-[selected=true]:outline-2');
      expect(surface).toHaveClass('data-[row-selected=true]:outline-2');
      expect(surface.className).not.toContain('ring-2');
    });

    const wordNote = (refusal: FixtureRefusal) =>
      refusal.reason === 'note' ? refusal.text : 'Not a value';

    const renderNamed = (onRenameDecision = vi.fn(), onDeleteDecision = vi.fn()) => {
      const props = textPropsOf({
        rules: MULTI_SENTENCE_RULES,
        ...MULTI_SENTENCE_COLUMNS,
        hitPolicy: MULTI_SENTENCE_POLICY,
        ariaLabel: 'Rules',
        dataTestId: 'nl',
        edit: editWith(),
      });
      if (props.mode.kind !== 'edit') throw new Error('expected edit mode');
      render(
        <DecisionText
          name="Discount"
          {...props}
          mode={{
            ...props.mode,
            decisionActions: { onRenameDecision, onDeleteDecision, wordRefusal: wordNote },
          }}
        />
      );
      return { onRenameDecision, onDeleteDecision };
    };

    it('lands Tab into a selected, editable view on the hit policy picker, the first header control', async () => {
      const [first] = MULTI_SENTENCE_RULES;
      if (!first) throw new Error('no rules');
      const props = textPropsOf({
        rules: MULTI_SENTENCE_RULES,
        ...MULTI_SENTENCE_COLUMNS,
        hitPolicy: MULTI_SENTENCE_POLICY,
        ariaLabel: 'Rules',
        dataTestId: 'nl',
        selected: { kind: 'rule', rowId: first.rowId },
        onSelect: vi.fn(),
        edit: editWith(),
      });
      if (props.mode.kind !== 'edit') throw new Error('expected edit mode');
      render(
        <DecisionText
          name="Discount"
          {...props}
          mode={{
            ...props.mode,
            decisionActions: {
              onRenameDecision: vi.fn(),
              onDeleteDecision: vi.fn(),
              wordRefusal: wordNote,
            },
          }}
        />
      );
      const picker = within(screen.getByTestId('nl-header')).getByRole('button', {
        name: /Hit policy/,
      });
      expect(picker).toBeEnabled();
      await userEvent.setup().tab();
      expect(document.activeElement).toBe(picker);
    });

    it('shows the decision name as text while editing, with Tab reaching its actions', async () => {
      renderNamed();
      const header = screen.getByTestId('nl-header');
      expect(screen.getByTestId('nl-name').closest('button')).toBeNull();
      const buttons = within(header).getAllByRole('button');
      expect(buttons).toContain(screen.getByTestId('nl-menu'));
      expect(buttons.some((button) => button.contains(screen.getByTestId('nl-name')))).toBe(false);
      const user = userEvent.setup();
      const reached: Element[] = [];
      for (let step = 0; step < 6; step++) {
        await user.tab();
        if (document.activeElement) reached.push(document.activeElement);
      }
      expect(reached).toContain(screen.getByTestId('nl-menu'));
    });

    it('renames the decision from its header menu or F2, back on the toggle after Enter, and not on Escape', async () => {
      const { onRenameDecision } = renderNamed();
      const user = userEvent.setup();
      await user.click(screen.getByRole('button', { name: 'Discount actions' }));
      await user.click(await screen.findByRole('menuitem', { name: /Rename/ }));
      const field = await screen.findByRole('textbox', { name: 'Name of Discount' });
      await user.clear(field);
      await user.type(field, 'Loan{Enter}');
      expect(onRenameDecision.mock.calls).toEqual([['Loan']]);
      expect(document.activeElement).toBe(screen.getByTestId('nl-menu'));
      await user.keyboard('{F2}');
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('textbox', { name: 'Name of Discount' })).toBeNull();
      expect(onRenameDecision).toHaveBeenCalledTimes(1);
      expect(document.activeElement).toBe(screen.getByTestId('nl-menu'));
    });

    it('drops an open rename field or delete dialog when the host withdraws its action, and does not reopen it', async () => {
      const props = textPropsOf({
        rules: MULTI_SENTENCE_RULES,
        ...MULTI_SENTENCE_COLUMNS,
        hitPolicy: MULTI_SENTENCE_POLICY,
        ariaLabel: 'Rules',
        dataTestId: 'nl',
        edit: editWith(),
      });
      if (props.mode.kind !== 'edit') throw new Error('expected edit mode');
      const offered = {
        ...props.mode,
        decisionActions: {
          onRenameDecision: vi.fn(),
          onDeleteDecision: vi.fn(),
          wordRefusal: wordNote,
        },
      };
      const { rerender } = render(<DecisionText name="Discount" {...props} mode={offered} />);
      const user = userEvent.setup();
      act(() => screen.getByTestId('nl-menu').focus());
      await user.keyboard('{F2}');
      expect(screen.getByRole('textbox', { name: 'Name of Discount' })).toBeInTheDocument();
      rerender(<DecisionText name="Discount" {...props} mode={{ kind: 'read', selected: null }} />);
      rerender(<DecisionText name="Discount" {...props} mode={offered} />);
      expect(screen.queryByRole('textbox', { name: 'Name of Discount' })).toBeNull();
      act(() => screen.getByTestId('nl-menu').focus());
      await user.keyboard('{Delete}');
      expect(await screen.findByTestId('nl-delete-dialog')).toBeInTheDocument();
      rerender(
        <DecisionText
          name="Discount"
          {...props}
          mode={{
            ...offered,
            decisionActions: { onRenameDecision: vi.fn(), wordRefusal: wordNote },
          }}
        />
      );
      rerender(<DecisionText name="Discount" {...props} mode={offered} />);
      expect(screen.queryByTestId('nl-delete-dialog')).toBeNull();
    });

    it('keeps the rename field open with the host refusal on Enter, and shows a delete refusal in its dialog', async () => {
      const { onRenameDecision, onDeleteDecision } = renderNamed(
        vi.fn(() => ({ reason: 'note' as const, text: 'Name taken' })),
        vi.fn(() => ({ reason: 'note' as const, text: 'In use' }))
      );
      const user = userEvent.setup();
      act(() => screen.getByTestId('nl-menu').focus());
      await user.keyboard('{F2}');
      const field = screen.getByRole('textbox', { name: 'Name of Discount' });
      await user.clear(field);
      await user.type(field, 'Risk{Enter}');
      expect(onRenameDecision.mock.calls).toEqual([['Risk']]);
      expect(screen.getByRole('textbox', { name: 'Name of Discount' })).toHaveValue('Risk');
      expect(screen.getByText('Name taken')).toBeInTheDocument();
      await user.keyboard('{Escape}');
      await user.keyboard('{Delete}');
      await user.click(await screen.findByTestId('nl-delete-dialog-confirm'));
      expect(onDeleteDecision).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('nl-delete-dialog')).toHaveTextContent('In use');
    });

    it('announces a rename the host refuses when focus leaves the field', async () => {
      renderNamed(vi.fn(() => ({ reason: 'note' as const, text: 'Name taken' })));
      const user = userEvent.setup();
      act(() => screen.getByTestId('nl-menu').focus());
      await user.keyboard('{F2}');
      const field = screen.getByRole('textbox', { name: 'Name of Discount' });
      await user.clear(field);
      await user.type(field, 'Risk');
      act(() => field.blur());
      expect(screen.queryByRole('textbox', { name: 'Name of Discount' })).toBeNull();
      expect(await screen.findByTestId('nl-live')).toHaveTextContent('Name taken');
    });

    it('deletes the decision from its header menu only once confirmed', async () => {
      const { onDeleteDecision } = renderNamed();
      const user = userEvent.setup();
      await user.click(screen.getByRole('button', { name: 'Discount actions' }));
      await user.click(await screen.findByRole('menuitem', { name: /Delete decision/ }));
      await user.click(await screen.findByTestId('nl-delete-dialog-cancel'));
      expect(onDeleteDecision).not.toHaveBeenCalled();
      act(() => screen.getByTestId('nl-menu').focus());
      await user.keyboard('{Delete}');
      expect(await screen.findByText('Delete Discount?')).toBeInTheDocument();
      expect(screen.getByTestId('nl-delete-dialog')).not.toHaveTextContent(/No decision uses/i);
      await user.click(screen.getByTestId('nl-delete-dialog-confirm'));
      expect(onDeleteDecision).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId('nl-delete-dialog')).toBeNull();
    });

    it('counts the rules in the header and adds columns from its menu while editing, with no menu when read-only', async () => {
      const onAddColumn = vi.fn();
      const props = textPropsOf({
        rules: MULTI_SENTENCE_RULES,
        ...MULTI_SENTENCE_COLUMNS,
        hitPolicy: MULTI_SENTENCE_POLICY,
        ariaLabel: 'Rules',
        dataTestId: 'nl',
        edit: editWith(),
      });
      if (props.mode.kind !== 'edit') throw new Error('expected edit mode');
      const { rerender } = render(
        <DecisionText name="Discount" {...props} mode={{ ...props.mode, onAddColumn }} />
      );
      expect(screen.getByTestId('nl-rule-count')).toHaveTextContent(
        `${MULTI_SENTENCE_RULES.length} rules`
      );
      await userEvent.click(screen.getByRole('button', { name: 'Discount actions' }));
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Add input' }));
      await userEvent.click(screen.getByRole('button', { name: 'Discount actions' }));
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Add output' }));
      expect(onAddColumn.mock.calls).toEqual([['input'], ['output']]);
      const add = screen.getByRole('button', { name: 'Add input' }).closest('li');
      expect(add).not.toHaveClass('ml-auto');
      expect(add).toHaveClass('shrink-0');
      rerender(<DecisionText name="Discount" {...props} mode={{ kind: 'read', selected: null }} />);
      expect(screen.queryByTestId('nl-menu')).toBeNull();
      expect(screen.getByTestId('nl-rule-count')).toBeInTheDocument();
    });

    it('offers Add input and Add output on a table with no columns while editing, and neither when read-only', async () => {
      const onAddColumn = vi.fn();
      const props = textPropsOf({
        rules: [],
        inputs: [],
        outputs: [],
        hitPolicy: MULTI_SENTENCE_POLICY,
        ariaLabel: 'Rules',
        dataTestId: 'nl',
        edit: editWith(),
      });
      if (props.mode.kind !== 'edit') throw new Error('expected edit mode');
      const { rerender } = render(
        <DecisionText name="Discount" {...props} mode={{ ...props.mode, onAddColumn }} />
      );
      await userEvent.click(screen.getByRole('button', { name: 'Add input' }));
      await userEvent.click(screen.getByRole('button', { name: 'Add output' }));
      expect(onAddColumn.mock.calls).toEqual([['input'], ['output']]);
      const add = screen.getByRole('button', { name: 'Add input' }).closest('li');
      expect(add).not.toHaveClass('ml-auto');
      expect(add).toHaveClass('shrink-0');
      rerender(<DecisionText name="Discount" {...props} mode={{ kind: 'read', selected: null }} />);
      expect(screen.queryByRole('button', { name: /^Add (input|output)$/ })).toBeNull();
    });

    it('renders its children inside the scroll container', () => {
      renderView({ children: <div data-testid="overlay" /> });
      expect(screen.getByTestId('nl')).toContainElement(screen.getByTestId('overlay'));
    });
  });

  describe('accessibility', () => {
    it('names each row by its heading and lead, and counts it among all rules', () => {
      renderView({ numbered: true });
      const row = card('m3');
      expect(row).toHaveAccessibleName(
        '3 Decision is "decline" · Credit Limit is 0 · Reason is "low score" when Credit Score is less than 600 and Channel is not "branch"'
      );
      expect(row).toHaveAttribute('aria-posinset', '3');
      expect(row).toHaveAttribute('aria-setsize', '5');
    });

    it('names a rule whose lead clamps a list by the values it shows, then its count', () => {
      const [m3] = MULTI_SENTENCE_RULES.slice(2);
      if (!m3) throw new Error('no m3');
      const countries = Array.from({ length: 30 }, (_, index) => `"C${index + 1}"`);
      const lead = ['when ', COUNTRY, ' is one of ', ...valueList(country, countries), ' today'];
      renderView({ rules: [{ ...m3, rowId: 'long-lead', lead }] });
      expect(card('long-lead')).toHaveAccessibleName(
        `Decision is "decline" · Credit Limit is 0 · Reason is "low score" when Country is one of ${countries.slice(0, 20).join(', ')} +10 more today`
      );
    });

    it('numbers and counts a rule deep in the list by its place among all rules', () => {
      const rules = manySentenceRules(2000);
      renderView({ rules, numbered: true });
      act(() => scrollTo(sentenceRuleOffsets(rules)[500] ?? 0));
      const row = card('row-500');
      expect(row).toHaveAttribute('aria-posinset', '501');
      expect(row).toHaveAttribute('aria-setsize', '2000');
      expect(row.firstElementChild?.firstElementChild).toHaveTextContent(/^501$/);
    });

    it("adds the host's class to the view's own, keeping the view's name and tab stop", () => {
      const hostProps: React.HTMLAttributes<HTMLElement> & Record<`data-${string}`, string> = {
        className: 'host-class',
        'aria-label': 'Host',
        tabIndex: -1,
      };
      renderView({ containerProps: hostProps });
      const frame = screen.getByTestId('nl');
      expect(frame).toHaveClass('host-class', 'relative', 'overflow-auto');
      expect(frame).toHaveAccessibleName('Rules');
      expect(frame).toHaveAttribute('tabindex', '0');
    });

    it('labels the scroll region and has no axe violations', async () => {
      const { container } = renderView();
      expect(screen.getByRole('region', { name: 'Rules' })).toBe(screen.getByTestId('nl'));
      expect(await axe(container)).toHaveNoViolations();
    });

    it.each<[string, SentenceSelection | undefined]>([
      ['nothing', undefined],
      ['a rule', { kind: 'rule', rowId: 'r1' }],
      ['a cell', { kind: 'cell', rowId: 'r2', columnId: 'age' }],
    ])('stays read-only without onSelect with %s selected', (_, selected) => {
      renderView({
        rules: GRID_SENTENCE_RULES,
        ...GRID_SENTENCE_COLUMNS,
        hitPolicy: GRID_SENTENCE_POLICY,
        selected,
      });
      const count = (selector: string) => document.querySelectorAll(selector).length;
      expect({
        buttons: screen.queryAllByRole('button').length,
        valuesWithTabindex: count('[data-kind="value"][tabindex]'),
        valuesWithLabel: count('[data-kind="value"][aria-labelledby]'),
        rulesWithTabindex: count('li[data-row-id][tabindex]'),
        hiddenStopLabels: count('li[data-row-id] [hidden]'),
        painted: count('[data-selected]') > 0,
      }).toEqual({
        buttons: 0,
        valuesWithTabindex: 0,
        valuesWithLabel: 0,
        rulesWithTabindex: 0,
        hiddenStopLabels: 0,
        painted: selected !== undefined,
      });
      expect([...document.querySelectorAll('[tabindex]')]).toEqual([screen.getByTestId('nl')]);
      const frame = screen.getByTestId('nl');
      Object.defineProperty(frame, 'clientHeight', { value: 100 });
      vi.spyOn(card('r1'), 'getBoundingClientRect').mockReturnValue({
        ...rect(0, 400),
        top: 20,
        bottom: 370,
      });
      fireEvent.click(within(card('r1')).getByText('when'));
      fireEvent.click(valueChip('r1', 'age'));
      expect([frame.scrollTop, document.activeElement]).toEqual([0, document.body]);
      act(() => frame.focus());
      expect([press('ArrowDown'), press('Escape'), press('Tab')]).toEqual([true, true, true]);
    });
  });

  describe('marks', () => {
    it('paints a value chip with its cell mark exactly as a grid cell carries it', () => {
      renderView({
        marks: rowMarks({
          m3: {
            cells: { score: { tone: 'success', title: 'Evaluated against 720', matched: true } },
          },
        }),
      });
      const chip = valueChip('m3', 'score');
      expect(chip).toHaveAttribute('data-tone', 'success');
      expect(chip).toHaveAttribute('data-mark-title', 'Evaluated against 720');
      expect(chip).toHaveAttribute('data-mark-matched', 'true');
      const name = card('m3').querySelector('[data-kind="input"][data-column-id="score"]');
      expect(name).not.toHaveAttribute('data-tone');
      expect(name).not.toHaveAttribute('data-mark-title');
    });

    it('shows on a condition line whether its run matched it, in place of its bullet', () => {
      renderView({
        marks: rowMarks({
          m1: { cells: { score: { matched: true }, debt: { tone: 'error', matched: false } } },
        }),
      });
      const line = (columnId: string) =>
        card('m1').querySelector<HTMLElement>(`li[data-column-id="${columnId}"]`);
      expect(line('score')).toHaveAttribute('data-matched', 'true');
      expect(line('score')?.querySelector('[data-verdict="matched"]')).not.toBeNull();
      expect(line('debt')).toHaveAttribute('data-matched', 'false');
      expect(line('debt')?.querySelector('[data-verdict="unmatched"]')).not.toBeNull();
      expect(line('country')).not.toHaveAttribute('data-matched');
      expect(line('country')?.querySelector('[data-verdict]')).toBeNull();
      expect(card('m1').querySelectorAll('[data-glyph]')).toHaveLength(0);
    });

    it('reads out a condition line’s run verdict', () => {
      renderView({
        marks: rowMarks({ m1: { cells: { score: { matched: true }, debt: { matched: false } } } }),
      });
      const verdicts = within(card('m1')).getAllByText(/^(Not )?matched$/i);
      expect(verdicts.map((verdict) => verdict.closest('li')?.dataset.columnId)).toEqual([
        'score',
        'debt',
      ]);
      expect(verdicts.map((verdict) => verdict.textContent)).toEqual(['Matched', 'Not matched']);
      expect(verdicts.filter(isHiddenFromReaders)).toEqual([]);
    });

    it('reads out the run verdict of each condition a rule words in its lead, before its input', () => {
      renderView({
        marks: rowMarks({
          m3: { cells: { score: { matched: true }, channel: { matched: false } } },
        }),
      });
      const verdicts = within(card('m3')).getAllByText(/^(Not )?matched$/i);
      expect(
        verdicts.map((verdict) => [
          verdict.textContent,
          verdict.parentElement?.nextElementSibling?.getAttribute('data-condition'),
        ])
      ).toEqual([
        ['Matched', 'score'],
        ['Not matched', 'channel'],
      ]);
      expect(verdicts.filter(isHiddenFromReaders)).toEqual([]);
      expect(within(ruleLine('m3', 0) as HTMLElement).queryByText(/matched/i)).toBeNull();
    });

    it('shows a run verdict on an inline condition: its tint, and its glyph before it', () => {
      renderView({
        marks: rowMarks({
          m3: { cells: { score: { matched: true }, channel: { matched: false } } },
        }),
      });
      const group = (columnId: string) =>
        card('m3').querySelector<HTMLElement>(`[data-condition="${columnId}"]`);
      expect(group('score')).toHaveAttribute('data-matched', 'true');
      expect(group('channel')).toHaveAttribute('data-matched', 'false');
      expect(group('score')?.className).toContain('data-[matched=true]:bg-');
      expect(group('score')?.previousSibling?.textContent).toBe('\u2060');
      expect(
        group('score')?.previousElementSibling?.querySelector('[data-verdict="matched"]')
      ).not.toBeNull();
      expect(
        group('channel')?.previousElementSibling?.querySelector('[data-verdict="unmatched"]')
      ).not.toBeNull();
    });

    it("tints a clamped condition's count with its run verdict, as the values it cuts", () => {
      renderView({
        rules: [inlineRule(longValueListRule(10_000))],
        marks: rowMarks({ 'long-list': { cells: { country: { matched: false } } } }),
      });
      const more = card('long-list').querySelector<HTMLElement>('[data-more-values]');
      expect(more).toHaveAttribute('data-matched', 'false');
      expect(more?.className).toContain('data-[matched=false]:bg-');
      expect(card('long-list').querySelector('[data-condition="country"]')).toHaveAttribute(
        'data-matched',
        'false'
      );
    });

    it('words every condition of a rule in its lead', () => {
      const rule = inlineRule(MULTI_SENTENCE_RULES[0] as SentenceRule);
      expect(rule.lines).toEqual([]);
      renderView({ rules: [rule] });
      expect(card('m1').querySelectorAll('li[data-column-id]')).toHaveLength(0);
      expect(
        [...card('m1').querySelectorAll('[data-condition]')].map((group) =>
          group.getAttribute('data-condition')
        )
      ).toEqual(['score', 'debt', 'country', 'start', 'channel']);
      expect(card('m1')).not.toHaveTextContent('when all of these are true');
    });

    it('still draws the condition lines of an older host that sends them', () => {
      renderView({ rules: MULTI_SENTENCE_RULES });
      expect(card('m1').querySelectorAll('li[data-column-id]')).toHaveLength(5);
      expect(card('m1')).toHaveTextContent('when all of these are true:');
    });

    it('names a focused condition stop with its run verdict, in a lead and on a line, and an outcome without one', () => {
      renderSelectable({
        rules: MULTI_SENTENCE_RULES,
        ...MULTI_SENTENCE_COLUMNS,
        hitPolicy: MULTI_SENTENCE_POLICY,
        marks: rowMarks({
          m3: { cells: { score: { matched: true }, channel: { matched: false } } },
          m1: { cells: { score: { matched: true }, decision: { matched: true } } },
        }),
      });
      expect(valueChip('m3', 'score').getAttribute('aria-labelledby')).not.toBeNull();
      expect(valueChip('m3', 'score')).toHaveAccessibleName(/ Matched$/);
      expect(valueChip('m3', 'channel')).toHaveAccessibleName(/ Not matched$/);
      expect(valueChip('m1', 'score')).toHaveAccessibleName(/ Matched$/);
      expect(valueChip('m1', 'decision')).not.toHaveAccessibleName(/matched/i);
      expect(valueChip('m1', 'debt')).not.toHaveAccessibleName(/matched/i);
    });

    it('ends a condition line with its glyph, announced by status and message', () => {
      renderView({
        marks: rowMarks({
          m1: { cells: { debt: { tone: 'error', title: '"-" never matches', glyph: true } } },
        }),
      });
      const [, debtLine] = card('m1').querySelectorAll('li');
      const badge = debtLine?.lastElementChild?.lastElementChild;
      expect(badge?.querySelector('[data-glyph]')).toHaveAttribute('data-glyph', 'error');
      expect(badge).toHaveAttribute('data-mark-title', '"-" never matches');
      expect(card('m1')).toHaveAccessibleDescription('Error: "-" never matches');
    });

    const twoMarks = rowMarks({
      m3: {
        cells: {
          score: { tone: 'warning', title: 'Overlaps row 1', glyph: true },
          channel: { tone: 'error', title: 'Not a number', glyph: true },
        },
      },
    });

    it('announces each mark of a line in its own tone, under one glyph of the worst tone', () => {
      renderView({ marks: twoMarks });
      expect(card('m3')).toHaveAccessibleDescription('Warning: Overlaps row 1 Error: Not a number');
      expect(screen.getByText('Warning: Overlaps row 1').closest('[hidden]')).not.toBeNull();
      const glyphs = card('m3').querySelectorAll('[data-glyph]');
      expect(glyphs).toHaveLength(1);
      expect(glyphs[0]).toHaveAttribute('data-glyph', 'error');
      expect(glyphs[0]?.parentElement).toHaveAttribute(
        'data-mark-title',
        'Overlaps row 1\nNot a number'
      );
    });

    it('announces a message two cells of one line share once, apart from another tone or message', () => {
      renderView({
        marks: rowMarks({
          m3: {
            cells: {
              score: { tone: 'warning', title: 'Overlaps row 1', glyph: true },
              channel: { tone: 'warning', title: 'Overlaps row 1', glyph: true },
            },
          },
          m4: {
            cells: {
              decision: { tone: 'warning', title: 'Overlaps row 1', glyph: true },
              limit: { tone: 'error', title: 'Overlaps row 1', glyph: true },
            },
          },
          m2: {
            cells: {
              decision: { tone: 'warning', title: 'Overlaps row 1', glyph: true },
              limit: { tone: 'warning', title: 'Overlaps row 4', glyph: true },
            },
          },
        }),
      });
      expect(card('m3')).toHaveAccessibleDescription('Warning: Overlaps row 1');
      expect(ruleLine('m3', 1)?.querySelector('[data-mark-title]')).toHaveAttribute(
        'data-mark-title',
        'Overlaps row 1'
      );
      expect(card('m4')).toHaveAccessibleDescription(
        'Warning: Overlaps row 1 Error: Overlaps row 1'
      );
      expect(card('m2')).toHaveAccessibleDescription(
        'Warning: Overlaps row 1 Warning: Overlaps row 4'
      );
    });

    it('shows no glyph for a mark without one, or for a success tone', () => {
      renderView({
        marks: rowMarks({
          m3: {
            tone: 'success',
            glyph: true,
            cells: { score: { tone: 'error', title: 'Hover only' } },
          },
        }),
      });
      expect(card('m3').querySelector('[data-glyph]')).toBeNull();
      expect(card('m3')).not.toHaveAttribute('aria-describedby');
    });

    it('tints and dims a marked row, and shows its message as a line under its sentence, linked as its description', () => {
      renderView({
        marks: rowMarks({
          m5: { tone: 'warning', title: 'Unreachable', glyph: true },
          m1: { dim: true },
        }),
      });
      expect(card('m5')).toHaveAttribute('data-tone', 'warning');
      expect(card('m1')).toHaveAttribute('data-dim', 'true');
      const message = card('m5').querySelector('[data-rule-message]');
      expect(message).toHaveTextContent('Unreachable');
      expect(message?.querySelector('[data-glyph="warning"]')).not.toBeNull();
      expect(message?.closest('[data-sentence]')).toBeNull();
      expect(card('m5').querySelector('[data-mark-title="Unreachable"]')).toBeNull();
      expect(card('m5').querySelectorAll('[data-glyph]')).toHaveLength(1);
      expect(card('m5')).toHaveAccessibleDescription('Warning: Unreachable');
    });

    it("shows its tone's word for a rule mark with no title", () => {
      renderView({ marks: rowMarks({ m5: { tone: 'error', glyph: true } }) });
      const message = card('m5').querySelector('[data-rule-message] > :last-child');
      expect(message).toHaveTextContent('Error');
      expect(card('m5')).toHaveAccessibleDescription('Error');
    });

    it("shows a host's hint under the rule, after its problem, linked as its description", () => {
      renderView({
        marks: rowMarks({ m5: { tone: 'warning', title: 'Unreachable', glyph: true } }),
        ruleHints: new Map([
          ['m5', { kind: 'hint', text: 'Add a condition with + Condition' }],
          ['m1', { kind: 'info', text: 'Citations removed because the rule changed' }],
        ]),
      });
      const note = card('m5').querySelector('[data-rule-hint="hint"]');
      expect(note).toHaveTextContent('Add a condition with + Condition');
      expect(note?.previousElementSibling).toBe(card('m5').querySelector('[data-rule-message]'));
      expect(card('m5')).toHaveAccessibleDescription(
        'Warning: Unreachable Hint: Add a condition with + Condition'
      );
      const info = card('m1').querySelector('[data-rule-hint="info"]');
      expect(info).toHaveTextContent('Citations removed because the rule changed');
      expect(info?.querySelector('.lucide-info')).not.toBeNull();
      expect(card('m1')).toHaveAccessibleDescription(
        'Note: Citations removed because the rule changed'
      );
      expect(card('m2').querySelector('[data-rule-hint]')).toBeNull();
      for (const text of [
        card('m5').querySelector('[data-rule-message] > :last-child'),
        note?.lastElementChild,
      ]) {
        expect(text).toHaveClass('min-w-0', 'break-words');
      }
    });

    it("shows a host's hint with no text by its kind's word", () => {
      renderView({ ruleHints: new Map([['m5', { kind: 'info', text: '' }]]) });
      const note = card('m5').querySelector('[data-rule-hint="info"] > :last-child');
      expect(note).toHaveTextContent(/^Note$/);
      expect(card('m5')).toHaveAccessibleDescription('Note');
    });

    it('underlines the value a rule problem is about', () => {
      renderView({
        marks: rowMarks({
          m3: {
            tone: 'error',
            title: 'Overlaps rule 2',
            glyph: true,
            cells: { score: { tone: 'error', title: 'Overlaps', glyph: true } },
          },
        }),
      });
      expect(valueChip('m3', 'score')).toHaveAttribute('data-bad', 'true');
      expect(valueChip('m3', 'score').className).toContain('data-[bad=true]:decoration-wavy');
      expect(
        card('m3').querySelector('[data-column-id]:not([data-column-id="score"])')
      ).not.toBeNull();
      expect(card('m3').querySelectorAll('[data-bad]')).toHaveLength(1);
    });

    it('puts the glyph of a cell its sentence leaves out at the end of its sentence, once', () => {
      renderView({
        marks: rowMarks({
          m3: {
            cells: {
              score: { tone: 'warning', title: 'Overlaps row 1', glyph: true },
              debt: { tone: 'error', title: 'Not a number', glyph: true },
            },
          },
        }),
      });
      const end = card('m3').querySelector('[data-sentence] [data-line-end]');
      expect(end?.querySelector('[data-glyph="error"]')?.parentElement).toHaveAttribute(
        'data-mark-title',
        'Not a number'
      );
      expect(end?.querySelector('[data-glyph="warning"]')?.parentElement).toHaveAttribute(
        'data-mark-title',
        'Overlaps row 1'
      );
      expect(card('m3').querySelectorAll('[data-glyph]')).toHaveLength(2);
      expect(card('m3')).toHaveAccessibleDescription('Error: Not a number Warning: Overlaps row 1');
    });

    it('marks a band column with its column mark', () => {
      renderView({
        marks: {
          rows: new Map(),
          columns: new Map([['country', { tone: 'error', title: 'No expression', glyph: true }]]),
        },
      });
      const column = screen
        .getByTestId('nl-bands')
        .querySelector<HTMLElement>('[data-column-id="country"]');
      expect(column).toHaveAttribute('data-tone', 'error');
      expect(column).toHaveAttribute('data-mark-title', 'No expression');
      expect(column?.querySelector('[data-glyph="error"]')).not.toBeNull();
      expect(column).toHaveAccessibleDescription('Error: No expression');
    });
  });

  describe('mark tooltip', () => {
    it('anchors a value message to its glyph, not to the whole heading line', () => {
      renderView({
        marks: rowMarks({
          m5: { cells: { decision: { tone: 'warning', title: 'Unreachable', glyph: true } } },
        }),
      });
      const carriers = [...card('m5').querySelectorAll('[data-mark-title="Unreachable"]')];
      const withGlyph = carriers.filter((carrier) =>
        carrier.querySelector(':scope > [data-glyph="warning"]')
      );
      expect(withGlyph).toHaveLength(1);
      expect(card('m5').querySelector('div[data-mark-title]')).toBeNull();
    });

    const tooltip = () => screen.queryByTestId('nl-mark-tooltip');
    const scoreMarks = rowMarks({
      m3: { cells: { score: { tone: 'warning', title: 'Overlaps row 1', glyph: true } } },
      m5: { cells: { decision: { tone: 'warning', title: 'Unreachable', glyph: true } } },
    });

    it('shows no message for a marked rule selected or focused, nor for a focused marked value', () => {
      renderSelectable({
        rules: MULTI_SENTENCE_RULES,
        ...MULTI_SENTENCE_COLUMNS,
        hitPolicy: MULTI_SENTENCE_POLICY,
        marks: scoreMarks,
        initial: { kind: 'rule', rowId: 'm5' } satisfies SentenceSelection,
      });
      act(() => card('m5').focus());
      expect(tooltip()).toBeNull();
      expect(card('m5')).toHaveAccessibleDescription('Warning: Unreachable');
      act(() => valueChip('m3', 'score').focus());
      expect(tooltip()).toBeNull();
    });

    it("shows a glyph's message while it has keyboard focus, in a selected rule's tab order", async () => {
      const { container } = renderSelectable({
        rules: MULTI_SENTENCE_RULES,
        ...MULTI_SENTENCE_COLUMNS,
        hitPolicy: MULTI_SENTENCE_POLICY,
        marks: scoreMarks,
        initial: { kind: 'rule', rowId: 'm5' } satisfies SentenceSelection,
      });
      act(() => card('m5').focus());
      expect(tooltip()).toBeNull();
      const glyph = within(card('m5')).getByRole('button', { name: 'Warning: Unreachable' });
      expect(glyph).toHaveAttribute('tabindex', '0');
      expect(
        within(card('m3')).getByRole('button', { name: 'Warning: Overlaps row 1' })
      ).toHaveAttribute('tabindex', '-1');
      fireEvent.pointerOver(card('m1'));
      act(() => glyph.focus());
      expect(tooltip()).toHaveTextContent('Unreachable');
      await act(() => new Promise((resolve) => setTimeout(resolve)));
      expect(tooltip()).toHaveTextContent('Unreachable');
      act(() => card('m5').focus());
      expect(tooltip()).toBeNull();
      expect(await axe(container)).toHaveNoViolations();
    });

    it.each([
      'Delete',
      'Backspace',
      'Enter',
      ' ',
    ])('leaves %s on a focused glyph to it, clearing or editing no selected cell', (key) => {
      const onClearCell = vi.fn();
      const onStartEdit = vi.fn();
      renderSelectable({
        rules: MULTI_SENTENCE_RULES,
        ...MULTI_SENTENCE_COLUMNS,
        hitPolicy: MULTI_SENTENCE_POLICY,
        marks: scoreMarks,
        initial: { kind: 'cell', rowId: 'm3', columnId: 'score' } satisfies SentenceSelection,
        edit: editWith({ onClearCell, onStartEdit }),
      });
      const glyph = within(card('m3')).getByRole('button', { name: 'Warning: Overlaps row 1' });
      act(() => glyph.focus());
      fireEvent.keyDown(glyph, { key });
      expect(onClearCell).not.toHaveBeenCalled();
      expect(onStartEdit).not.toHaveBeenCalled();
    });

    it("shows a selected rule's message once the pointer is on its glyph", () => {
      renderSelectable({
        rules: MULTI_SENTENCE_RULES,
        ...MULTI_SENTENCE_COLUMNS,
        hitPolicy: MULTI_SENTENCE_POLICY,
        marks: scoreMarks,
        initial: { kind: 'rule', rowId: 'm5' } satisfies SentenceSelection,
      });
      act(() => card('m5').focus());
      const glyph = card('m5').querySelector('[data-mark-title="Unreachable"]');
      if (!glyph) throw new Error('m5 glyph');
      fireEvent.pointerOver(glyph);
      expect(tooltip()).toHaveTextContent('Unreachable');
    });

    it("shows a mark's message while the pointer is on it, and hides it off any mark", async () => {
      renderView({ marks: scoreMarks });
      expect(tooltip()).toBeNull();
      fireEvent.pointerOver(valueChip('m3', 'score'));
      expect(tooltip()).toHaveTextContent('Overlaps row 1');
      fireEvent.pointerOver(valueChip('m1', 'score'));
      await waitFor(() => expect(tooltip()).toBeNull());
    });

    it('keeps the message open while the pointer crosses onto it, and hides it once the pointer rests off any mark', async () => {
      renderView({ marks: scoreMarks });
      fireEvent.pointerOver(valueChip('m3', 'score'));
      fireEvent.pointerOver(card('m3'));
      const shown = tooltip();
      if (!shown) throw new Error('no tooltip');
      fireEvent.pointerOver(shown);
      expect(tooltip()).toHaveTextContent('Overlaps row 1');
      fireEvent.pointerOver(card('m3'));
      await waitFor(() => expect(tooltip()).toBeNull());
    });

    it("shows the header's and a band column's mark on hover", () => {
      renderView({
        headerMark: { tone: 'error', title: 'Collect returns a list', glyph: true },
        marks: {
          rows: new Map(),
          columns: new Map([['country', { tone: 'error', title: 'No expression', glyph: true }]]),
        },
      });
      const headerBadge = screen.getByTestId('nl-header').querySelector('[data-mark-title]');
      if (!headerBadge) throw new Error('header badge');
      fireEvent.pointerOver(headerBadge);
      expect(tooltip()).toHaveTextContent('Collect returns a list');
      const country = screen.getByTestId('nl-bands').querySelector('[data-column-id="country"]');
      if (!country) throw new Error('country column');
      fireEvent.pointerOver(country);
      expect(tooltip()).toHaveTextContent('No expression');
    });

    it("follows the host's change to the mark under the pointer, hiding the message once the mark is gone", async () => {
      const { rerender } = renderView({ marks: scoreMarks });
      fireEvent.pointerOver(valueChip('m3', 'score'));
      expect(tooltip()).toHaveTextContent('Overlaps row 1');
      rerender(
        view({
          marks: rowMarks({
            m3: { cells: { score: { tone: 'warning', title: 'Overlaps row 2', glyph: true } } },
          }),
        })
      );
      await waitFor(() => expect(tooltip()).toHaveTextContent('Overlaps row 2'));
      rerender(view({ marks: rowMarks({}) }));
      await waitFor(() => expect(tooltip()).toBeNull());
      rerender(view({ marks: scoreMarks }));
      await waitFor(() => expect(tooltip()).toHaveTextContent('Overlaps row 1'));
    });

    it("follows the host's change to a mark while the pointer rests on its message", async () => {
      const { rerender } = renderView({ marks: scoreMarks });
      fireEvent.pointerOver(valueChip('m3', 'score'));
      fireEvent.pointerOver(card('m3'));
      const shown = tooltip();
      if (!shown) throw new Error('no tooltip');
      fireEvent.pointerOver(shown);
      rerender(
        view({
          marks: rowMarks({
            m3: { cells: { score: { tone: 'warning', title: 'Overlaps row 2', glyph: true } } },
          }),
        })
      );
      await waitFor(() => expect(tooltip()).toHaveTextContent('Overlaps row 2'));
      rerender(view({ marks: rowMarks({}) }));
      await waitFor(() => expect(tooltip()).toBeNull());
    });

    it("moves the message with the mark under the pointer when the host's change moves it", async () => {
      const { rerender } = renderView({ marks: scoreMarks });
      const marked = valueChip('m3', 'score').closest<HTMLElement>('[data-mark-title]');
      if (!marked) throw new Error('m3 score mark');
      fireEvent.pointerOver(valueChip('m3', 'score'));
      const anchor = document.querySelector<HTMLElement>('span[aria-hidden][data-state]');
      expect(anchor).toHaveStyle({ top: '0px' });
      vi.spyOn(marked, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect({ y: 40 }));
      rerender(
        view({
          marks: rowMarks({
            m3: { cells: { score: { tone: 'warning', title: 'Overlaps row 1', glyph: true } } },
            m1: { tone: 'warning', title: 'Unreachable', glyph: true },
          }),
        })
      );
      await waitFor(() => expect(anchor).toHaveStyle({ top: '40px' }));
      expect(tooltip()).toHaveTextContent('Overlaps row 1');
    });

    it('keeps a message a scroll hid hidden when the host changes the marks under the pointer and focus', async () => {
      const shared = {
        rules: MULTI_SENTENCE_RULES,
        ...MULTI_SENTENCE_COLUMNS,
        hitPolicy: MULTI_SENTENCE_POLICY,
        initial: { kind: 'rule', rowId: 'm5' } satisfies SentenceSelection,
      };
      const { rerender } = render(<Selectable {...shared} marks={scoreMarks} />);
      act(() => card('m5').focus());
      fireEvent.pointerOver(valueChip('m3', 'score'));
      expect(tooltip()).toHaveTextContent('Overlaps row 1');
      fireEvent.scroll(screen.getByTestId('nl'));
      await waitFor(() => expect(tooltip()).toBeNull());
      rerender(
        <Selectable
          {...shared}
          marks={rowMarks({
            m3: { cells: { score: { tone: 'warning', title: 'Overlaps row 2', glyph: true } } },
            m5: { cells: { decision: { tone: 'error', title: 'Never matches', glyph: true } } },
          })}
        />
      );
      await act(() => new Promise((resolve) => setTimeout(resolve)));
      expect(tooltip()).toBeNull();
    });

    it('keeps a message dismissed by Escape dismissed when the host changes its mark', async () => {
      const shared = {
        rules: MULTI_SENTENCE_RULES,
        ...MULTI_SENTENCE_COLUMNS,
        hitPolicy: MULTI_SENTENCE_POLICY,
        initial: { kind: 'rule', rowId: 'm5' } satisfies SentenceSelection,
      };
      const { rerender } = render(<Selectable {...shared} marks={scoreMarks} />);
      const glyph = card('m5').querySelector('[data-mark-title="Unreachable"]');
      if (!glyph) throw new Error('m5 glyph');
      fireEvent.pointerOver(glyph);
      expect(tooltip()).toHaveTextContent('Unreachable');
      fireEvent.keyDown(glyph, { key: 'Escape' });
      expect(tooltip()).toBeNull();
      rerender(
        <Selectable
          {...shared}
          marks={rowMarks({
            m5: { cells: { decision: { tone: 'error', title: 'Never matches', glyph: true } } },
          })}
        />
      );
      await act(() => new Promise((resolve) => setTimeout(resolve)));
      expect(tooltip()).toBeNull();
    });

    it('hides the message on Escape until another mark is reached', () => {
      renderView({ marks: scoreMarks });
      const score = valueChip('m3', 'score');
      fireEvent.pointerOver(score);
      fireEvent.keyDown(score, { key: 'Escape' });
      expect(tooltip()).toBeNull();
      fireEvent.pointerOver(score);
      expect(tooltip()).toBeNull();
      const heading = card('m5').querySelector('[data-mark-title="Unreachable"]');
      if (!heading) throw new Error('m5 heading');
      fireEvent.pointerOver(heading);
      expect(tooltip()).toHaveTextContent('Unreachable');
    });
  });

  describe('hover', () => {
    it('reports the cell a hovered chip stands for once a re-render rewords it', () => {
      const onCellHover = vi.fn();
      const { rerender } = renderView({ onCellHover });
      fireEvent.pointerOver(valueChip('m3', 'score'));
      const reworded = MULTI_SENTENCE_RULES.map((row) =>
        row.rowId === 'm3'
          ? { ...row, lead: ['when ', CHANNEL, ' is not ', channel('"branch"')] }
          : row
      );
      rerender(view({ onCellHover, rules: reworded }));
      expect(onCellHover.mock.calls).toEqual([
        [{ rowId: 'm3', columnId: 'score' }],
        [{ rowId: 'm3', columnId: 'channel' }],
      ]);
    });

    const scrolled = manySentenceRules(2000);
    it.each<[string, readonly SentenceRule[], (view: RenderResult) => void]>([
      [
        'scrolling unmounts the hovered row',
        scrolled,
        () => act(() => scrollTo(sentenceRuleOffsets(scrolled)[500] ?? 0)),
      ],
      ['it unmounts under the pointer', MULTI_SENTENCE_RULES, ({ unmount }) => unmount()],
    ])('reports null when %s', (_, rules, leave) => {
      const onCellHover = vi.fn();
      const result = renderView({ rules, onCellHover });
      const rowId = rules[0]?.rowId ?? '';
      fireEvent.pointerOver(valueChip(rowId, 'decision'));
      leave(result);
      expect(screen.queryByTestId(`nl-row-${rowId}`)).toBeNull();
      expect(onCellHover).toHaveBeenLastCalledWith(null);
    });

    it("reports the value chip under the pointer by its cell, nothing for a name chip or a band column, and null when it leaves, keeping the host's own pointer handlers", () => {
      const onCellHover = vi.fn();
      const onPointerOver = vi.fn();
      const onPointerOut = vi.fn();
      renderView({ onCellHover, containerProps: { onPointerOver, onPointerOut } });
      const name = card('m3').querySelector('[data-kind="input"][data-column-id="score"]');
      const column = screen.getByTestId('nl-bands').querySelector('[data-column-id="score"]');
      if (!name || !column) throw new Error('chips');
      fireEvent.pointerOver(name);
      fireEvent.pointerOver(column);
      expect(onCellHover).not.toHaveBeenCalled();
      fireEvent.pointerOver(valueChip('m3', 'score'));
      fireEvent.pointerOut(valueChip('m3', 'score'), { relatedTarget: document.body });
      expect(onCellHover.mock.calls).toEqual([[{ rowId: 'm3', columnId: 'score' }], [null]]);
      expect(onPointerOver).toHaveBeenCalledTimes(3);
      expect(onPointerOut).toHaveBeenCalledTimes(1);
    });
  });

  describe('empty state', () => {
    it('keeps the header and bands and offers the add action', () => {
      const onAddRow = vi.fn();
      renderView({ rules: [], onAddRule: onAddRow });
      const empty = screen.getByTestId('nl-empty');
      expect(empty).toHaveTextContent('No rules yet');
      expect(screen.getAllByRole('button', { name: 'Add the first rule' })).toHaveLength(1);
      fireEvent.click(within(empty).getByRole('button', { name: 'Add the first rule' }));
      expect(onAddRow).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('nl-header')).toBeInTheDocument();
      expect(screen.getByTestId('nl-bands')).toBeInTheDocument();
    });

    it('leaves focus on the rule the user is on after a click on an add-rule action that adds none', () => {
      const onAdd = vi.fn();
      const props = {
        rules: GRID_SENTENCE_RULES,
        ...GRID_SENTENCE_COLUMNS,
        selected: { kind: 'rule', rowId: 'r1' } satisfies SentenceSelection,
        onSelect: vi.fn(),
        onAddRule: onAdd,
      };
      const { rerender } = render(view(props));
      act(() => card('r1').focus());
      fireEvent.click(screen.getByRole('button', { name: 'Add rule' }), { detail: 1 });
      rerender(view({ ...props, selected: { kind: 'rule', rowId: 'r1' } }));
      expect(onAdd).toHaveBeenCalledTimes(1);
      expect(focusedStop()).toBe('r1');
    });

    it('follows the rules with the add-rule action', () => {
      const onAdd = vi.fn();
      renderView({ onAddRule: onAdd });
      const add = screen.getByRole('button', { name: 'Add rule' });
      const list = card('m5').closest('ul');
      expect(list?.compareDocumentPosition(add)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      fireEvent.click(add);
      expect(onAdd).toHaveBeenCalledTimes(1);
    });

    it('selects and focuses the rule the empty state Add rule adds', () => {
      const FirstRuleHost = () => {
        const [rules, setRules] = useState<SentenceRule[]>([]);
        const [selected, setSelected] = useState<SentenceSelection | null>(null);
        const onAdd = () => {
          setRules(manySentenceRules(1));
          setSelected({ kind: 'rule', rowId: 'row-0' });
        };
        return view({
          rules,
          selected,
          onSelect: setSelected,
          onAddRule: onAdd,
        });
      };
      render(<FirstRuleHost />);
      const empty = within(screen.getByTestId('nl-empty')).getByRole('button', {
        name: 'Add the first rule',
      });
      act(() => empty.focus());
      fireEvent.click(empty);
      expect(card('row-0')).toHaveAttribute('tabindex', '0');
      expect(document.activeElement).toBe(card('row-0'));
    });

    it('selects the rule Add rule adds and moves focus to it when the host leaves it unselected', () => {
      const onSelect = vi.fn();
      const AddingHost = () => {
        const [rules, setRules] = useState(() => manySentenceRules(3));
        const [selected, setSelected] = useState<SentenceSelection | null>(null);
        return view({
          rules,
          selected,
          onSelect: (selection) => {
            onSelect(selection);
            setSelected(selection);
          },
          onAddRule: () => setRules(manySentenceRules(rules.length + 1)),
        });
      };
      render(<AddingHost />);
      const add = screen.getByRole('button', { name: 'Add rule' });
      act(() => add.focus());
      fireEvent.click(add);
      expect(onSelect).toHaveBeenCalledWith({ kind: 'rule', rowId: 'row-3' });
      expect(document.activeElement).toBe(card('row-3'));
    });

    it('moves no focus to the rule Add rule adds once focus has left the view', () => {
      const outside = document.body.appendChild(document.createElement('button'));
      onTestFinished(() => outside.remove());
      const onSelect = vi.fn();
      const props = { onAddRule: vi.fn(), selected: null, onSelect };
      const { rerender } = render(view({ ...props, rules: manySentenceRules(3) }));
      const add = screen.getByRole('button', { name: 'Add rule' });
      act(() => add.focus());
      fireEvent.click(add);
      act(() => outside.focus());
      rerender(view({ ...props, rules: manySentenceRules(4) }));
      expect(onSelect).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(outside);
    });

    it('selects no rule that arrives after the host answered an Add rule with no new rule', () => {
      const onSelect = vi.fn();
      const props = { onAddRule: vi.fn(), selected: null, onSelect };
      const rules = manySentenceRules(3);
      const { rerender } = render(view({ ...props, rules }));
      const add = screen.getByRole('button', { name: 'Add rule' });
      act(() => add.focus());
      fireEvent.click(add);
      rerender(view({ ...props, rules: [...rules] }));
      rerender(view({ ...props, rules: manySentenceRules(4) }));
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('keeps focus where it is when rules arrive after an add-rule action that added none', () => {
      const outside = document.body.appendChild(document.createElement('button'));
      onTestFinished(() => outside.remove());
      const onAdd = vi.fn();
      const props = { onAddRule: onAdd, selected: null, onSelect: vi.fn() };
      const { rerender } = render(view({ ...props, rules: [] }));
      fireEvent.click(screen.getByRole('button', { name: 'Add the first rule' }));
      expect(onAdd).toHaveBeenCalledTimes(1);
      act(() => outside.focus());
      rerender(view({ ...props, rules: manySentenceRules(1) }));
      expect(document.activeElement).toBe(outside);
    });

    it('keeps focus where it is when rules arrive after an add-rule action a host answered a moment later with none', async () => {
      const outside = document.body.appendChild(document.createElement('button'));
      onTestFinished(() => outside.remove());
      const props = {
        onAddRule: vi.fn(),
        selected: null,
        onSelect: vi.fn(),
      };
      const { rerender } = render(view({ ...props, rules: [] }));
      const add = screen.getByRole('button', { name: 'Add the first rule' });
      act(() => add.focus());
      fireEvent.click(add);
      await settleLater();
      rerender(view({ ...props, rules: [] }));
      act(() => outside.focus());
      rerender(view({ ...props, rules: manySentenceRules(1) }));
      expect(document.activeElement).toBe(outside);
    });

    it.each([
      ['the empty state, adding a rule taller than the view', 0, () => [manyLinesRule(10)], false],
      ['the footer', 3, (count: number) => manySentenceRules(count + 1), false],
      ['the empty state, a moment later', 0, () => [manyLinesRule(10)], true],
      ['the footer, a moment later', 3, (count: number) => manySentenceRules(count + 1), true],
    ])('selects and focuses the rule it adds from %s that the host leaves unselected', async (_, initialCount, added, late) => {
      const onSelect = vi.fn();
      const AddingHost = () => {
        const [rules, setRules] = useState<SentenceRule[]>(() => manySentenceRules(initialCount));
        const [selected, setSelected] = useState<SentenceSelection | null>(null);
        const add = () => setRules(added(rules.length));
        return view({
          rules,
          selected,
          onSelect: (selection) => {
            onSelect(selection);
            setSelected(selection);
          },
          onAddRule: () => (late ? later(add) : add()),
        });
      };
      render(<AddingHost />);
      const add = screen.getByRole('button', {
        name: initialCount === 0 ? 'Add the first rule' : 'Add rule',
      });
      act(() => add.focus());
      fireEvent.click(add);
      await settleLater();
      const rowId = added(initialCount).at(-1)?.rowId ?? '';
      expect(onSelect).toHaveBeenCalledWith({ kind: 'rule', rowId });
      expect(document.activeElement).toBe(card(rowId));
    });
  });

  describe('windowing', () => {
    it('mounts only the viewport and overscan of 20,000 rules, with a spacer for the rest', () => {
      const rules = manySentenceRules(20_000);
      renderView({ rules });
      const mounted = mountedRows();
      expect(mounted.map((row) => row.dataset.rowId)).toEqual(
        Array.from({ length: mounted.length }, (_, index) => `row-${index}`)
      );
      const offsets = sentenceRuleOffsets(rules);
      expect(mounted).toHaveLength(
        offsets.findIndex((top) => top >= FALLBACK_ROW_VIEWPORT_PX) + SENTENCE_RULE_OVERSCAN
      );
      expect(mounted[0]).toHaveAttribute('aria-setsize', '20000');
      const spacer = mounted.at(-1)?.nextElementSibling;
      expect(spacer).toBe(screen.getByTestId('nl-row-spacer'));
      expect(spacer).toHaveAttribute('aria-hidden', 'true');
      expect(spacer).toHaveStyle({
        height: `${(offsets[20_000] ?? 0) - (offsets[mounted.length] ?? 0)}px`,
      });
    });

    it('grows the spacer by a gap and a line when a rule out of the window gains a hint, and shrinks it back', () => {
      const rules = manySentenceRules(2000);
      const spacerHeight = () =>
        Number.parseFloat(screen.getByTestId('nl-row-spacer').style.height);
      const { rerender } = renderView({ rules });
      const before = spacerHeight();
      rerender(
        view({
          rules,
          ruleHints: new Map([['row-1500', { kind: 'hint', text: 'Add a condition' }]]),
        })
      );
      expect(spacerHeight() - before).toBe(26);
      rerender(view({ rules }));
      expect(spacerHeight()).toBe(before);
    });

    it('grows the spacer by a gap and a line when a rule out of the window gains a problem line, and shrinks it back', () => {
      const rules = manySentenceRules(2000);
      const spacerHeight = () =>
        Number.parseFloat(screen.getByTestId('nl-row-spacer').style.height);
      const { rerender } = renderView({ rules });
      const before = spacerHeight();
      rerender(
        view({
          rules,
          marks: rowMarks({ 'row-1500': { tone: 'warning', title: 'Unreachable', glyph: true } }),
        })
      );
      expect(spacerHeight() - before).toBe(26);
      rerender(view({ rules }));
      expect(spacerHeight()).toBe(before);
    });

    it("counts a selected rule's actions row in the place of every rule after it", () => {
      const rules = manySentenceRules(2000);
      renderView({
        rules,
        edit: editWith(),
        selected: { kind: 'rule', rowId: 'row-1500' },
        onSelect: vi.fn(),
      });
      const plain = sentenceRuleOffsets(rules);
      const withActions = sentenceRuleOffsets(rules, undefined, {
        ...READ_RULE_ROWS,
        actionsRowFor: 'row-1500',
      });
      // 10px into rule 1600 as placed without the actions row, which is above rule 1600's top once it counts.
      const top = (plain[1600] ?? 0) + 10;
      expect(withActions[1600]).toBeGreaterThan(top);
      act(() => scrollTo(top));
      const first = withActions.findIndex((offset) => offset > top) - 1 - SENTENCE_RULE_OVERSCAN;
      expect(mountedRows().map((row) => row.dataset.rowId)).toContain(`row-${first}`);
      expect(mountedRows().map((row) => row.dataset.rowId)).not.toContain(`row-${first - 1}`);
    });

    it('makes the first rule in view, not the first mounted one, the Tab stop while nothing is selected', () => {
      const rules = manySentenceRules(2000);
      renderView({ rules, selected: null, onSelect: vi.fn() });
      act(() => scrollTo(sentenceRuleOffsets(rules)[500] ?? 0));
      expect(mountedRows()[0]?.dataset.rowId).not.toBe('row-500');
      expect(tabbableCards()).toEqual([card('row-500')]);
    });

    it('keeps the mounted rules when the leading spacer appears', () => {
      const rules = manySentenceRules(2000);
      renderView({ rules });
      const before = card('row-15');
      act(() => scrollTo(sentenceRuleOffsets(rules)[12] ?? 0));
      expect(screen.getAllByTestId('nl-row-spacer')).toHaveLength(2);
      expect(card('row-15')).toBe(before);
    });

    it.each([
      [
        'rebuilds its rules on every render',
        (rules: readonly SentenceRule[]) => rules.map((rule) => ({ ...rule })),
        'none',
      ],
      [
        'replaces its rules with as many others',
        (rules: readonly SentenceRule[]) =>
          rules.map((rule) => ({ ...rule, rowId: `new-${rule.rowId}` })),
        'mounted',
      ],
    ])('observes the mounted cards again only for new row ids when a host %s', (_, next, observedAgain) => {
      const observed: Element[] = [];
      vi.stubGlobal(
        'ResizeObserver',
        class {
          observe(target: Element) {
            if (target.matches('li[data-row-id]')) observed.push(target);
          }
          unobserve() {}
          disconnect() {}
        }
      );
      onTestFinished(() => {
        vi.unstubAllGlobals();
      });
      const rules = manySentenceRules(200);
      const onSelect = vi.fn();
      const { rerender } = render(view({ rules, selected: null, onSelect }));
      observed.length = 0;
      for (let count = 0; count < 5; count += 1) {
        rerender(view({ rules: next(rules), selected: null, onSelect }));
      }
      expect(observed).toHaveLength(observedAgain === 'none' ? 0 : mountedRows().length);
      expect(mountedRows().filter((row) => !observed.includes(row))).toEqual(
        observedAgain === 'none' ? mountedRows() : []
      );
    });

    it('observes the mounted cards again only once the window or the rules change', () => {
      const observed: Element[] = [];
      vi.stubGlobal(
        'ResizeObserver',
        class {
          observe(target: Element) {
            if (target.matches('li[data-row-id]')) observed.push(target);
          }
          unobserve() {}
          disconnect() {}
        }
      );
      onTestFinished(() => {
        vi.unstubAllGlobals();
      });
      const rules = manySentenceRules(2000);
      const onSelect = vi.fn();
      const { rerender } = render(view({ rules, selected: null, onSelect }));
      expect(observed).toEqual(mountedRows());
      rerender(view({ rules, selected: { kind: 'rule', rowId: 'row-1' }, onSelect }));
      rerender(
        view({ rules, selected: { kind: 'cell', rowId: 'row-1', columnId: 'decision' }, onSelect })
      );
      expect(observed).toHaveLength(mountedRows().length);
      act(() => scrollTo(sentenceRuleOffsets(rules)[500] ?? 0));
      expect(mountedRows().filter((row) => !observed.includes(row))).toEqual([]);
      const [first] = manySentenceRules(1);
      if (!first) throw new Error('no rule');
      rerender(view({ rules: [...rules, { ...first, rowId: 'added' }], selected: null, onSelect }));
      act(() => scrollTo(sentenceRuleOffsets(rules)[1990] ?? 0));
      expect(observed).toContain(card('added'));
    });

    it('lays the rules out at the heights their cards measure once a line wraps', () => {
      const observers: ResizeObserverCallback[] = [];
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: ResizeObserverCallback) {
            observers.push(callback);
          }
          observe() {}
          unobserve() {}
          disconnect() {}
        }
      );
      const rules = manySentenceRules(2000);
      renderView({ rules });
      const wrapped = card('row-2');
      const estimate = (sentenceRuleOffsets(rules)[3] ?? 0) - (sentenceRuleOffsets(rules)[2] ?? 0);
      Object.defineProperty(wrapped, 'offsetHeight', { value: estimate + 24 });
      act(() => {
        for (const callback of observers) {
          callback([{ target: wrapped } as unknown as ResizeObserverEntry], {} as ResizeObserver);
        }
      });
      act(() => scrollTo(sentenceRuleOffsets(rules)[500] ?? 0));
      const first = Number(mountedRows()[0]?.dataset.rowId?.replace('row-', ''));
      const [leading] = screen.getAllByTestId('nl-row-spacer');
      vi.unstubAllGlobals();
      expect(leading).toHaveStyle({ height: `${(sentenceRuleOffsets(rules)[first] ?? 0) + 24}px` });
    });
  });

  describe('focus and measured heights', () => {
    it('scrolls a focused Add rule back into view when measured rules move it, until the user scrolls', () => {
      const observers: ResizeObserverCallback[] = [];
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: ResizeObserverCallback) {
            observers.push(callback);
          }
          observe() {}
          unobserve() {}
          disconnect() {}
        }
      );
      onTestFinished(() => {
        vi.unstubAllGlobals();
      });
      const rules = manySentenceRules(50);
      renderView({ rules, edit: editWith(), selected: null, onSelect: vi.fn() });
      const addRule = screen.getByRole('button', { name: 'Add rule' });
      const reveal = vi.fn();
      addRule.scrollIntoView = reveal;
      const estimateOf = (index: number) =>
        (sentenceRuleOffsets(rules)[index + 1] ?? 0) - (sentenceRuleOffsets(rules)[index] ?? 0);
      const grow = (rowId: string, index: number, extra: number) => {
        const target = card(rowId);
        Object.defineProperty(target, 'offsetHeight', {
          value: estimateOf(index) + extra,
          configurable: true,
        });
        act(() => {
          for (const callback of observers) {
            callback([{ target } as unknown as ResizeObserverEntry], {} as ResizeObserver);
          }
        });
      };
      fireEvent.keyDown(document.body, { key: 'Tab', shiftKey: true });
      act(() => addRule.focus());
      reveal.mockClear();
      grow('row-1', 1, 24);
      expect(reveal).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
      reveal.mockClear();
      fireEvent.wheel(screen.getByTestId('nl'));
      grow('row-2', 2, 24);
      expect(reveal).not.toHaveBeenCalled();
    });

    it('scrolls a focused Add rule back into view in a shadow root too', () => {
      const observers: ResizeObserverCallback[] = [];
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: ResizeObserverCallback) {
            observers.push(callback);
          }
          observe() {}
          unobserve() {}
          disconnect() {}
        }
      );
      const host = document.body.appendChild(document.createElement('div'));
      onTestFinished(() => {
        vi.unstubAllGlobals();
        host.remove();
      });
      const shadow = host.attachShadow({ mode: 'open' });
      const rules = manySentenceRules(50);
      render(view({ rules, edit: editWith(), selected: null, onSelect: vi.fn() }), {
        container: shadow.appendChild(document.createElement('div')),
      });
      const addRule = [...shadow.querySelectorAll<HTMLElement>('button')].find(
        (button) => button.textContent?.trim() === 'Add rule'
      );
      const grown = shadow.querySelector<HTMLElement>('[data-testid="nl-row-row-1"]');
      if (!addRule || !grown) throw new Error('fixture');
      const reveal = vi.fn();
      addRule.scrollIntoView = reveal;
      fireEvent.keyDown(document.body, { key: 'Tab', shiftKey: true });
      act(() => addRule.focus());
      reveal.mockClear();
      const estimate = (sentenceRuleOffsets(rules)[2] ?? 0) - (sentenceRuleOffsets(rules)[1] ?? 0);
      Object.defineProperty(grown, 'offsetHeight', { value: estimate + 24 });
      act(() => {
        for (const callback of observers) {
          callback([{ target: grown } as unknown as ResizeObserverEntry], {} as ResizeObserver);
        }
      });
      expect(reveal).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
    });

    it('leaves a focus a click moved where it is when measured rules move it', () => {
      const observers: ResizeObserverCallback[] = [];
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: ResizeObserverCallback) {
            observers.push(callback);
          }
          observe() {}
          unobserve() {}
          disconnect() {}
        }
      );
      onTestFinished(() => {
        vi.unstubAllGlobals();
      });
      const rules = manySentenceRules(50);
      renderView({ rules, edit: editWith(), selected: null, onSelect: vi.fn() });
      const addRule = screen.getByRole('button', { name: 'Add rule' });
      const reveal = vi.fn();
      addRule.scrollIntoView = reveal;
      fireEvent.pointerDown(addRule);
      act(() => addRule.focus());
      const target = card('row-1');
      const estimate = (sentenceRuleOffsets(rules)[2] ?? 0) - (sentenceRuleOffsets(rules)[1] ?? 0);
      Object.defineProperty(target, 'offsetHeight', { value: estimate + 24 });
      act(() => {
        for (const callback of observers) {
          callback([{ target } as unknown as ResizeObserverEntry], {} as ResizeObserver);
        }
      });
      expect(reveal).not.toHaveBeenCalled();
    });
  });

  describe('at scale', () => {
    it('clamps each run of one column to its first 20 values and a count outside the clamp, keeping the words after it on the line and in its title', () => {
      const [first] = MULTI_SENTENCE_RULES;
      if (!first) throw new Error('fixture');
      const run = (value: (text: string) => SentenceValueToken, prefix: string, count: number) =>
        valueList(
          value,
          Array.from({ length: count }, (_, index) => `"${prefix}${index + 1}"`)
        );
      renderView({
        rules: [
          {
            ...first,
            lead: [
              'when ',
              COUNTRY,
              ' is one of ',
              ...run(country, 'C', 10_000),
              ' and ',
              CHANNEL,
              ' is one of ',
              ...run(channel, 'K', 21),
              ' and ',
              { columnId: 'age', kind: 'input', text: 'Age' },
              ' is greater than ',
              { columnId: 'age', kind: 'value', index: 0, text: '18' },
            ],
            lines: [],
          },
        ],
      });
      const leadLine = ruleLine('m1', 1);
      expect(leadLine?.querySelectorAll('[data-kind="value"]')).toHaveLength(41);
      expect(leadLine?.textContent).toMatch(
        /"C20"\+9,980 more and Channel is one of "K1", .*"K20"\+1 more and Age is greater than 18$/
      );
      const counts = [...(leadLine?.querySelectorAll<HTMLElement>('[data-more-values]') ?? [])];
      expect(
        counts.map((count) => [
          count.textContent,
          count.parentElement?.parentElement === leadLine,
          count.previousElementSibling?.textContent?.slice(-5),
        ])
      ).toEqual([
        ['+9,980 more', true, '"C20"'],
        ['+1 more', true, '"K20"'],
      ]);
      expect(counts[0]?.title).toMatch(
        /^"C21", "C22", .*"C40"… and Channel is one of "K1", .*"K20" and Age is greater than 18$/
      );
      expect(counts[1]?.title).toBe('"K21" and Age is greater than 18');
      expect(counts[1]?.nextElementSibling?.textContent).toBe(' and Age is greater than 18');
    });

    it('centers its content in the reading column the graph cards share', () => {
      renderView();
      expect(screen.getByTestId('nl-column')).toHaveClass('mx-auto', 'w-full', 'max-w-3xl');
      expect(screen.getByTestId('nl-header').parentElement).toBe(screen.getByTestId('nl-column'));
    });
  });

  describe('band lists', () => {
    it('draws input and output names as medium dark text with no underline', () => {
      const names = () => [
        ...document.querySelectorAll('[data-kind="input"], [data-kind="output"]'),
      ];
      const expectQuiet = () => {
        expect(names().length).toBeGreaterThan(0);
        for (const name of names()) {
          expect(name).toHaveClass('font-medium', 'text-foreground');
          expect(name.className).not.toContain('decoration-wavy');
        }
      };
      const { unmount } = renderView({ selected: null, onSelect: vi.fn(), edit: editWith() });
      expectQuiet();
      unmount();
      renderView();
      expectQuiet();
    });

    it('makes a whole condition the pointer and hover target only while editable, with no underline on its values, and keeps a warning wave', () => {
      const inputIds = MULTI_SENTENCE_COLUMNS.inputs.map((column) => column.id);
      const conditionValues = () =>
        [...document.querySelectorAll('li [data-kind="value"]')].filter((value) =>
          inputIds.includes(value.getAttribute('data-column-id') ?? '')
        );
      const { unmount } = renderView({ selected: null, onSelect: vi.fn(), edit: editWith() });
      const perCell = new Map<string, number>();
      for (const value of conditionValues()) {
        const key = `${value.closest('[data-row-id]')?.getAttribute('data-row-id')}:${value.getAttribute('data-column-id')}`;
        perCell.set(key, (perCell.get(key) ?? 0) + 1);
      }
      expect(Math.max(...perCell.values())).toBeGreaterThan(1);
      expect(conditionValues().length).toBeGreaterThan(0);
      for (const value of conditionValues()) {
        expect(value).toHaveClass('data-[tone=warning]:decoration-wavy');
        expect(value.className).not.toContain('hover:underline');
        expect(value.className).not.toContain('cursor-pointer');
        expect(value.className).not.toContain('hover:bg-background-hover');
        expect(value.closest('[data-condition]')).toHaveClass(
          'group-data-[editable=true]/row:cursor-pointer',
          'in-data-[row-selected=true]:hover:bg-background-hover'
        );
        expect(value.closest('[data-editable="true"]')).not.toBeNull();
      }
      unmount();
      renderView();
      expect(conditionValues().length).toBeGreaterThan(0);
      expect(document.querySelectorAll('[data-editable]')).toHaveLength(0);
    });

    it('draws an outcome value as bold link-coloured text with no pill', () => {
      renderView();
      const outputIds = MULTI_SENTENCE_COLUMNS.outputs.map((column) => column.id);
      const outcomes = [...document.querySelectorAll('[data-kind="value"]')].filter((value) =>
        outputIds.includes(value.getAttribute('data-column-id') ?? '')
      );
      const filled = outcomes.filter((value) => !value.classList.contains('border-dashed'));
      expect(filled.length).toBeGreaterThan(0);
      for (const value of filled) {
        expect(value).toHaveClass('font-semibold', 'text-foreground-link');
        expect(value.className).not.toMatch(/(^|\s)border(\s|$)/);
      }
      expect(valueChip('m2', 'reason')).toHaveClass('border-dashed');
    });

    it("shows each rule's number in a square in its row, always", () => {
      renderView({ numbered: true, edit: editWith(), selected: null, onSelect: vi.fn() });
      const number = card('m3').firstElementChild?.firstElementChild;
      expect(number).toHaveTextContent(/^3$/);
      expect(number).toHaveClass(
        'h-[var(--sentence-line)]',
        'min-w-[var(--sentence-number-slot,1.5rem)]',
        'rounded',
        'tabular-nums'
      );
      expect(number?.className).not.toContain('opacity-0');
      expect(number?.className).not.toContain('absolute');
      expect(document.querySelector('.lucide-grip-vertical, [data-grip]')).toBeNull();
    });

    it('adds no side margin to its scroll frame for the rule numbers', () => {
      renderView({ rules: manySentenceRules(300), numbered: true });
      const frame = screen.getByTestId('nl');
      expect(frame.style.getPropertyValue('--sentence-number-digits')).toBe('');
      expect(frame.className).not.toContain('sentence-number-digits');
    });

    it('draws no number square without numbering, starting the line under the row at its text', () => {
      renderView({ numbered: false });
      expect(card('m3').firstElementChild?.firstElementChild).not.toHaveClass(
        'min-w-[var(--sentence-number-slot,1.5rem)]'
      );
      expect(card('m3')).toHaveAttribute('data-number-slot', 'none');
      expect(card('m3')).toHaveClass('data-[number-slot=none]:after:start-2');
    });

    it('starts the line under a numbered row after its number slot, as wide as the most digits', () => {
      const { unmount } = renderView({ numbered: true });
      expect(card('m3')).not.toHaveAttribute('data-number-slot');
      expect(card('m3').parentElement?.style.getPropertyValue('--sentence-number-slot')).toBe('');
      unmount();
      renderView({ rules: manySentenceRules(120), numbered: true });
      expect(
        document
          .querySelector('[data-row-id]')
          ?.parentElement?.style.getPropertyValue('--sentence-number-slot')
      ).toBe('2rem');
    });

    it('lines the rule cards up with the band captions, the graph card owning the side margin', () => {
      renderView({ numbered: true });
      expect(screen.getByTestId('nl-bands')).toHaveClass('px-[var(--sentence-gutter,0.875rem)]');
      expect(card('m3').parentElement).toHaveClass('px-[var(--sentence-gutter,0.875rem)]');
    });

    it('draws band column chips 24px tall in extra-small text', () => {
      renderView();
      const [chip] = within(screen.getByRole('list', { name: 'Inputs' })).getAllByRole('listitem');
      expect(chip).toHaveClass('h-6', 'text-xs');
    });

    it('labels each band in sentence case from its string, not from CSS', () => {
      renderView();
      const captions = [...document.querySelectorAll('[data-band-id] > span[aria-hidden]')];
      expect(captions.map((caption) => caption.textContent)).toEqual(['Inputs', 'Outputs']);
      for (const caption of captions) expect(caption).not.toHaveClass('uppercase');
    });

    it('puts the band "+" right after the last chip', () => {
      const props = textPropsOf({
        rules: MULTI_SENTENCE_RULES,
        ...MULTI_SENTENCE_COLUMNS,
        hitPolicy: MULTI_SENTENCE_POLICY,
        ariaLabel: 'Rules',
        dataTestId: 'nl',
        edit: editWith(),
      });
      if (props.mode.kind !== 'edit') throw new Error('expected edit mode');
      render(
        <DecisionText name="Discount" {...props} mode={{ ...props.mode, onAddColumn: vi.fn() }} />
      );
      const list = screen.getByRole('list', { name: 'Inputs' });
      const add = list.querySelector('li[data-band-add]');
      const lastChip = [...list.querySelectorAll('li[data-column-id], li[data-band-more-item]')].at(
        -1
      );
      expect(add).not.toBeNull();
      expect(lastChip?.nextElementSibling).toBe(add);
      expect(add).not.toHaveClass('ml-auto');
    });

    it('draws each chip glyph in a tinted square', () => {
      renderView();
      const slots = document.querySelectorAll('[data-icon-slot]');
      expect(slots.length).toBeGreaterThan(0);
      for (const slot of slots) {
        expect(slot).toHaveClass('rounded', 'size-[18px]');
        expect(slot.className).toContain('color-mix(in_srgb,var(--color-primary)_10%');
      }
    });

    it('draws the page behind the rules white', () => {
      renderView();
      expect(screen.getByTestId('nl')).toHaveClass('bg-background');
      expect(screen.getByTestId('nl')).not.toHaveClass('bg-background-secondary');
    });

    it('paints the number square only behind a number, keeping the slot for an unnumbered grip', () => {
      const editable = {
        edit: editWith({ onMoveRule: vi.fn() }),
        selected: null,
        onSelect: vi.fn(),
      };
      const { unmount } = renderView({ numbered: true, ...editable });
      const numbered = card('m1').querySelector('[data-numbered]');
      expect(numbered?.textContent).toContain('1');
      unmount();
      renderView(editable);
      const grip = card('m1').querySelector('[data-rule-action="drag"]');
      expect(grip?.parentElement).not.toHaveAttribute('data-numbered');
    });

    it('clears the selection on a press outside the view, not in it, a menu or a keeping control', () => {
      const onSelect = vi.fn();
      renderView({ selected: { kind: 'rule', rowId: 'm1' }, onSelect });
      const outside = (element: Element) => {
        document.body.append(element);
        fireEvent.pointerDown(element);
        element.remove();
      };
      fireEvent.pointerDown(card('m2'));
      const menu = document.createElement('div');
      menu.setAttribute('role', 'menu');
      outside(menu);
      const confirmation = document.createElement('div');
      confirmation.setAttribute('role', 'alertdialog');
      outside(confirmation);
      const keeper = document.createElement('button');
      keeper.setAttribute('data-keep-rule-selection', '');
      outside(keeper);
      expect(onSelect).not.toHaveBeenCalledWith(null);
      outside(document.createElement('div'));
      expect(onSelect).toHaveBeenCalledWith(null);
    });

    it('keeps the selection on a press inside the view when the view sits in a shadow root', () => {
      const host = document.body.appendChild(document.createElement('div'));
      onTestFinished(() => host.remove());
      const shadow = host.attachShadow({ mode: 'open' });
      const onSelect = vi.fn();
      render(view({ selected: { kind: 'rule', rowId: 'm1' }, onSelect }), {
        container: shadow.appendChild(document.createElement('div')),
      });
      const rule = shadow.querySelector('[data-testid="nl-row-m2"]');
      if (!rule) throw new Error('no rule m2 in the shadow root');
      // A browser shows a document listener the shadow host as the target and keeps the inner path in composedPath; happy-dom does not retarget.
      const path: EventTarget[] = [];
      for (
        let node: Node | null = rule;
        node;
        node = node instanceof ShadowRoot ? node.host : node.parentNode
      ) {
        path.push(node);
      }
      const press = new PointerEvent('pointerdown', { bubbles: true, composed: true });
      Object.defineProperty(press, 'composedPath', { value: () => [...path, window] });
      host.dispatchEvent(press);
      expect(onSelect).not.toHaveBeenCalledWith(null);
      fireEvent.pointerDown(document.body);
      expect(onSelect).toHaveBeenCalledWith(null);
    });

    it('clears the selection on a press outside the view in a dialog that holds the view', () => {
      const dialog = document.body.appendChild(document.createElement('div'));
      dialog.setAttribute('role', 'dialog');
      onTestFinished(() => dialog.remove());
      const onSelect = vi.fn();
      render(view({ selected: { kind: 'rule', rowId: 'm1' }, onSelect }), {
        container: dialog.appendChild(document.createElement('div')),
      });
      fireEvent.pointerDown(dialog.appendChild(document.createElement('p')));
      expect(onSelect).toHaveBeenCalledWith(null);
    });

    it('keeps the selection on a press on a scrollbar at the left of the view', () => {
      const onSelect = vi.fn();
      renderView({ selected: { kind: 'rule', rowId: 'm1' }, onSelect });
      const frame = screen.getByTestId('nl');
      Object.defineProperty(frame, 'clientLeft', { value: 15 });
      Object.defineProperty(frame, 'clientWidth', { value: 300 });
      Object.defineProperty(frame, 'clientHeight', { value: 300 });
      fireEvent.pointerDown(frame, { clientX: 5, clientY: 100 });
      expect(onSelect).not.toHaveBeenCalledWith(null);
      fireEvent.pointerDown(frame, { clientX: 100, clientY: 100 });
      expect(onSelect).toHaveBeenCalledWith(null);
    });

    it("clears the selection on a press in the view's frame around its card", () => {
      const onSelect = vi.fn();
      renderView({ selected: { kind: 'rule', rowId: 'm1' }, onSelect });
      fireEvent.pointerDown(screen.getByTestId('nl'));
      expect(onSelect).toHaveBeenCalledWith(null);
    });

    it('clears the selection on a press outside the view in the document that holds it, as in an iframe', () => {
      const ownDocument = document.implementation.createHTMLDocument('frame');
      const onSelect = vi.fn();
      const host = ownDocument.createElement('div');
      ownDocument.body.append(host);
      const { unmount } = render(view({ selected: { kind: 'rule', rowId: 'm1' }, onSelect }), {
        container: host,
      });
      const outside = ownDocument.createElement('div');
      ownDocument.body.append(outside);
      act(() => {
        outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
      });
      expect(onSelect).toHaveBeenLastCalledWith(null);
      unmount();
    });

    it('does not clear an empty selection on a press outside the view', () => {
      const onSelect = vi.fn();
      renderView({ selected: null, onSelect });
      fireEvent.pointerDown(document.body);
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('ends the rules with a gap only when no Add rule footer follows them', () => {
      const { unmount } = renderView();
      const end = document.querySelector('[data-rule-list-end]');
      expect(end).toHaveClass('h-2');
      expect(document.querySelector('[data-add-rule]')).toBeNull();
      unmount();
      renderView({ selected: null, onSelect: vi.fn(), edit: editWith(), onAddRule: vi.fn() });
      expect(document.querySelector('[data-add-rule]')).toHaveClass('pt-2', 'pb-4');
      expect(document.querySelector('[data-rule-list-end]')).toBeNull();
    });

    it('shows Add rule as grey text', () => {
      renderView({ selected: null, onSelect: vi.fn(), edit: editWith(), onAddRule: vi.fn() });
      const add = screen.getByRole('button', { name: 'Add rule' });
      expect(add).toHaveClass('w-fit', 'text-foreground-de-emp');
      expect(add).not.toHaveClass('text-primary');
    });

    it('thickens the underline of a selected value chip', () => {
      renderView({ selected: null, onSelect: vi.fn(), edit: editWith() });
      expect(document.querySelector('[data-stop][data-kind="value"]')).toHaveClass(
        'data-[selected=true]:decoration-2'
      );
    });

    it('truncates a column name too long for the band inside its pill, keeping the full name as its title', () => {
      const name = 'x'.repeat(300);
      renderView({ inputs: [{ id: 'long', name, type: 'text' }], outputs: [], rules: [] });
      const pill = within(screen.getByRole('list', { name: 'Inputs' })).getByRole('listitem');
      expect(pill).toHaveClass('min-w-0', 'max-w-full');
      expect(within(pill).getByTitle(name)).toHaveClass('min-w-0', 'truncate');
    });

    it('keeps 50 band columns on one row with no scroll of their own, each band\'s "+N more" its only tab stop', async () => {
      renderView({ ...manyColumns(50) });
      const inputs = screen.getByRole('list', { name: 'Inputs' });
      expect(inputs).toHaveClass('flex-nowrap');
      expect(inputs).not.toHaveClass('flex-wrap');
      expect(inputs).not.toHaveClass('overflow-x-auto');
      expect(inputs).not.toHaveAttribute('tabindex');
      const user = userEvent.setup();
      await user.tab();
      expect(document.activeElement).toBe(screen.getByTestId('nl'));
      await user.tab();
      expect(document.activeElement).toBe(within(inputs).getByRole('button', { name: '+47 more' }));
    });
  });

  describe('selection', () => {
    it('selects a value token by its cell, paints every value of it and focuses the first', () => {
      const { onSelect } = renderSelectable();
      const [first, second] = card('r2').querySelectorAll<HTMLElement>(
        '[data-kind="value"][data-column-id="age"]'
      );
      if (!first || !second) throw new Error('age values');
      fireEvent.click(second, { shiftKey: true });
      expect(onSelect.mock.calls).toEqual([[{ kind: 'cell', rowId: 'r2', columnId: 'age' }]]);
      expect(document.activeElement).toBe(first);
      expect([first, second].map((chip) => chip.dataset.selected)).toEqual(['true', 'true']);
      expect(valueChip('r2', 'income')).not.toHaveAttribute('data-selected');
    });

    it('selects the rule from an output name, a connecting word or the row number', () => {
      const { onSelect } = renderSelectable({ numbered: true });
      const heading = card('r2').querySelector('[data-kind="output"]');
      const word = within(card('r1')).getByText('when');
      const number = within(card('r3')).getByText('3');
      if (!heading) throw new Error('heading name');
      for (const target of [heading, word, number]) fireEvent.click(target);
      expect(onSelect.mock.calls).toEqual([
        [{ kind: 'rule', rowId: 'r2' }],
        [{ kind: 'rule', rowId: 'r1' }],
        [{ kind: 'rule', rowId: 'r3' }],
      ]);
      expect(focusedStop()).toBe('r3');
    });

    it('selects nothing from the header or a band column', () => {
      const { onSelect } = renderSelectable();
      fireEvent.click(screen.getByTestId('nl-header'));
      fireEvent.click(within(screen.getByTestId('nl-bands')).getByText('income'));
      expect(onSelect).not.toHaveBeenCalled();
    });

    it("selects the clamped run's cell when its count is clicked", () => {
      const { onSelect } = renderSelectable({ rules: [longValueListRule(10_000)] });
      const more = card('long-list').querySelector<HTMLElement>('[data-more-values]');
      if (!more) throw new Error('count');
      fireEvent.click(more);
      expect(onSelect.mock.calls).toEqual([
        [{ kind: 'cell', rowId: 'long-list', columnId: 'country' }],
      ]);
      expect(focusedStop()).toBe('long-list:country');
      expect(more).toHaveAttribute('data-selected', 'true');
      expect(more).not.toHaveAttribute('tabindex');
    });

    it("paints the host's selection and tab-stops its rule's stops, without taking focus", () => {
      renderSelectable({ initial: { kind: 'cell', rowId: 'r2', columnId: 'age' } });
      expect(tabbableCards()).toEqual([]);
      expect(innerTabStops('r2')).toContain(valueChip('r2', 'age'));
      expect(innerTabStops('r1')).toEqual([]);
      expect(innerTabStops('r3')).toEqual([]);
      expect(document.activeElement).toBe(document.body);
    });

    it.each<[string, SentenceSelection, string | null]>([
      ['a rule', { kind: 'rule', rowId: 'r2' }, 'r2'],
      [
        'a cell its row has no token for, as its rule',
        { kind: 'cell', rowId: 'r3', columnId: 'income' },
        'r3',
      ],
      ['a row that is gone, as nothing', { kind: 'rule', rowId: 'gone' }, null],
    ])("paints the selection of %s, and tab-stops only its rule, else the first, and that rule's stops", (_, initial, rowId) => {
      renderSelectable({ initial });
      const rows = rowId === null ? [] : [card(rowId)];
      expect(tabbableCards()).toEqual(rowId === null ? [card('r1')] : rows);
      for (const other of ['r1', 'r2', 'r3'].filter((candidate) => candidate !== rowId)) {
        expect(innerTabStops(other)).toEqual([]);
      }
      expect([...document.querySelectorAll('[data-selected]')]).toEqual(
        rows.map((row) => row.firstElementChild)
      );
    });

    it('follows a selection the host changes', () => {
      const onSelect = vi.fn();
      const { rerender } = render(
        view({ rules: GRID_SENTENCE_RULES, selected: { kind: 'rule', rowId: 'r1' }, onSelect })
      );
      rerender(
        view({
          rules: GRID_SENTENCE_RULES,
          selected: { kind: 'cell', rowId: 'r3', columnId: 'risk' },
          onSelect,
        })
      );
      expect(innerTabStops('r1')).toEqual([]);
      expect(valueChip('r3', 'risk')).toHaveAttribute('tabindex', '0');
    });

    it('names each cell stop by its column, values and row, as a group that Enter and Space leave to the host', () => {
      const onKeyDown = vi.fn();
      renderSelectable({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' } satisfies SentenceSelection,
        containerProps: { onKeyDown },
      });
      expect(valueChip('r2', 'age')).toHaveAttribute('role', 'group');
      expect(valueChip('r2', 'age')).toHaveAccessibleName('age 25 and 60, rule 2');
      expect(screen.queryAllByRole('button')).toEqual([]);
      act(() => valueChip('r2', 'age').focus());
      expect([press('Enter'), press(' ')]).toEqual([true, true]);
      expect(onKeyDown.mock.calls.map(([event]) => event.key)).toEqual(['Enter', ' ']);
      expect(card('r2')).toHaveAccessibleName(
        'risk is "standard" when age is between 25 and 60 and income is greater than 40000'
      );
    });

    it('names each cell stop of an editable view as a button that Enter and Space start editing', () => {
      const { onStartEdit } = renderEditing({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' },
      });
      expect(valueChip('r2', 'age')).toHaveAttribute('role', 'button');
      expect(valueChip('r2', 'age')).toHaveAccessibleName('age 25 and 60, rule 2');
      expect(
        screen
          .getAllByRole('button')
          .flatMap((button) => (button.dataset.stop === '' ? [button.textContent] : []))
      ).toEqual(['"high"', '25', '40000', '"standard"', '25', '40000', '"review"', '60']);
      act(() => valueChip('r2', 'age').focus());
      expect(press(' ')).toBe(false);
      expect(onStartEdit.mock.calls).toEqual([[r2Age(0)]]);
    });

    it('names an empty value by its word, never by the dash it shows', () => {
      const edit = editWith({ editing: { rowId: 'm2', columnId: 'reason', index: 0 } });
      render(
        view({
          selected: { kind: 'cell', rowId: 'm2', columnId: 'reason' },
          onSelect: vi.fn(),
          edit,
        })
      );
      expect(valueChip('m2', 'reason')).toHaveTextContent('Set a value');
      expect(valueChip('m2', 'reason')).toHaveAccessibleName('Reason Set a value, rule 2');
      expect(editor()).toHaveAccessibleName('Reason empty, rule 2');
    });

    it('re-renders only the rules a selection leaves and enters', () => {
      const i18n = setupI18n({
        locale: 'en',
        messages: { en: { 'decision-text.cell': '{cell}, rule {position}' } },
      });
      const translate = vi.spyOn(i18n, 't');
      render(
        <I18nProvider i18n={i18n}>
          <Selectable rules={manySentenceRules(2000)} initial={{ kind: 'rule', rowId: 'row-0' }} />
        </I18nProvider>
      );
      act(() => card('row-0').focus());
      translate.mockClear();
      press('ArrowDown');
      const cellPosition = (descriptor: unknown): unknown[] =>
        descriptor instanceof Object &&
        'id' in descriptor &&
        descriptor.id === 'decision-text.cell' &&
        'values' in descriptor &&
        descriptor.values instanceof Object &&
        'position' in descriptor.values
          ? [descriptor.values.position]
          : [];
      const positions = translate.mock.calls.flatMap((args: readonly unknown[]) =>
        cellPosition(args[0])
      );
      expect(positions).toEqual([1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2]);
    });

    it('names a clamped cell by the values it shows and its count', () => {
      renderSelectable({ rules: [longValueListRule(10_000)] });
      const shown = Array.from({ length: 20 }, (_, index) => `"Country ${index + 1}"`).join(', ');
      expect(valueChip('long-list', 'country')).toHaveAccessibleName(
        `Country ${shown} +9,980 more, rule 1`
      );
    });

    it.each<[string, SentenceSelection, string]>([
      ['rule', { kind: 'rule', rowId: 'r2' }, 'LI'],
      ['cell', { kind: 'cell', rowId: 'r2', columnId: 'age' }, 'SPAN'],
    ])('marks the selected %s alone as current, without axe violations', async (_, initial, tag) => {
      const { container } = renderSelectable({ initial });
      const current = [...container.querySelectorAll('[aria-current]')];
      expect(
        current.map((element) => [element.tagName, element.getAttribute('aria-current')])
      ).toEqual([[tag, 'true']]);
      expect(current[0]).toBe(
        initial.kind === 'rule' ? card('r2') : valueChip('r2', initial.columnId)
      );
      expect(await axe(container)).toHaveNoViolations();
    });

    it('has no axe violations with a cell selected', async () => {
      const { container } = renderSelectable({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' },
      });
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('keyboard', () => {
    const startAt = (initial: SentenceSelection) => {
      const rendered = renderSelectable({ initial });
      act(() =>
        (initial.kind === 'cell'
          ? valueChip(initial.rowId, initial.columnId)
          : card(initial.rowId)
        ).focus()
      );
      return rendered;
    };

    it.each<['ltr' | 'rtl', string, string]>([
      ['ltr', 'ArrowRight', 'ArrowLeft'],
      ['rtl', 'ArrowLeft', 'ArrowRight'],
    ])('steps through the stops of a %s row in reading order, clamped', (direction, on, back) => {
      const { onSelect } = renderSelectable({
        initial: { kind: 'rule', rowId: 'r1' } satisfies SentenceSelection,
        containerProps: { style: { direction } },
      });
      act(() => card('r1').focus());
      expect(walk(on, on, on, on, back)).toEqual([
        'r1:risk',
        'r1:age',
        'r1:income',
        'r1:income',
        'r1:age',
      ]);
      expect(onSelect.mock.calls.map(([selection]) => selection.columnId)).toEqual([
        'risk',
        'age',
        'income',
        'age',
      ]);
    });

    it('keeps the column a click lands on, not the one ↓ kept before it', () => {
      startAt({ kind: 'cell', rowId: 'r1', columnId: 'income' });
      expect(walk('ArrowDown', 'ArrowDown')).toEqual(['r2:income', 'r3']);
      fireEvent.click(valueChip('r1', 'age'), { detail: 1 });
      expect(focusedStop()).toBe('r1:age');
      expect(walk('ArrowDown', 'ArrowDown', 'ArrowUp')).toEqual(['r2:age', 'r3:age', 'r2:age']);
    });

    it('starts a new run of ↑ and ↓ from a click on the rule ↓ landed on', () => {
      startAt({ kind: 'cell', rowId: 'r1', columnId: 'income' });
      expect(walk('ArrowDown', 'ArrowDown')).toEqual(['r2:income', 'r3']);
      fireEvent.click(card('r3'), { detail: 1 });
      expect(focusedStop()).toBe('r3');
      expect(walk('ArrowUp')).toEqual(['r2']);
    });

    it('starts a new run of ↑ and ↓ from a click on a cell and then back on the rule ↓ landed on', () => {
      startAt({ kind: 'cell', rowId: 'r1', columnId: 'income' });
      expect(walk('ArrowDown', 'ArrowDown')).toEqual(['r2:income', 'r3']);
      fireEvent.click(valueChip('r3', 'age'), { detail: 1 });
      fireEvent.click(card('r3'), { detail: 1 });
      expect(walk('ArrowUp')).toEqual(['r2']);
    });

    it('starts a new run of ↑ and ↓ from a host select that leaves and returns to the rule ↓ landed on', () => {
      let hostSelect: (selection: SentenceSelection | null) => void = () => {};
      const Host = () => {
        const [selected, setSelected] = useState<SentenceSelection | null>({
          kind: 'cell',
          rowId: 'r1',
          columnId: 'income',
        });
        hostSelect = setSelected;
        return view({
          rules: GRID_SENTENCE_RULES,
          ...GRID_SENTENCE_COLUMNS,
          hitPolicy: GRID_SENTENCE_POLICY,
          selected,
          onSelect: setSelected,
        });
      };
      render(<Host />);
      act(() => valueChip('r1', 'income').focus());
      expect(walk('ArrowDown', 'ArrowDown')).toEqual(['r2:income', 'r3']);
      act(() => hostSelect({ kind: 'rule', rowId: 'r1' }));
      act(() => hostSelect({ kind: 'rule', rowId: 'r3' }));
      act(() => card('r3').focus());
      expect(walk('ArrowUp')).toEqual(['r2']);
    });

    it('starts a new run of ↑ and ↓ after Escape, from the rule a key enters on', () => {
      const [r1, r2, r3] = GRID_SENTENCE_RULES;
      if (!r1 || !r2 || !r3) throw new Error('no grid rules');
      renderSelectable({
        rules: [r3, r1, r2],
        initial: { kind: 'cell', rowId: 'r1', columnId: 'income' },
      });
      act(() => valueChip('r1', 'income').focus());
      expect(walk('ArrowUp', 'Escape', 'ArrowDown', 'ArrowDown')).toEqual(['r3', 'nl', 'r3', 'r1']);
    });

    it('moves a row with ↓ and ↑, keeping the column across a row without it', () => {
      startAt({ kind: 'cell', rowId: 'r1', columnId: 'income' });
      expect(walk('ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp')).toEqual([
        'r2:income',
        'r3',
        'r3',
        'r2:income',
        'r1:income',
      ]);
      const [r1, r2, r3] = GRID_SENTENCE_RULES;
      if (!r1 || !r2 || !r3) throw new Error('no grid rules');
      cleanup();
      const { onSelect } = renderSelectable({
        rules: [r1, r3, r2],
        initial: { kind: 'cell', rowId: 'r1', columnId: 'income' } satisfies SentenceSelection,
      });
      act(() => valueChip('r1', 'income').focus());
      expect(walk('ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowUp')).toEqual([
        'r3',
        'r2:income',
        'r2:age',
        'r3:age',
        'r1:age',
      ]);
      expect(onSelect).toHaveBeenCalledTimes(5);
    });

    it.each<[string, KeyboardEventInit, SentenceSelection, string]>([
      ['ArrowDown', { metaKey: true }, { kind: 'cell', rowId: 'r1', columnId: 'age' }, 'r3:age'],
      ['ArrowUp', { ctrlKey: true }, { kind: 'cell', rowId: 'r3', columnId: 'age' }, 'r1:age'],
      ['End', {}, { kind: 'cell', rowId: 'r2', columnId: 'age' }, 'r2:income'],
      ['Home', {}, { kind: 'cell', rowId: 'r2', columnId: 'age' }, 'r2'],
      ['ArrowRight', { ctrlKey: true }, { kind: 'rule', rowId: 'r2' }, 'r2:income'],
      ['ArrowLeft', { metaKey: true }, { kind: 'cell', rowId: 'r2', columnId: 'income' }, 'r2'],
      ['End', { ctrlKey: true }, { kind: 'cell', rowId: 'r2', columnId: 'age' }, 'r3:age'],
      ['Home', { metaKey: true }, { kind: 'cell', rowId: 'r2', columnId: 'age' }, 'r1'],
    ])('moves with %s %o from %o to %s', (key, init, from, stop) => {
      startAt(from);
      press(key, init);
      expect(focusedStop()).toBe(stop);
    });

    it('leaves Tab and Shift+Tab on a stop to the browser, selecting nothing', () => {
      const { onSelect } = startAt({ kind: 'cell', rowId: 'r3', columnId: 'risk' });
      expect([
        press('Tab'),
        press('Tab', { shiftKey: true }),
        press('Tab', { altKey: true }),
      ]).toEqual([true, true, true]);
      expect(focusedStop()).toBe('r3:risk');
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('clears with Escape and returns focus to the view, claiming it only when something was selected', () => {
      const { onSelect } = startAt({ kind: 'cell', rowId: 'r2', columnId: 'age' });
      expect(press('Escape')).toBe(false);
      expect(onSelect.mock.calls).toEqual([[null]]);
      expect(document.activeElement).toBe(screen.getByTestId('nl'));
      expect(press('Escape')).toBe(true);
      expect(onSelect).toHaveBeenCalledTimes(1);
    });

    it('selects the first visible rule on the first arrow, Home or End with nothing selected', () => {
      const rules = manySentenceRules(2000);
      const { onSelect } = renderSelectable({ rules });
      act(() => scrollTo(sentenceRuleOffsets(rules)[500] ?? 0));
      act(() => screen.getByTestId('nl').focus());
      expect(press('End')).toBe(false);
      expect(onSelect.mock.calls).toEqual([[{ kind: 'rule', rowId: 'row-500' }]]);
      expect(focusedStop()).toBe('row-500');
    });

    it.each<[string, SentenceSelection | null, string[]]>([
      ['nothing', null, ['Tab', 'Escape', 'a', 'PageDown', ' ']],
      [
        'a cell',
        { kind: 'cell', rowId: 'r2', columnId: 'age' },
        ['PageUp', 'PageDown', ' ', 'Enter', 'F2', 'a'],
      ],
    ])('leaves keys it has no move for alone with %s selected', (_, initial, keys) => {
      const { onSelect } = renderSelectable({ initial });
      act(() => screen.getByTestId('nl').focus());
      expect(keys.map((key) => press(key))).toEqual(keys.map(() => true));
      expect(press('a', { metaKey: true })).toBe(true);
      expect(onSelect).not.toHaveBeenCalled();
    });

    const aroundView = () => {
      const before = document.body.insertBefore(
        document.createElement('button'),
        document.body.firstChild
      );
      const after = document.body.appendChild(document.createElement('button'));
      onTestFinished(() => {
        before.remove();
        after.remove();
      });
      return { before, after };
    };
    const tabs = async (count: number, shift = false) => {
      const user = userEvent.setup();
      const focused: (Element | null)[] = [];
      for (const _ of Array.from({ length: count })) {
        await user.tab({ shift });
        focused.push(document.activeElement);
      }
      return focused;
    };

    it('lands Tab into the view on the selected rule, then tabs through its stops and out of the view', async () => {
      renderSelectable({ initial: { kind: 'rule', rowId: 'r1' }, ...NO_COLUMNS });
      const { before, after } = aroundView();
      act(() => before.focus());
      expect(await tabs(1)).toEqual([card('r1')]);
      const stops = innerTabStops('r1');
      expect(stops.length).toBeGreaterThan(0);
      expect(await tabs(stops.length)).toEqual(stops);
      expect(await tabs(1)).toEqual([after]);
      expect(await tabs(1, true)).toEqual([stops.at(-1)]);
    });

    it('tabs onto the first rule with nothing selected and selects it, then the arrow keys move on from it', async () => {
      const { onSelect } = renderSelectable({ ...NO_COLUMNS });
      const { before } = aroundView();
      act(() => before.focus());
      expect(await tabs(1)).toEqual([card('r1')]);
      expect(onSelect.mock.calls).toEqual([[{ kind: 'rule', rowId: 'r1' }]]);
      fireEvent.keyDown(card('r1'), { key: 'ArrowDown' });
      expect(onSelect).toHaveBeenLastCalledWith({ kind: 'rule', rowId: 'r2' });
    });

    it('selects and focuses the last rule with Shift+Tab from after the view while nothing is selected', async () => {
      const { onSelect } = renderSelectable({ ...NO_COLUMNS });
      const { after } = aroundView();
      act(() => after.focus());
      await tabs(1, true);
      expect(onSelect.mock.calls).toEqual([[{ kind: 'rule', rowId: 'r3' }]]);
      expect(document.activeElement).toBe(card('r3'));
    });

    it('brings the last rule of a long, scrolled list in with Shift+Tab from after the view', async () => {
      const rules = manySentenceRules(2000);
      const { onSelect } = renderSelectable({ rules, ...NO_COLUMNS });
      act(() => scrollTo(sentenceRuleOffsets(rules)[500] ?? 0));
      const { after } = aroundView();
      act(() => after.focus());
      await tabs(1, true);
      expect(onSelect.mock.calls).toEqual([[{ kind: 'rule', rowId: 'row-1999' }]]);
      expect(document.activeElement).toBe(card('row-1999'));
    });

    it('selects the rule Tab lands on when the view renders in another document', () => {
      // A document with no window: user-event's focus patch cannot dispatch there, so focus arrives as a raw focusin.
      const page = document.implementation.createHTMLDocument('host');
      const focus = vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(() => {});
      onTestFinished(() => focus.mockRestore());
      const onSelect = vi.fn();
      const { unmount } = render(<Selectable onSelect={onSelect} {...NO_COLUMNS} />, {
        container: page.body.appendChild(page.createElement('div')),
      });
      onTestFinished(unmount);
      const entry = page.querySelector<HTMLElement>('li[data-row-id][tabindex="0"]');
      if (!entry) throw new Error('fixture');
      page.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
      act(() => {
        entry.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      });
      expect(onSelect).toHaveBeenLastCalledWith({ kind: 'rule', rowId: entry.dataset.rowId });
    });

    it('selects the cell Tab lands on, so the arrow keys move on from it', async () => {
      const { onSelect } = renderSelectable({ initial: { kind: 'rule', rowId: 'r2' } });
      const age = valueChip('r2', 'age');
      act(() => card('r2').focus());
      while (document.activeElement !== age) await tabs(1);
      expect(onSelect).toHaveBeenLastCalledWith({ kind: 'cell', rowId: 'r2', columnId: 'age' });
      expect(focusedStop()).toBe('r2:age');
    });

    it('shows the decision name as text with no collapse control when the host offers no action on it', () => {
      renderSelectable({ initial: { kind: 'rule', rowId: 'r2' }, ...NO_COLUMNS });
      expect(screen.queryByTestId('nl-toggle')).toBeNull();
      expect(within(screen.getByTestId('nl-header')).queryByRole('button')).toBeNull();
      expect(screen.getByTestId('nl-name')).toHaveTextContent('Discount');
      expect(card('r2')).toBeInTheDocument();
    });

    it('leaves focus on the view a pointer gives it with a stop selected', () => {
      const { onSelect } = renderSelectable({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' },
      });
      const view = screen.getByTestId('nl');
      const card = screen.getByTestId('nl-column');
      fireEvent.pointerDown(card);
      act(() => view.focus());
      fireEvent.pointerUp(card);
      expect(document.activeElement).toBe(view);
      act(() => valueChip('r2', 'age').focus());
      act(() => view.focus());
      expect(document.activeElement).toBe(view);
      expect(onSelect).not.toHaveBeenCalled();
    });

    it.each([
      ['a mouse click', ['pointerdown', 'mousedown', 'focus', 'pointerup', 'mouseup', 'click']],
      ['a touch tap', ['pointerdown', 'pointerup', 'mousedown', 'focus', 'mouseup', 'click']],
    ] as const)('leaves focus on the view %s on its header gives it with a stop selected', (_, order) => {
      const { onSelect } = renderSelectable({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' },
      });
      const view = screen.getByTestId('nl');
      const header = screen.getByTestId('nl-header');
      const fire = {
        pointerdown: () => fireEvent.pointerDown(header),
        pointerup: () => fireEvent.pointerUp(header),
        mousedown: () => fireEvent.mouseDown(header),
        focus: () => act(() => view.focus()),
        mouseup: () => fireEvent.mouseUp(header),
        click: () => fireEvent.click(header),
      };
      for (const step of order) fire[step]();
      expect(document.activeElement).toBe(view);
      expect(onSelect).not.toHaveBeenCalled();
    });

    it.each<[string, (view: HTMLElement, header: HTMLElement) => void]>([
      [
        'a click on its header that moves no focus',
        (_, header) => {
          fireEvent.pointerDown(header);
          fireEvent.pointerUp(header);
          fireEvent.click(header);
        },
      ],
      [
        'a press on its header released outside the view',
        (view, header) => {
          fireEvent.pointerDown(header);
          act(() => view.focus());
          fireEvent.pointerUp(document.body);
          fireEvent.click(document.body);
        },
      ],
      [
        'a touch on its header the browser cancels to scroll',
        (_, header) => {
          fireEvent.pointerDown(header);
          fireEvent.pointerCancel(header);
        },
      ],
      [
        'a touch held on its header that no click follows',
        (_, header) => {
          fireEvent.pointerDown(header, { pointerType: 'touch' });
          fireEvent.pointerUp(header, { pointerType: 'touch' });
        },
      ],
    ])('lands Tab into the view on the selected stop after %s', async (_, gesture) => {
      const { onSelect } = renderSelectable({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' },
      });
      const { before } = aroundView();
      gesture(screen.getByTestId('nl'), screen.getByTestId('nl-header'));
      act(() => before.focus());
      await tabs(1);
      expect(focusedStop()).toBe('r2:age');
      expect(onSelect).not.toHaveBeenCalled();
    });

    it.each<[string, (view: HTMLElement, header: HTMLElement, before: HTMLElement) => void]>([
      [
        'a touch on its header the browser cancels to scroll',
        (_, header) => {
          fireEvent.pointerDown(header, { pointerType: 'touch' });
          fireEvent.pointerCancel(header, { pointerType: 'touch' });
        },
      ],
      [
        'a press on its header whose focus a script then moved out of the view',
        (view, header, before) => {
          fireEvent.pointerDown(header);
          act(() => view.focus());
          act(() => before.focus());
        },
      ],
    ])('moves the focus a script gives the view to the selected stop after %s', (_, gesture) => {
      const { onSelect } = renderSelectable({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' },
      });
      const { before } = aroundView();
      const view = screen.getByTestId('nl');
      gesture(view, screen.getByTestId('nl-header'), before);
      act(() => view.focus());
      expect(focusedStop()).toBe('r2:age');
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('stops waiting for the end of a press once the view unmounts', () => {
      const add = vi.spyOn(document, 'addEventListener');
      const remove = vi.spyOn(document, 'removeEventListener');
      onTestFinished(() => {
        add.mockRestore();
        remove.mockRestore();
      });
      const { unmount } = renderSelectable({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' },
      });
      add.mockClear();
      fireEvent.pointerDown(screen.getByTestId('nl-header'));
      const waiting = add.mock.calls.filter(([type]) => type === 'keydown');
      expect(waiting).toHaveLength(1);
      unmount();
      expect(remove.mock.calls).toContainEqual(waiting[0]);
    });

    it.each([
      ['band lists', true],
      ['no bands', false],
    ])('moves Tab on from the view a press on its header leaves focused to the selected stop, past %s', async (_, banded) => {
      const { onSelect } = renderSelectable({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' } satisfies SentenceSelection,
        ...(!banded && NO_COLUMNS),
      });
      const view = screen.getByTestId('nl');
      const header = screen.getByTestId('nl-header');
      fireEvent.pointerDown(header);
      act(() => view.focus());
      fireEvent.pointerUp(header);
      fireEvent.click(header);
      expect(document.activeElement).toBe(view);
      expect(await tabs(1)).toEqual([valueChip('r2', 'age')]);
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('leaves the view itself out of the Tab order while it has rules, with only the first rule a Tab stop', () => {
      renderSelectable({ ...NO_COLUMNS });
      expect(screen.getByTestId('nl')).toHaveAttribute('tabindex', '-1');
      expect(tabbableCards()).toEqual([card('r1')]);
    });

    it('keeps the view itself in the Tab order while it has no rules', async () => {
      const { onSelect } = renderSelectable({ rules: [], ...NO_COLUMNS });
      const { before, after } = aroundView();
      act(() => before.focus());
      expect(await tabs(2)).toEqual([screen.getByTestId('nl'), after]);
      expect(onSelect).not.toHaveBeenCalled();
    });

    it.each([
      'the document',
      'a shadow root, focus moving beside the view in it',
    ])("keeps no focus pending from a move the host refused, so the host's own later select of it leaves focus alone, in %s", (scope) => {
      const host = document.body.appendChild(document.createElement('div'));
      onTestFinished(() => host.remove());
      const shadow = scope === 'the document' ? undefined : host.attachShadow({ mode: 'open' });
      const root = shadow ?? document;
      const outside = (shadow ?? document.body).appendChild(document.createElement('button'));
      onTestFinished(() => outside.remove());
      const container = (shadow ?? host).appendChild(document.createElement('div'));
      const onSelect = vi.fn();
      const props = { rules: GRID_SENTENCE_RULES, ...GRID_SENTENCE_COLUMNS, onSelect };
      const { rerender } = render(view({ ...props, selected: { kind: 'rule', rowId: 'r2' } }), {
        container,
      });
      const r2 = within(container).getByTestId('nl-row-r2');
      act(() => r2.focus());
      fireEvent.keyDown(r2, { key: 'ArrowRight' });
      expect(onSelect.mock.calls).toEqual([[{ kind: 'cell', rowId: 'r2', columnId: 'risk' }]]);
      act(() => outside.focus());
      rerender(view({ ...props, selected: { kind: 'cell', rowId: 'r2', columnId: 'risk' } }));
      expect(root.activeElement).toBe(outside);
    });

    it.each([
      ['ArrowRight', { kind: 'cell', rowId: 'r2', columnId: 'risk' }, 'r2:risk'],
      ['ArrowDown', { kind: 'rule', rowId: 'r3' }, 'r3'],
    ])('focuses where %s moves once the host applies the select a moment later, after rendering without it', async (key, expected, stop) => {
      const onSelect = vi.fn();
      const LateHost = () => {
        const [selected, setSelected] = useState<SentenceSelection | null>({
          kind: 'rule',
          rowId: 'r2',
        });
        const [saving, setSaving] = useState(false);
        return view({
          rules: GRID_SENTENCE_RULES,
          ...GRID_SENTENCE_COLUMNS,
          hitPolicy: GRID_SENTENCE_POLICY,
          containerProps: { 'data-saving': String(saving) },
          selected,
          onSelect: (next) => {
            onSelect(next);
            setSaving(true);
            later(() => setSelected(next));
          },
        });
      };
      render(<LateHost />);
      act(() => card('r2').focus());
      press(key);
      await settleLater();
      expect(onSelect.mock.calls).toEqual([[expected]]);
      expect(focusedStop()).toBe(stop);
    });

    it('keeps the column ↓ started from across moves the host applies a moment later, after rendering without them', async () => {
      const LateHost = () => {
        const [selected, setSelected] = useState<SentenceSelection | null>({
          kind: 'cell',
          rowId: 'r1',
          columnId: 'income',
        });
        const [saving, setSaving] = useState(false);
        return view({
          rules: GRID_SENTENCE_RULES,
          ...GRID_SENTENCE_COLUMNS,
          hitPolicy: GRID_SENTENCE_POLICY,
          containerProps: { 'data-saving': String(saving) },
          selected,
          onSelect: (next) => {
            setSaving((was) => !was);
            later(() => setSelected(next));
          },
        });
      };
      render(<LateHost />);
      act(() => valueChip('r1', 'income').focus());
      const stops = [];
      for (const key of ['ArrowDown', 'ArrowDown', 'ArrowUp']) {
        press(key);
        await settleLater();
        stops.push(focusedStop());
      }
      expect(stops).toEqual(['r2:income', 'r3', 'r2:income']);
    });

    it("keeps no focus pending from a move a host refused a moment later, so the host's own later select of it leaves focus alone", async () => {
      const outside = document.body.appendChild(document.createElement('button'));
      onTestFinished(() => outside.remove());
      const props = { rules: GRID_SENTENCE_RULES, ...GRID_SENTENCE_COLUMNS, onSelect: vi.fn() };
      const { rerender } = render(view({ ...props, selected: { kind: 'rule', rowId: 'r2' } }));
      act(() => card('r2').focus());
      press('ArrowRight');
      await settleLater();
      rerender(view({ ...props, selected: { kind: 'rule', rowId: 'r2' } }));
      act(() => outside.focus());
      rerender(view({ ...props, selected: { kind: 'cell', rowId: 'r2', columnId: 'risk' } }));
      expect(document.activeElement).toBe(outside);
    });

    it('focuses the selected stop on a move that stays put', () => {
      const { onSelect } = renderSelectable({
        initial: { kind: 'cell', rowId: 'r3', columnId: 'age' },
      });
      act(() => screen.getByTestId('nl').focus());
      expect(press('End')).toBe(false);
      expect(focusedStop()).toBe('r3:age');
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('tells the host to select the rule when its selected cell has no value in it', () => {
      const initial: SentenceSelection = { kind: 'cell', rowId: 'r3', columnId: 'income' };
      const { onSelect, unmount } = renderSelectable({ initial });
      fireEvent.click(card('r3'));
      expect(onSelect.mock.calls).toEqual([[{ kind: 'rule', rowId: 'r3' }]]);
      expect(focusedStop()).toBe('r3');
      unmount();
      const home = renderSelectable({ initial });
      act(() => screen.getByTestId('nl').focus());
      press('Home');
      expect(home.onSelect.mock.calls).toEqual([[{ kind: 'rule', rowId: 'r3' }]]);
    });

    it('ignores a key mid-composition', () => {
      const { onSelect } = startAt({ kind: 'cell', rowId: 'r2', columnId: 'age' });
      expect(press('ArrowRight', { isComposing: true })).toBe(true);
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('ignores a key from a text field inside a row', () => {
      const { onSelect } = startAt({ kind: 'cell', rowId: 'r2', columnId: 'age' });
      const field = document.createElement('input');
      card('r2').append(field);
      act(() => field.focus());
      expect(press('ArrowRight')).toBe(true);
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('ignores a key something inside a row already claimed', () => {
      const { onSelect } = startAt({ kind: 'cell', rowId: 'r2', columnId: 'age' });
      valueChip('r2', 'age').addEventListener('keydown', (event) => event.preventDefault());
      press('ArrowRight');
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('leaves a band list its own arrows', () => {
      const { onSelect } = renderSelectable({ initial: { kind: 'rule', rowId: 'r2' } });
      act(() => screen.getByRole('list', { name: 'Inputs' }).focus());
      expect([press('ArrowRight'), press('End')]).toEqual([true, true]);
      expect(onSelect).not.toHaveBeenCalled();
    });

    it("hands the host's own handlers what the view leaves alone", () => {
      const onKeyDown = vi.fn();
      const onFocus = vi.fn();
      const onBlur = vi.fn();
      const onClick = vi.fn();
      const onPointerCancel = vi.fn();
      renderSelectable({
        initial: { kind: 'rule', rowId: 'r2' } satisfies SentenceSelection,
        containerProps: { onKeyDown, onFocus, onBlur, onClick, onPointerCancel },
      });
      act(() => card('r2').focus());
      press('ArrowRight');
      press('a');
      fireEvent.click(valueChip('r1', 'risk'));
      act(() => card('r1').blur());
      fireEvent.pointerCancel(card('r1'));
      expect(onKeyDown.mock.calls.map(([event]) => event.key)).toEqual(['a']);
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(onPointerCancel).toHaveBeenCalledTimes(1);
      expect(onFocus).toHaveBeenCalled();
      expect(onBlur).toHaveBeenCalled();
    });
  });

  describe('focus through windowing', () => {
    it('keeps the selected row and its focus mounted while it scrolls out and back', () => {
      const rules = manySentenceRules(2000);
      renderSelectable({ rules });
      fireEvent.click(valueChip('row-0', 'decision'));
      const chip = valueChip('row-0', 'decision');
      act(() => scrollTo(sentenceRuleOffsets(rules)[500] ?? 0));
      expect(card('row-500')).toBeInTheDocument();
      expect(document.activeElement).toBe(chip);
      act(() => scrollTo(0));
      expect(document.activeElement).toBe(chip);
      expect(valueChip('row-0', 'decision')).toBe(chip);
    });

    it('keeps a focused row whose id is empty mounted while it scrolls away, with nothing selected', () => {
      const [first, ...rest] = manySentenceRules(2000);
      if (!first) throw new Error('no rule');
      const rules = [{ ...first, rowId: '' }, ...rest];
      renderView({ rules });
      act(() => card('').focus());
      act(() => scrollTo(sentenceRuleOffsets(rules)[500] ?? 0));
      expect(card('row-500')).toBeInTheDocument();
      expect(card('')).toBeInTheDocument();
    });

    it.each([
      'the document',
      'a shadow root',
    ])('returns focus to the view when the focused row is removed, in %s', (scope) => {
      const host = document.body.appendChild(document.createElement('div'));
      onTestFinished(() => host.remove());
      const shadow = scope === 'a shadow root' ? host.attachShadow({ mode: 'open' }) : undefined;
      const container = (shadow ?? host).appendChild(document.createElement('div'));
      const { rerender } = render(<Selectable />, { container });
      const inView = within(container);
      fireEvent.click(
        inView
          .getByTestId('nl-row-r2')
          .querySelector('[data-kind="value"][data-column-id="age"]') ?? container
      );
      rerender(<Selectable rules={GRID_SENTENCE_RULES.filter(({ rowId }) => rowId !== 'r2')} />);
      expect((shadow ?? document).activeElement).toBe(inView.getByTestId('nl'));
    });

    it.each([
      'the document',
      'a shadow root',
    ])('leaves focus where the host moves it out of the view as it removes the focused rule, in %s', (scope) => {
      const outside = document.body.appendChild(document.createElement('button'));
      onTestFinished(() => outside.remove());
      const host = document.body.appendChild(document.createElement('div'));
      onTestFinished(() => host.remove());
      const shadow = scope === 'a shadow root' ? host.attachShadow({ mode: 'open' }) : undefined;
      const container = (shadow ?? host).appendChild(document.createElement('div'));
      const RemovingHost = ({ removed }: { removed: boolean }) => {
        useLayoutEffect(() => {
          if (removed) outside.focus();
        }, [removed]);
        return (
          <Selectable
            rules={
              removed
                ? GRID_SENTENCE_RULES.filter(({ rowId }) => rowId !== 'r2')
                : GRID_SENTENCE_RULES
            }
          />
        );
      };
      const { rerender } = render(<RemovingHost removed={false} />, { container });
      fireEvent.click(
        within(container)
          .getByTestId('nl-row-r2')
          .querySelector('[data-kind="value"][data-column-id="age"]') ?? container
      );
      rerender(<RemovingHost removed />);
      expect(document.activeElement).toBe(outside);
    });

    it('scrolls a rule the host selects into view, without taking focus', () => {
      const rules = manySentenceRules(2000);
      const onSelect = vi.fn();
      const { rerender } = render(
        view({ rules, selected: { kind: 'rule', rowId: 'row-0' }, onSelect })
      );
      const frame = screen.getByTestId('nl');
      expect(frame.scrollTop).toBe(0);
      rerender(view({ rules, selected: { kind: 'rule', rowId: 'row-1500' }, onSelect }));
      const offsets = sentenceRuleOffsets(rules);
      expect(frame.scrollTop).toBe((offsets[1501] ?? 0) - FALLBACK_ROW_VIEWPORT_PX);
      expect(card('row-1500')).toHaveAttribute('tabindex', '0');
      expect(document.activeElement).toBe(document.body);
      rerender(
        view({
          rules,
          selected: { kind: 'cell', rowId: 'row-1500', columnId: 'decision' },
          onSelect,
        })
      );
      act(() => scrollTo(0));
      rerender(
        view({ rules, selected: { kind: 'cell', rowId: 'row-1500', columnId: 'reason' }, onSelect })
      );
      expect(frame.scrollTop).toBe(0);
    });

    it('scrolls on a key to a cell its row scrolled past, and to the top of a rule taller than the view', () => {
      renderSelectable({ initial: { kind: 'cell', rowId: 'r2', columnId: 'age' } });
      const frame = screen.getByTestId('nl');
      Object.defineProperty(frame, 'clientHeight', { value: 100 });
      const chip = valueChip('r3', 'age');
      vi.spyOn(chip, 'getBoundingClientRect').mockReturnValue({
        ...rect(0, 40),
        top: 300,
        bottom: 324,
      });
      act(() => valueChip('r2', 'age').focus());
      press('ArrowDown');
      expect(focusedStop()).toBe('r3:age');
      const rowEnd = sentenceRuleOffsets(GRID_SENTENCE_RULES)[3] ?? 0;
      expect(frame.scrollTop).toBe(rowEnd - 100 + 224);
      vi.spyOn(card('r1'), 'getBoundingClientRect').mockReturnValue({
        ...rect(0, 400),
        top: 20,
        bottom: 370,
      });
      press('Home', { metaKey: true });
      expect(focusedStop()).toBe('r1');
      expect(frame.scrollTop).toBe(20);
    });

    it('leaves a rule taller than the view where it is when a click selects it', () => {
      renderSelectable({ rules: [manyLinesRule(10)] });
      const frame = screen.getByTestId('nl');
      Object.defineProperty(frame, 'clientHeight', { value: 100 });
      act(() => scrollTo(150));
      vi.spyOn(card('many-lines'), 'getBoundingClientRect').mockImplementation(() => ({
        ...rect(0, 400),
        top: -frame.scrollTop,
        bottom: 400 - frame.scrollTop,
      }));
      fireEvent.click(within(card('many-lines')).getAllByText('is')[3] as HTMLElement);
      expect(focusedStop()).toBe('many-lines:input-0');
      expect(frame.scrollTop).toBe(150);
    });

    it.each([
      'selectable',
      'editable',
    ])('leaves a rule partly in view where it is when a click on its value selects it, %s', (mode) => {
      const rules = manySentenceRules(30);
      const props = {
        rules,
        initial: { kind: 'rule', rowId: 'row-0' } satisfies SentenceSelection,
      };
      if (mode === 'editable') renderEditing(props);
      else renderSelectable(props);
      const frame = screen.getByTestId('nl');
      Object.defineProperty(frame, 'clientHeight', { value: 300 });
      const at = (sentenceRuleOffsets(rules)[10] ?? 0) - 300 + 40;
      act(() => scrollTo(at));
      const chip = valueChip('row-10', 'decision');
      fireEvent.pointerDown(chip);
      fireEvent.pointerUp(chip);
      fireEvent.click(chip, { detail: 1 });
      expect(screen.queryByTestId('nl-editor') !== null).toBe(mode === 'editable');
      if (mode === 'selectable') expect(focusedStop()).toBe('row-10:decision');
      expect(frame.scrollTop).toBe(at);
    });

    it.each([
      ['refuses', false],
      ['applies', true],
    ])('leaves a rule taller than the view where it is when the host %s the clear a click on its remove action asks for', (_, applies) => {
      const ClearingHost = () => {
        const [rules, setRules] = useState<SentenceRule[]>(() => [manyLinesRule(10)]);
        const [selected, setSelected] = useState<SentenceSelection | null>({
          kind: 'cell',
          rowId: 'many-lines',
          columnId: 'input-3',
        });
        return view({
          rules,
          ...manyColumns(10),
          selected,
          onSelect: setSelected,
          edit: editWith({
            onClearCell: (cell) => {
              if (!applies) return;
              setRules((current) =>
                current.map((rule) => ({
                  ...rule,
                  lines: rule.lines.filter((line) => line.columnId !== cell.columnId),
                }))
              );
            },
          }),
        });
      };
      render(<ClearingHost />);
      const frame = screen.getByTestId('nl');
      Object.defineProperty(frame, 'clientHeight', { value: 100 });
      act(() => scrollTo(150));
      const bounds = HTMLElement.prototype.getBoundingClientRect;
      const cardBounds = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect');
      onTestFinished(() => cardBounds.mockRestore());
      cardBounds.mockImplementation(function (this: HTMLElement) {
        if (this.tagName !== 'LI' || this.dataset.rowId !== 'many-lines') return bounds.call(this);
        return { ...rect(0, 400), top: -frame.scrollTop, bottom: 400 - frame.scrollTop };
      });
      const remove = card('many-lines').querySelector<HTMLElement>(
        '[data-condition="input-3"] [data-rule-action="clear"]'
      );
      if (!remove) throw new Error('no remove action on the selected condition');
      expect(remove).not.toHaveClass('hidden');
      const columnId = remove.closest<HTMLElement>('li[data-column-id]')?.dataset.columnId;
      fireEvent.pointerDown(remove);
      act(() => remove.focus());
      fireEvent.pointerUp(remove);
      fireEvent.click(remove, { detail: 1 });
      expect(card('many-lines').querySelector(`li[data-column-id="${columnId}"]`) === null).toBe(
        applies
      );
      expect(frame.scrollTop).toBe(150);
    });

    it('leaves a visible cell of a rule taller than the view where it is', () => {
      renderSelectable({ rules: [manyLinesRule(10)] });
      const frame = screen.getByTestId('nl');
      Object.defineProperty(frame, 'clientHeight', { value: 100 });
      act(() => scrollTo(150));
      const chip = valueChip('many-lines', 'input-5');
      vi.spyOn(chip, 'getBoundingClientRect').mockImplementation(() => ({
        ...rect(0, 40),
        top: 181 - frame.scrollTop,
        bottom: 205 - frame.scrollTop,
      }));
      fireEvent.click(chip);
      expect(frame.scrollTop).toBe(150);
    });

    it('scrolls the cell the host selects in a rule taller than the view out from under the header', () => {
      const rules = [...manySentenceRules(3), manyLinesRule(10)];
      const onSelect = vi.fn();
      const { rerender } = render(
        view({ rules, selected: { kind: 'rule', rowId: 'row-0' }, onSelect })
      );
      const frame = screen.getByTestId('nl');
      Object.defineProperty(frame, 'clientHeight', { value: 100 });
      Object.defineProperty(screen.getByTestId('nl-header'), 'offsetHeight', { value: 33 });
      const chip = valueChip('many-lines', 'decision');
      const chipTop = (sentenceRuleOffsets(rules)[3] ?? 0) + 11;
      vi.spyOn(chip, 'getBoundingClientRect').mockImplementation(() => ({
        ...rect(0, 40),
        top: chipTop - frame.scrollTop,
        bottom: chipTop + 24 - frame.scrollTop,
      }));
      rerender(
        view({
          rules,
          selected: { kind: 'cell', rowId: 'many-lines', columnId: 'decision' },
          onSelect,
        })
      );
      const { top, bottom } = chip.getBoundingClientRect();
      expect(top).toBeGreaterThanOrEqual(33);
      expect(bottom).toBeLessThanOrEqual(100);
      expect(document.activeElement).toBe(document.body);
    });

    it.each([
      'the document',
      'a shadow root',
    ])('moves focus to the rule it adds, or a cell of it the host selects, in %s', (scope) => {
      const AddingHost = () => {
        const [rules, setRules] = useState(() => manySentenceRules(3));
        const [selected, setSelected] = useState<SentenceSelection | null>(null);
        const onAdd = () => {
          setRules(manySentenceRules(rules.length + 1));
          setSelected(
            rules.length > 3
              ? { kind: 'cell', rowId: `row-${rules.length}`, columnId: 'decision' }
              : { kind: 'rule', rowId: `row-${rules.length}` }
          );
        };
        return view({
          rules,
          selected,
          onSelect: setSelected,
          onAddRule: onAdd,
        });
      };
      const host = document.body.appendChild(document.createElement('div'));
      const shadow = scope === 'a shadow root' ? host.attachShadow({ mode: 'open' }) : undefined;
      const container = (shadow ?? host).appendChild(document.createElement('div'));
      render(<AddingHost />, { container });
      const inView = within(container);
      const frame = inView.getByTestId('nl');
      Object.defineProperty(frame, 'clientHeight', { value: 100 });
      const add = inView.getByRole('button', { name: 'Add rule' });
      const footer = add.parentElement;
      if (!footer) throw new Error('no add-rule footer');
      vi.spyOn(footer, 'getBoundingClientRect').mockImplementation(() => {
        const mounted = container.querySelectorAll('li[data-row-id]').length;
        const listEnd = sentenceRuleOffsets(manySentenceRules(mounted)).at(-1) ?? 0;
        return {
          ...rect(0, 400),
          top: listEnd - frame.scrollTop,
          bottom: listEnd + 48 - frame.scrollTop,
        };
      });
      for (const added of [3, 4]) {
        add.focus();
        fireEvent.click(add);
        const row = inView.getByTestId(`nl-row-row-${added}`);
        const stop =
          added > 3 ? row.querySelector('[data-kind="value"][data-column-id="decision"]') : row;
        expect(stop).toHaveAttribute('tabindex', '0');
        expect((shadow ?? document).activeElement).toBe(stop);
      }
      host.remove();
    });

    it('scrolls a rule the host selects out from under the sticky header', () => {
      const rules = manySentenceRules(2000);
      const { rerender } = render(view({ rules, selected: null, onSelect: vi.fn() }));
      Object.defineProperty(screen.getByTestId('nl-header'), 'offsetHeight', { value: 33 });
      const top = sentenceRuleOffsets(rules)[100] ?? 0;
      act(() => scrollTo(top - 10));
      rerender(view({ rules, selected: { kind: 'rule', rowId: 'row-100' }, onSelect: vi.fn() }));
      expect(screen.getByTestId('nl').scrollTop).toBe(top - 33);
    });
  });

  describe('editing', () => {
    it('takes edit only with a controlled selection, without which no card control is tabbable', () => {
      render(
        <DecisionText
          name="Discount"
          table={{
            rules: GRID_SENTENCE_RULES,
            ...GRID_SENTENCE_COLUMNS,
            hitPolicy: GRID_SENTENCE_POLICY,
          }}
          hitPolicies={HIT_POLICIES}
          columnTypes={COLUMN_TYPES}
          ariaLabel="Rules"
          dataTestId="nl"
          // @ts-expect-error
          mode={{ kind: 'edit', edit: editWith(), onAddRule: vi.fn() }}
        />
      );
      const controls = card('r1').querySelectorAll<HTMLElement>('button, [tabindex]');
      expect([...controls].filter((control) => control.tabIndex >= 0)).toEqual([]);
    });

    it('selects the cell of a clicked value, then starts editing that value', () => {
      const { onSelect, onStartEdit } = renderEditing();
      fireEvent.click(secondAge());
      expect(onSelect.mock.calls).toEqual([[{ kind: 'cell', rowId: 'r2', columnId: 'age' }]]);
      expect(onStartEdit.mock.calls).toEqual([[r2Age(1)]]);
      expect(onSelect.mock.invocationCallOrder[0]).toBeLessThan(
        onStartEdit.mock.invocationCallOrder[0] ?? 0
      );
    });

    it('opens the editor from a click on the input name and on the operator words', () => {
      const { onSelect, onStartEdit } = renderEditing();
      const condition = card('r2').querySelector<HTMLElement>('[data-condition="age"]');
      const name = condition?.querySelector('[data-kind="input"]');
      const word = [...(condition?.children ?? [])].find((child) =>
        child.textContent?.includes('is between')
      );
      if (!name || !word) throw new Error('condition parts');
      fireEvent.click(name);
      fireEvent.click(word);
      expect(onSelect.mock.calls).toEqual([[{ kind: 'cell', rowId: 'r2', columnId: 'age' }]]);
      expect(onStartEdit.mock.calls).toEqual([[r2Age(0)], [r2Age(0)]]);
    });

    it("opens no editor from a click that ends a drag selecting a condition's text, and selects its cell", () => {
      const { onSelect, onStartEdit } = renderEditing();
      const condition = card('r2').querySelector<HTMLElement>('[data-condition="age"]');
      const word = [...(condition?.children ?? [])].find((child) =>
        child.textContent?.includes('is between')
      );
      if (!condition || !word) throw new Error('condition parts');
      const selection = document.getSelection();
      const range = document.createRange();
      range.selectNodeContents(condition);
      selection?.removeAllRanges();
      selection?.addRange(range);
      onTestFinished(() => {
        selection?.removeAllRanges();
      });
      fireEvent.click(word);
      expect(onStartEdit).not.toHaveBeenCalled();
      expect(onSelect.mock.calls).toEqual([[{ kind: 'cell', rowId: 'r2', columnId: 'age' }]]);
      selection?.removeAllRanges();
      fireEvent.click(word);
      expect(onStartEdit.mock.calls).toEqual([[r2Age(0)]]);
    });

    it("opens the editor of a clamped run's condition from a click on its count", () => {
      const { onStartEdit } = renderEditing({ rules: [longValueListRule(10_000)] });
      const more = card('long-list').querySelector<HTMLElement>('[data-more-values]');
      if (!more) throw new Error('count');
      fireEvent.click(more);
      expect(onStartEdit.mock.calls).toEqual([
        [{ rowId: 'long-list', columnId: 'country', index: 0 }],
      ]);
    });

    it('stays read-only without edit: a click only selects and Enter, F2 and Delete reach the host', () => {
      const onKeyDown = vi.fn();
      const { onSelect } = renderSelectable({ containerProps: { onKeyDown } });
      fireEvent.click(secondAge());
      expect(onSelect.mock.calls).toEqual([[{ kind: 'cell', rowId: 'r2', columnId: 'age' }]]);
      expect(screen.queryByTestId('nl-editor')).toBeNull();
      expect([press('Enter'), press('F2'), press('Delete')]).toEqual([true, true, true]);
      expect(onKeyDown.mock.calls.map(([event]) => event.key)).toEqual(['Enter', 'F2', 'Delete']);
    });

    it('starts editing the first value of a selected cell on Enter, Space or F2, never on a rule or mid-composition', () => {
      const { onStartEdit } = renderEditing({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' },
      });
      act(() => valueChip('r2', 'age').focus());
      expect(press('Enter')).toBe(false);
      press('Escape');
      expect(press(' ')).toBe(false);
      press('Escape');
      expect(press('F2')).toBe(false);
      expect(onStartEdit.mock.calls).toEqual([[r2Age(0)], [r2Age(0)], [r2Age(0)]]);
      press('Escape');
      press('Enter', { isComposing: true });
      press(' ', { isComposing: true });
      press('Home');
      expect(focusedStop()).toBe('r2');
      press('Enter');
      press(' ');
      press('F2');
      expect(onStartEdit).toHaveBeenCalledTimes(3);
    });

    it('opens one editor outside the card, seeded with the value, named by its cell and without axe violations', async () => {
      const { container } = renderEditing({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' } satisfies SentenceSelection,
        initialEditing: r2Age(1),
      });
      expect(screen.getAllByTestId('nl-editor')).toHaveLength(1);
      expect(editor()).toHaveValue('60');
      expect(editor()).toHaveAccessibleName('age 60, rule 2');
      expect(screen.getByRole('dialog', { name: 'age 60, rule 2' })).toContainElement(editor());
      expect(card('r2').closest('ul')?.contains(editor())).toBe(false);
      expect(document.activeElement).toBe(editor());
      expect(await axe(container)).toHaveNoViolations();
    });

    it('opens the editor inside the section width on its first render', () => {
      const lefts: string[] = [];
      const record = (event: FocusEvent) => {
        if (event.target instanceof HTMLInputElement) {
          lefts.push(screen.getByTestId('nl-value-editor').style.left);
        }
      };
      document.addEventListener('focusin', record);
      const width = vi
        .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
        .mockImplementation(function (this: HTMLElement) {
          return this.tagName === 'DIALOG' ? 256 : 0;
        });
      const { onStartEdit } = renderEditing({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' },
      });
      Object.defineProperty(screen.getByTestId('nl'), 'clientWidth', { value: 400 });
      const chip = secondAge();
      vi.spyOn(chip, 'getBoundingClientRect').mockReturnValue(rect(350, 370));
      fireEvent.click(chip);
      document.removeEventListener('focusin', record);
      width.mockRestore();
      expect(onStartEdit).toHaveBeenCalledWith(r2Age(1));
      expect(lefts).toEqual(['144px']);
      expect(screen.getByTestId('nl-value-editor')).toHaveStyle({ left: '144px' });
    });

    it.each<[string, number, number, number, { top: string; left: string }]>([
      ['under its value when it fits below', 900, 1280, 600, { top: '624px', left: '600px' }],
      ['above its value when only that fits', 700, 1280, 600, { top: '400px', left: '600px' }],
      ['at the window bottom when neither fits', 300, 1280, 150, { top: '100px', left: '150px' }],
      ['inside the window right edge', 900, 700, 600, { top: '624px', left: '444px' }],
    ])('places the open editor %s', (_, innerHeight, innerWidth, at, expected) => {
      const size = vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(innerHeight);
      const across = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(innerWidth);
      const height = vi
        .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
        .mockImplementation(function (this: HTMLElement) {
          return this.tagName === 'DIALOG' ? 200 : 0;
        });
      const width = vi
        .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
        .mockImplementation(function (this: HTMLElement) {
          return this.tagName === 'DIALOG' ? 256 : 0;
        });
      renderEditing({ initial: { kind: 'cell', rowId: 'r2', columnId: 'age' } });
      Object.defineProperty(screen.getByTestId('nl'), 'clientWidth', { value: 2000 });
      const chip = secondAge();
      vi.spyOn(chip, 'getBoundingClientRect').mockReturnValue({
        ...rect(at, at + 40),
        top: at,
        bottom: at + 24,
        y: at,
      });
      fireEvent.click(chip);
      expect(screen.getByTestId('nl-value-editor')).toHaveStyle(expected);
      for (const spy of [size, across, height, width]) spy.mockRestore();
    });

    it('places an editor open on mount once when the page leaves its dialog the browser margins', () => {
      const computed = window.getComputedStyle;
      const spies = [
        vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(700),
        vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
          this: HTMLElement
        ) {
          return this.tagName === 'DIALOG' ? 200 : 0;
        }),
        vi
          .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
          .mockReturnValue({ ...rect(0, 40), top: 600, bottom: 624, y: 600 }),
        vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
          const style = computed(element, pseudo);
          if (!(element instanceof HTMLDialogElement)) return style;
          const between = (700 - (Number.parseFloat(element.style.top) || 0) - 200) / 2;
          const marginTop = element.style.bottom === 'auto' ? '0px' : `${between}px`;
          return new Proxy(style, {
            get: (target, key) => (key === 'marginTop' ? marginTop : Reflect.get(target, key)),
          });
        }),
      ];
      onTestFinished(() => {
        for (const spy of spies) spy.mockRestore();
      });
      renderEditing({ initialEditing: r2Age(1) });
      expect(screen.getByTestId('nl-value-editor')).toHaveStyle({ top: '400px' });
    });

    it('places the editor once at the right edge when the page leaves its dialog to fit its content', () => {
      const spies = [
        vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(640),
        vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
          this: HTMLElement
        ) {
          if (this.tagName !== 'DIALOG') return 0;
          if (!this.querySelector('input')) return 40;
          return Math.min(298, 640 - (Number.parseFloat(this.style.left) || 0));
        }),
      ];
      onTestFinished(() => {
        for (const spy of spies) spy.mockRestore();
      });
      renderEditing({ initial: { kind: 'cell', rowId: 'r2', columnId: 'age' } });
      Object.defineProperty(screen.getByTestId('nl'), 'clientWidth', { value: 639 });
      const chip = secondAge();
      vi.spyOn(chip, 'getBoundingClientRect').mockReturnValue(rect(500, 540));
      fireEvent.click(chip);
      expect(screen.getByTestId('nl-value-editor')).toHaveStyle({ left: '341px' });
    });

    it('moves the open editor with its value once a web font moves it', async () => {
      const fonts = new EventTarget();
      Object.defineProperty(document, 'fonts', { value: fonts, configurable: true });
      renderEditing({ initial: { kind: 'cell', rowId: 'r1', columnId: 'age' } });
      Object.defineProperty(screen.getByTestId('nl'), 'clientWidth', { value: 800 });
      const [chip] = valueChips('r2', 'age');
      if (!chip) throw new Error('age value');
      let start = 100;
      vi.spyOn(chip, 'getBoundingClientRect').mockImplementation(() => rect(start, start + 45));
      fireEvent.click(chip);
      expect(screen.getByTestId('nl-value-editor')).toHaveStyle({ left: '100px' });
      start = 420;
      await act(async () => {
        fonts.dispatchEvent(new Event('loadingdone'));
        await new Promise(requestAnimationFrame);
      });
      expect(screen.getByTestId('nl-value-editor')).toHaveStyle({ left: '420px' });
      Reflect.deleteProperty(document, 'fonts');
    });

    it.each<[string]>([
      ['the page'],
      ['a shadow-root panel the view is slotted into'],
    ])('moves the open editor with its value once %s scrolls', async (scroller) => {
      const slotted = scroller !== 'the page';
      const panel = document.body.appendChild(document.createElement('div'));
      onTestFinished(() => panel.remove());
      const inner = panel.attachShadow({ mode: 'open' }).appendChild(document.createElement('div'));
      const slot = inner.appendChild(document.createElement('slot'));
      const container = panel.appendChild(document.createElement('div'));
      if (slotted) Object.defineProperty(container, 'assignedSlot', { value: slot });
      renderEditing({ initial: { kind: 'cell', rowId: 'r1', columnId: 'age' } }, container);
      Object.defineProperty(screen.getByTestId('nl'), 'clientWidth', { value: 800 });
      const [chip] = valueChips('r2', 'age');
      if (!chip) throw new Error('age value');
      let start = 100;
      vi.spyOn(chip, 'getBoundingClientRect').mockImplementation(() => rect(start, start + 45));
      fireEvent.click(chip);
      expect(screen.getByTestId('nl-value-editor')).toHaveStyle({ left: '100px' });
      start = 300;
      await act(async () => {
        fireEvent.scroll(slotted ? inner : document);
        await new Promise(requestAnimationFrame);
      });
      expect(screen.getByTestId('nl-value-editor')).toHaveStyle({ left: '300px' });
    });

    it('moves the open editor with its value once a mark wraps it onto the next line', () => {
      const spies = renderEditing({ initial: { kind: 'cell', rowId: 'r1', columnId: 'age' } });
      Object.defineProperty(screen.getByTestId('nl'), 'clientWidth', { value: 800 });
      const [chip] = valueChips('r2', 'age');
      if (!chip) throw new Error('age value');
      let start = 330;
      vi.spyOn(chip, 'getBoundingClientRect').mockImplementation(() => rect(start, start + 45));
      fireEvent.click(chip);
      expect(screen.getByTestId('nl-value-editor')).toHaveStyle({ left: '330px' });
      start = 40;
      const marks = rowMarks({
        r2: { cells: { age: { tone: 'error', title: 'Not a number', glyph: true } } },
      });
      spies.rerender(<EditingHost spies={spies} marks={marks} />);
      expect(screen.getByTestId('nl-value-editor')).toHaveStyle({ left: '40px' });
    });

    it('moves the open editor with its value when the host inserts a rule above it', () => {
      const boxes = vi
        .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
        .mockImplementation(function (this: HTMLElement) {
          const row = this.closest<HTMLElement>('li[data-row-id]');
          const top = row ? (mountedRows().indexOf(row) + 1) * 100 : 0;
          return { ...rect(0, 20), top, bottom: top + 24, y: top };
        });
      const spies = renderEditing({ initial: { kind: 'cell', rowId: 'r2', columnId: 'age' } });
      fireEvent.click(secondAge());
      expect(screen.getByTestId('nl-value-editor')).toHaveStyle({ top: '224px' });
      const [first] = GRID_SENTENCE_RULES;
      const inserted = first ? [{ ...first, rowId: 'r0' }] : [];
      spies.rerender(<EditingHost spies={spies} rules={[...inserted, ...GRID_SENTENCE_RULES]} />);
      boxes.mockRestore();
      expect(screen.getByTestId('nl-value-editor')).toHaveStyle({ top: '324px' });
    });

    it('commits once on Enter, then selects and focuses the same cell of the next rule', () => {
      const { onCommit, onSelect } = renderEditing({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' } satisfies SentenceSelection,
        initialEditing: r2Age(1),
      });
      fireEvent.change(editor(), { target: { value: '61' } });
      fireEvent.keyDown(editor(), { key: 'Enter' });
      expect(onCommit.mock.calls).toEqual([[r2Age(1), '61', 'down']]);
      expect(screen.queryByTestId('nl-editor')).toBeNull();
      expect(onSelect.mock.calls).toEqual([[{ kind: 'cell', rowId: 'r3', columnId: 'age' }]]);
      expect(focusedStop()).toBe('r3:age');
    });

    it.each([
      'with a render',
      'silently',
      'a moment later',
    ])('drops a Tab the host refused %s, so closing the editor later opens no other value', async (refusal) => {
      const onStartEdit = vi.fn();
      const RefusingHost = () => {
        const [editing, setEditing] = useState<SentenceValueId | null>(r2Age(0));
        const [, setRefusals] = useState(0);
        return (
          <>
            <button type="button" onClick={() => setEditing(null)}>
              Close
            </button>
            {view({
              rules: GRID_SENTENCE_RULES,
              ...GRID_SENTENCE_COLUMNS,
              selected: { kind: 'cell', rowId: 'r2', columnId: 'age' } satisfies SentenceSelection,
              onSelect: vi.fn(),
              edit: editWith({
                editing,
                onStartEdit,
                onCommit: () => {
                  if (refusal === 'with a render') setRefusals((count) => count + 1);
                  if (refusal === 'a moment later') later(() => setRefusals((count) => count + 1));
                },
              }),
            })}
          </>
        );
      };
      render(<RefusingHost />);
      fireEvent.keyDown(editor(), { key: 'Tab' });
      await settleLater();
      expect(editor()).toHaveValue('25');
      fireEvent.click(screen.getByRole('button', { name: 'Close' }));
      expect(screen.queryByTestId('nl-editor')).toBeNull();
      expect(onStartEdit).not.toHaveBeenCalled();
    });

    const LateEditingHost = ({ refuse = false }: { refuse?: boolean }) => {
      const [editing, setEditing] = useState<SentenceValueId | null>(r2Age(0));
      const [selected, setSelected] = useState<SentenceSelection | null>({
        kind: 'cell',
        rowId: 'r2',
        columnId: 'age',
      });
      const close = () => later(() => setEditing(refuse ? (current) => current : null));
      return (
        <>
          <button type="button" onClick={() => setEditing(null)}>
            Close
          </button>
          {view({
            rules: GRID_SENTENCE_RULES,
            ...GRID_SENTENCE_COLUMNS,
            selected,
            onSelect: setSelected,
            edit: editWith({ editing, onStartEdit: setEditing, onCommit: close, onCancel: close }),
          })}
        </>
      );
    };

    it.each<[string, KeyboardEventInit, string, string]>([
      ['Enter', { key: 'Enter' }, '', 'r3:age'],
      ['Escape', { key: 'Escape' }, '', 'r2:age'],
    ])('moves on from %s once the host closes the editor a moment later', async (_, key, opened, stop) => {
      render(<LateEditingHost />);
      fireEvent.keyDown(editor(), key);
      await settleLater();
      expect(screen.queryByTestId('nl-editor') === null ? '' : editor().value).toBe(opened);
      expect(focusedStop()).toBe(stop);
    });

    it.each([
      ['while the editor stays open', false],
      ['once focus leaves before the host closes the editor a moment later', true],
    ])('commits nothing on a blur after Escape cancels the edit, %s', async (_, late) => {
      const outside = document.body.appendChild(document.createElement('button'));
      onTestFinished(() => outside.remove());
      const onCommit = vi.fn();
      const SlowCancelHost = () => {
        const [editing, setEditing] = useState<SentenceValueId | null>(r2Age(0));
        return view({
          rules: GRID_SENTENCE_RULES,
          ...GRID_SENTENCE_COLUMNS,
          selected: { kind: 'cell', rowId: 'r2', columnId: 'age' } satisfies SentenceSelection,
          onSelect: vi.fn(),
          edit: editWith({
            editing,
            onCommit,
            onCancel: () => {
              if (late) later(() => setEditing(null));
            },
          }),
        });
      };
      render(<SlowCancelHost />);
      fireEvent.change(editor(), { target: { value: 'cancelled' } });
      fireEvent.keyDown(editor(), { key: 'Escape' });
      act(() => outside.focus());
      await settleLater();
      expect(onCommit).not.toHaveBeenCalled();
    });

    it('leaves focus where the host moves it as it closes the editor a moment after Enter', async () => {
      const outside = document.body.appendChild(document.createElement('button'));
      onTestFinished(() => outside.remove());
      const onSelect = vi.fn();
      const MovingHost = () => {
        const [editing, setEditing] = useState<SentenceValueId | null>(r2Age(0));
        return view({
          rules: GRID_SENTENCE_RULES,
          ...GRID_SENTENCE_COLUMNS,
          selected: { kind: 'cell', rowId: 'r2', columnId: 'age' } satisfies SentenceSelection,
          onSelect,
          edit: editWith({
            editing,
            onCommit: () =>
              later(() => {
                outside.focus();
                setEditing(null);
              }),
          }),
        });
      };
      render(<MovingHost />);
      fireEvent.keyDown(editor(), { key: 'Enter' });
      await settleLater();
      expect(screen.queryByTestId('nl-editor')).toBeNull();
      expect(onSelect).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(outside);
    });

    it.each<[string, KeyboardEventInit]>([
      ['Tab', { key: 'Tab' }],
      ['Escape', { key: 'Escape' }],
    ])('neither moves nor reopens when the host closes the editor after a click, having refused %s a moment later', async (_, key) => {
      render(<LateEditingHost refuse />);
      fireEvent.keyDown(editor(), key);
      await settleLater();
      expect(screen.getByTestId('nl-editor')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Close' }));
      expect(screen.queryByTestId('nl-editor')).toBeNull();
      expect(document.activeElement).toBe(screen.getByTestId('nl'));
    });

    it('cancels the edit of a rule its menu deletes, as a clear of the edited cell does', () => {
      const { onCancel } = renderEditing({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' } satisfies SentenceSelection,
        initialEditing: r2Age(0),
        refuse: true,
      });
      deleteFromMenu(card('r2'), 2);
      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId('nl-editor')).toBeNull();
    });

    it('cancels once the edit of a rule the host removes another way, as by undo or another client', () => {
      const onCancel = vi.fn();
      const props = {
        ...GRID_SENTENCE_COLUMNS,
        selected: { kind: 'cell', rowId: 'r2', columnId: 'age' } satisfies SentenceSelection,
        onSelect: vi.fn(),
        edit: editWith({ editing: r2Age(0), onCancel }),
      };
      const without = GRID_SENTENCE_RULES.filter(({ rowId }) => rowId !== 'r2');
      const { rerender } = render(view({ ...props, rules: GRID_SENTENCE_RULES }));
      expect(screen.getByTestId('nl-editor')).toBeInTheDocument();
      rerender(view({ ...props, rules: without }));
      rerender(view({ ...props, rules: [...without] }));
      expect(screen.queryByTestId('nl-editor')).toBeNull();
      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('keeps the editor closed when a rule the host removed while it was edited comes back', () => {
      const CancellingHost = ({ rules }: { rules: readonly SentenceRule[] }) => {
        const [editing, setEditing] = useState<SentenceValueId | null>(r2Age(0));
        return view({
          rules,
          ...GRID_SENTENCE_COLUMNS,
          selected: { kind: 'cell', rowId: 'r2', columnId: 'age' } satisfies SentenceSelection,
          onSelect: vi.fn(),
          edit: editWith({ editing, onCancel: () => setEditing(null) }),
        });
      };
      const { rerender } = render(<CancellingHost rules={GRID_SENTENCE_RULES} />);
      rerender(
        <CancellingHost rules={GRID_SENTENCE_RULES.filter(({ rowId }) => rowId !== 'r2')} />
      );
      rerender(<CancellingHost rules={GRID_SENTENCE_RULES} />);
      expect(card('r2')).toBeInTheDocument();
      expect(screen.queryByTestId('nl-editor')).toBeNull();
    });

    it('cancels on Escape back to the chip, and commits in place on a press outside, focusing the chip again', () => {
      const { onCancel, onCommit } = renderEditing({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' } satisfies SentenceSelection,
        initialEditing: r2Age(1),
      });
      fireEvent.keyDown(editor(), { key: 'Escape' });
      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(focusedStop()).toBe('r2:age');
      fireEvent.click(secondAge());
      const outside = document.createElement('button');
      document.body.append(outside);
      act(() => outside.focus());
      expect(onCommit).not.toHaveBeenCalled();
      act(() => editor().focus());
      pressOutside(screen.getByTestId('nl-value-editor'));
      expect(onCommit.mock.calls).toEqual([[r2Age(1), '60', 'none']]);
      expect(focusedStop()).toBe('r2:age');
      outside.remove();
    });

    it('keeps the editor and its draft open on a refused commit', () => {
      const { onCommit, onSelect } = renderEditing({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' } satisfies SentenceSelection,
        initialEditing: r2Age(1),
        refuse: true,
      });
      fireEvent.change(editor(), { target: { value: '61' } });
      fireEvent.keyDown(editor(), { key: 'Enter' });
      expect(editor()).toHaveValue('61');
      expect(document.activeElement).toBe(editor());
      expect(onSelect).not.toHaveBeenCalled();
      fireEvent.blur(editor());
      expect(onCommit).toHaveBeenCalledTimes(1);
      fireEvent.change(editor(), { target: { value: '62' } });
      pressOutside(screen.getByTestId('nl-value-editor'));
      expect(onCommit.mock.calls).toEqual([
        [r2Age(1), '61', 'down'],
        [r2Age(1), '62', 'none'],
      ]);
    });

    it("swaps in the host's editor from Edit expression, handing it the value it edits, applying only from the popover", () => {
      const contexts: ExpressionEditorProps[] = [];
      const renderEditor = (context: ExpressionEditorProps) => {
        contexts.push(context);
        return <textarea aria-label={context.ariaLabel} defaultValue={context.value} />;
      };
      const { onCommit } = renderEditing({ initialEditing: r2Age(1), renderEditor });
      expect(editor()).toHaveValue('60');
      expect(contexts).toEqual([]);
      fireEvent.click(screen.getByRole('button', { name: 'Edit expression' }));
      expect(screen.queryByTestId('nl-editor')).toBeNull();
      expect(screen.queryByRole('button', { name: 'Edit expression' })).toBeNull();
      expect(screen.getByRole('textbox', { name: 'age 60, rule 2' })).toHaveValue('60');
      const context = contexts.at(-1);
      expect(context?.target).toEqual(r2Age(1));
      act(() => context?.onChange('x'));
      expect(onCommit).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
      expect(onCommit.mock.calls).toEqual([[r2Age(1), 'x', 'none']]);
    });

    it('keeps the edited rule and its editor mounted while it scrolls away, with nothing selected', () => {
      const rules = manySentenceRules(400);
      renderEditing({
        rules,
        ...MULTI_SENTENCE_COLUMNS,
        hitPolicy: MULTI_SENTENCE_POLICY,
        initialEditing: { rowId: 'row-300', columnId: 'decision', index: 0 },
      });
      const input = editor();
      act(() => scrollTo(sentenceRuleOffsets(rules)[300] ?? 0));
      act(() => scrollTo(0));
      expect(card('row-300')).toBeInTheDocument();
      expect(editor()).toBe(input);
    });

    it("keeps the editor's keys from the navigation and hands them to the host's handlers, as the grid's cell editor does", () => {
      const onKeyDown = vi.fn();
      const { onSelect, onClearCell, onCommit } = renderEditing({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' } satisfies SentenceSelection,
        initialEditing: r2Age(1),
        containerProps: { onKeyDown },
      });
      expect([
        press('ArrowDown'),
        press('ArrowRight'),
        press('Delete'),
        press('s', { ctrlKey: true }),
        press('z', { ctrlKey: true }),
      ]).toEqual([true, true, true, true, true]);
      expect(onSelect).not.toHaveBeenCalled();
      expect(onClearCell).not.toHaveBeenCalled();
      expect(onCommit).not.toHaveBeenCalled();
      expect(onKeyDown.mock.calls.map(([event]) => event.key)).toEqual([
        'ArrowDown',
        'ArrowRight',
        'Delete',
        's',
        'z',
      ]);
    });
  });

  describe('value popover', () => {
    let uninstallInertness: () => void = () => {};
    beforeAll(() => {
      uninstallInertness = installModalInertness();
    });
    afterAll(() => uninstallInertness());
    const AGE_OFFERS: readonly FixtureOffer[] = [
      { operator: '<', label: OPERATOR_WORDS['<'], shape: 'single' },
      { operator: '>', label: OPERATOR_WORDS['>'], shape: 'single' },
    ];
    const RANGE_OFFERS: readonly FixtureOffer[] = [
      ...AGE_OFFERS,
      { operator: 'between', label: OPERATOR_WORDS['between'], shape: 'range' },
    ];
    const RISKS = ['"high"', '"standard"', '"review"'];
    const r1Age: SentenceValueId = { rowId: 'r1', columnId: 'age', index: 0 };
    const r1Risk: SentenceValueId = { rowId: 'r1', columnId: 'risk', index: 0 };
    const r3Channel: SentenceValueId = { rowId: 'r3', columnId: 'channel', index: 0 };
    const CHANNEL_COLUMNS = {
      ...GRID_SENTENCE_COLUMNS,
      inputs: [
        ...GRID_SENTENCE_COLUMNS.inputs,
        { id: 'channel', name: 'channel', type: 'text' as const },
      ],
    };
    const field = (cell: SentenceCellId): ValueFieldData<FixtureOperator> => {
      if (cell.columnId === 'risk') return { kind: 'outcome', allowedValues: RISKS };
      if (cell.columnId === 'channel') return conditionField(AGE_OFFERS, single('>'));
      return conditionField(AGE_OFFERS, single('<', '25'), { expression: '< 25' });
    };
    const popover = () => screen.getByTestId('nl-value-editor');
    const inPopover = () => within(popover());
    const action = (name: string) => inPopover().getByRole('button', { name });
    const conditionGroup = () => {
      const found = document.querySelector<HTMLElement>('[data-condition-editor]');
      if (!found) throw new Error('no entered condition');
      return found;
    };
    const openMenu = (trigger: HTMLElement) =>
      fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' });
    const operatorButton = () => screen.getByTestId('nl-editor-operator');
    const pickOperator = (name: string) => {
      openMenu(operatorButton());
      fireEvent.click(screen.getByRole('menuitemradio', { name }));
    };
    const openExpression = () => {
      openMenu(operatorButton());
      fireEvent.click(screen.getByRole('menuitem', { name: 'Edit expression' }));
    };
    const pressAway = () => fireEvent.pointerDown(document.body);
    const pressApply = () => {
      const apply = action('Apply');
      const hit = (apply.matches(':disabled') && apply.parentElement) || apply;
      fireEvent.pointerDown(hit);
      if (fireEvent.mouseDown(hit) && !apply.matches(':disabled')) act(() => apply.focus());
      fireEvent.pointerUp(hit);
      fireEvent.mouseUp(hit);
      fireEvent.click(hit);
    };

    it('cancels from Cancel an expression typed into a host editor', () => {
      const { onCommit, onCancel } = renderEditing({
        initialEditing: r1Age,
        valueField: field,
        renderEditor: hostInput,
      });
      openExpression();
      fireEvent.change(screen.getByTestId('host-editor'), { target: { value: 'x' } });
      const cancel = action('Cancel');
      act(() => cancel.focus());
      fireEvent.click(cancel);
      expect(onCommit).not.toHaveBeenCalled();
      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('applies from Apply the text a host editor reports through onChange', () => {
      const { onCommit } = renderEditing({
        initialEditing: r1Age,
        valueField: field,
        renderEditor: hostInput,
      });
      openExpression();
      fireEvent.change(screen.getByTestId('host-editor'), { target: { value: 'x' } });
      fireEvent.click(action('Apply'));
      expect(onCommit.mock.calls).toEqual([[r1Age, 'x', 'none']]);
    });

    it('applies from Apply the text a refused Enter submitted from a host editor', async () => {
      const user = userEvent.setup();
      const { onCommit } = renderEditing({
        initialEditing: r1Age,
        valueField: field,
        refuse: true,
        renderEditor: hostInput,
      });
      openExpression();
      await user.clear(screen.getByTestId('host-editor'));
      await user.type(screen.getByTestId('host-editor'), 'x{Enter}');
      await user.click(action('Apply'));
      expect(onCommit.mock.calls).toEqual([
        [r1Age, 'x', 'down'],
        [r1Age, 'x', 'none'],
      ]);
    });

    it('applies an expression a host editor held as focus moved to the footer, on a press outside', () => {
      const { onCommit } = renderEditing({
        initialEditing: r1Age,
        valueField: field,
        renderEditor: hostInput,
      });
      openExpression();
      const expression = screen.getByRole('textbox', { name: 'age 25, rule 1' });
      act(() => expression.focus());
      fireEvent.change(expression, { target: { value: 'x' } });
      act(() => action('Apply').focus());
      expect(onCommit).not.toHaveBeenCalled();
      act(() => screen.getByTestId('nl').focus());
      expect(onCommit).not.toHaveBeenCalled();
      pressOutside(popover());
      expect(onCommit.mock.calls).toEqual([[r1Age, 'x', 'none']]);
    });

    it('returns focus to the value from Apply when the view is in a shadow root', () => {
      const host = document.body.appendChild(document.createElement('div'));
      onTestFinished(() => host.remove());
      const shadow = host.attachShadow({ mode: 'open' });
      const container = shadow.appendChild(document.createElement('div'));
      renderEditing(
        {
          initial: { kind: 'cell', rowId: 'r1', columnId: 'risk' },
          initialEditing: r1Risk,
          valueField: field,
        },
        container
      );
      const inShadow = within(container);
      fireEvent.click(
        within(inShadow.getByTestId('nl-value-editor')).getByRole('button', { name: 'Apply' })
      );
      expect(inShadow.queryByTestId('nl-value-editor')).toBeNull();
      expect(shadow.activeElement).toBe(
        inShadow
          .getByTestId('nl-row-r1')
          .querySelector('[data-kind="value"][data-column-id="risk"]')
      );
    });

    it("titles the popover with its column's type glyph", () => {
      renderEditing({ initialEditing: r1Risk, valueField: field });
      expect(popover().querySelector('svg')?.getAttribute('class')).toBe('lucide lucide-type');
    });

    it("titles the popover opened as an expression with the column's type glyph and name, over the expression", () => {
      renderEditing({
        initialEditing: r1Age,
        valueField: field,
        inputs: GRID_SENTENCE_COLUMNS.inputs.map((column) => ({ ...column, type: 'number' })),
      });
      openExpression();
      expect(popover().querySelector('svg')?.getAttribute('class')).toBe('lucide lucide-hash');
      expect(inPopover().getByText('age')).toBeInTheDocument();
      expect(inPopover().queryByRole('combobox')).toBeNull();
      expect(inPopover().getByRole('textbox')).toHaveValue('< 25');
      expect(
        inPopover()
          .getAllByRole('button')
          .map((button) => button.textContent)
      ).toEqual(['Cancel', 'Apply']);
    });

    it('opens the operator list from the value input on Alt+ArrowDown or Alt+ArrowUp, and commits a pick', async () => {
      const { onCommitValues, onCancel } = renderEditing({
        initialEditing: r1Age,
        valueField: () => conditionField(RANGE_OFFERS, single('<', '25')),
      });
      expect(editor()).toHaveAttribute('aria-keyshortcuts', 'Alt+ArrowDown Alt+ArrowUp');
      fireEvent.keyDown(editor(), { key: 'ArrowDown' });
      expect(screen.queryByRole('menu')).toBeNull();
      for (const key of ['ArrowDown', 'ArrowUp']) {
        fireEvent.keyDown(editor(), { key, altKey: true });
        expect(screen.getByRole('menu')).toBeInTheDocument();
        fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
        expect(screen.queryByRole('menu')).toBeNull();
        await waitFor(() => expect(document.activeElement).toBe(editor()));
      }
      fireEvent.keyDown(editor(), { key: 'ArrowDown', altKey: true });
      fireEvent.click(screen.getByRole('menuitemradio', { name: 'is between' }));
      expect(onCommitValues.mock.calls).toEqual([
        [
          r1Age,
          {
            kind: 'range',
            operator: 'between',
            low: '25',
            high: '50',
            ends: { lowInclusive: true, highInclusive: true },
          },
          'none',
        ],
      ]);
      expect(onCancel).not.toHaveBeenCalled();
    });

    it('shows no operator select or shortcut for a cell the host offers none for', () => {
      renderEditing({ initialEditing: r2Age(1) });
      expect(inPopover().queryByRole('combobox')).toBeNull();
      expect(inPopover().getByText('age')).toBeInTheDocument();
      expect(editor()).toHaveValue('60');
      expect(editor()).not.toHaveAttribute('aria-keyshortcuts');
      fireEvent.keyDown(editor(), { key: 'ArrowDown', altKey: true });
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(editor()).toBeInTheDocument();
    });

    it('opens a condition whose operator the host does not offer as its expression', () => {
      renderEditing({
        initialEditing: r1Age,
        valueField: () => conditionField(AGE_OFFERS, single('!=', '25'), { expression: '!= 25' }),
      });
      expect(inPopover().queryByRole('combobox', { name: 'Operator' })).toBeNull();
      expect(inPopover().getByRole('textbox')).toHaveValue('!= 25');
    });

    it('commits a range filled from the value once its operator is picked, and stays on the cell', () => {
      const { onCommitValues, onSelect } = renderEditing({
        initial: { kind: 'cell', rowId: 'r1', columnId: 'age' } satisfies SentenceSelection,
        initialEditing: r1Age,
        valueField: () => conditionField(RANGE_OFFERS, single('<', '25')),
      });
      pickOperator('is between');
      expect(onCommitValues.mock.calls).toEqual([
        [
          r1Age,
          {
            kind: 'range',
            operator: 'between',
            low: '25',
            high: '50',
            ends: { lowInclusive: true, highInclusive: true },
          },
          'none',
        ],
      ]);
      expect(onSelect).not.toHaveBeenCalled();
      expect(focusedStop()).toBe('r1:age');
    });

    it('commits an allowed value from a click on its radio, offering no text field beside them', () => {
      const { onCommit } = renderEditing({
        initialEditing: r1Risk,
        valueField: field,
        renderEditor: () => null,
      });
      const high = inPopover().getByRole('radio', { name: '"high"' });
      expect(high).toBeChecked();
      expect(document.activeElement).toBe(high);
      expect(inPopover().queryByRole('textbox')).toBeNull();
      expect(action('Edit expression')).toBeInTheDocument();
      fireEvent.click(inPopover().getByRole('radio', { name: '"review"' }));
      expect(onCommit.mock.calls).toEqual([[r1Risk, '"review"', 'none']]);
      expect(screen.queryByTestId('nl-value-editor')).toBeNull();
    });

    it('moves the choice with an arrow key without committing, and commits it on Enter', async () => {
      const { onCommit } = renderEditing({ initialEditing: r1Risk, valueField: field });
      const standard = inPopover().getByRole('radio', { name: '"standard"' });
      fireEvent.keyDown(inPopover().getByRole('radio', { name: '"high"' }), { key: 'ArrowDown' });
      await waitFor(() => expect(standard).toBeChecked());
      fireEvent.keyUp(standard, { key: 'ArrowDown' });
      expect(document.activeElement).toBe(standard);
      expect(onCommit).not.toHaveBeenCalled();
      fireEvent.keyDown(standard, { key: 'Enter' });
      expect(onCommit.mock.calls).toEqual([[r1Risk, '"standard"', 'down']]);
    });

    it('commits the value an arrow key moved to on Space', async () => {
      const { onCommit } = renderEditing({ initialEditing: r1Risk, valueField: field });
      const user = userEvent.setup();
      const standard = inPopover().getByRole('radio', { name: '"standard"' });
      await user.keyboard('{ArrowDown}');
      await waitFor(() => expect(standard).toBeChecked());
      expect(document.activeElement).toBe(standard);
      await user.keyboard(' ');
      expect(onCommit.mock.calls).toEqual([[r1Risk, '"standard"', 'none']]);
    });

    it('shows a value the column does not allow as the checked radio after the allowed ones, marked not allowed', () => {
      const { onCommit } = renderEditing({
        initialEditing: r1Risk,
        valueField: () => ({ kind: 'outcome', allowedValues: ['"standard"', '"review"'] }),
      });
      const high = inPopover().getByRole('radio', { name: '"high"' });
      expect(inPopover().getAllByRole('radio').indexOf(high)).toBe(2);
      expect(high).toBeChecked();
      expect(high).toHaveAccessibleDescription('Not one of the allowed values');
      expect(
        inPopover().getByRole('radio', { name: '"standard"' })
      ).not.toHaveAccessibleDescription();
      expect(popover().querySelectorAll('[data-glyph="error"]')).toHaveLength(1);
      fireEvent.click(inPopover().getByRole('radio', { name: '"review"' }));
      expect(onCommit.mock.calls).toEqual([[r1Risk, '"review"', 'none']]);
    });

    it("focuses an empty outcome's first allowed value without choosing it", () => {
      const m2Reason: SentenceValueId = { rowId: 'm2', columnId: 'reason', index: 0 };
      const { onCommit } = renderEditing({
        rules: MULTI_SENTENCE_RULES,
        ...MULTI_SENTENCE_COLUMNS,
        hitPolicy: MULTI_SENTENCE_POLICY,
        initialEditing: m2Reason,
        valueField: () => ({ kind: 'outcome', allowedValues: ['"prime"', '"low score"'] }),
      });
      const radios = inPopover().getAllByRole('radio');
      expect(radios).toHaveLength(2);
      expect(document.activeElement).toBe(radios[0]);
      expect(radios.filter((radio) => radio.getAttribute('aria-checked') === 'true')).toEqual([]);
      fireEvent.click(action('Apply'));
      expect(onCommit.mock.calls).toEqual([[m2Reason, '', 'none']]);
    });

    it("offers an empty outcome the host's allowed values without their empty or repeated ones, none checked", () => {
      const m2Reason: SentenceValueId = { rowId: 'm2', columnId: 'reason', index: 0 };
      renderEditing({
        rules: MULTI_SENTENCE_RULES,
        ...MULTI_SENTENCE_COLUMNS,
        hitPolicy: MULTI_SENTENCE_POLICY,
        initialEditing: m2Reason,
        valueField: () => ({
          kind: 'outcome',
          allowedValues: ['', '"prime"', ' ', '"prime"', '"low score"'],
        }),
      });
      const radios = inPopover().getAllByRole('radio');
      expect(radios.map((radio) => radio.getAttribute('value'))).toEqual([
        '"prime"',
        '"low score"',
      ]);
      expect(radios.filter((radio) => radio.getAttribute('aria-checked') === 'true')).toEqual([]);
    });

    it("offers the host's operators without their repeated ones", () => {
      renderEditing({
        initialEditing: r1Age,
        valueField: () =>
          conditionField(
            [...AGE_OFFERS, { operator: '<', label: OPERATOR_WORDS['<'], shape: 'single' }],
            single('<')
          ),
      });
      openMenu(operatorButton());
      expect(screen.getAllByRole('menuitemradio').map((item) => item.textContent)).toEqual([
        'is less than',
        'is greater than',
      ]);
    });

    it('returns focus to the cell once a key picks an operator that takes no value', async () => {
      const { onCommitValues } = renderEditing({
        initialEditing: r1Age,
        valueField: () =>
          conditionField([...AGE_OFFERS, offerOf('isEmpty', 'valueless')], single('<', '25')),
      });
      const value = editor();
      act(() => value.focus());
      fireEvent.keyDown(value, { key: 'ArrowDown', altKey: true });
      const item = screen.getByRole('menuitemradio', { name: 'is empty' });
      act(() => item.focus());
      fireEvent.keyDown(item, { key: 'Enter' });
      expect(onCommitValues.mock.calls).toEqual([
        [r1Age, { kind: 'valueless', operator: 'isEmpty' }, 'none'],
      ]);
      expect(document.querySelector('[data-condition-editor]')).toBeNull();
      await waitFor(() => expect(focusedStop()).toBe('r1:age'));
    });

    it('opens the operator list from an allowed value on Alt+ArrowDown, and returns focus to it on a pick', async () => {
      const m3Channel: SentenceValueId = { rowId: 'm3', columnId: 'channel', index: 0 };
      const { onCommit } = renderEditing({
        rules: MULTI_SENTENCE_RULES,
        ...MULTI_SENTENCE_COLUMNS,
        hitPolicy: MULTI_SENTENCE_POLICY,
        initialEditing: m3Channel,
        valueField: () =>
          conditionField(AGE_OFFERS, single('<', '"branch"'), {
            allowedValues: ['"web"', '"branch"'],
          }),
      });
      const branch = screen.getByTestId('nl-editor-value');
      expect(branch).toHaveAttribute('aria-keyshortcuts', 'Alt+ArrowDown Alt+ArrowUp');
      expect(branch).toHaveTextContent('"branch"');
      fireEvent.keyDown(branch, { key: 'ArrowDown', altKey: true });
      fireEvent.keyUp(branch, { key: 'ArrowDown', altKey: true });
      expect(screen.getByRole('menu')).toBeInTheDocument();
      fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
      expect(screen.queryByRole('menu')).toBeNull();
      await waitFor(() => expect(document.activeElement).toBe(branch));
      fireEvent.keyDown(branch, { key: 'ArrowDown', altKey: true });
      fireEvent.click(screen.getByRole('menuitemradio', { name: 'is greater than' }));
      expect(onCommit.mock.calls).toEqual([[m3Channel, '"branch"', 'none', '>']]);
    });

    it('clears an outcome with a value from Clear, and offers no Clear on a condition', () => {
      const { onClearCell, onCancel, onCommit } = renderEditing({
        initialEditing: r1Risk,
        valueField: field,
      });
      fireEvent.click(action('Clear'));
      expect(onClearCell.mock.calls).toEqual([[{ rowId: 'r1', columnId: 'risk' }]]);
      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(onCommit).not.toHaveBeenCalled();
      expect(screen.queryByTestId('nl-value-editor')).toBeNull();
      fireEvent.click(valueChip('r1', 'age'));
      expect(conditionGroup()).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
    });

    it('cancels from Cancel back to the chip, committing nothing', () => {
      const { onCancel, onCommit } = renderEditing({
        initial: { kind: 'cell', rowId: 'r2', columnId: 'age' } satisfies SentenceSelection,
        initialEditing: r2Age(1),
      });
      fireEvent.change(editor(), { target: { value: '61' } });
      fireEvent.click(action('Cancel'));
      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(onCommit).not.toHaveBeenCalled();
      expect(focusedStop()).toBe('r2:age');
    });

    describe('settling', () => {
      it('commits the allowed value a press picks though the press leaves focus nowhere, as Safari does', () => {
        const { onCommit } = renderEditing({ initialEditing: r1Risk, valueField: field });
        safariPress(inPopover().getByRole('radio', { name: '"review"' }));
        expect(onCommit.mock.calls).toEqual([[r1Risk, '"review"', 'none']]);
      });

      it.each<[string, SentenceValueId, () => HTMLElement]>([
        ['its operator button', r1Age, () => operatorButton()],
        ['its header', r1Risk, () => inPopover().getByText('risk')],
      ])('keeps the editor open from a press on %s that leaves focus nowhere, as Safari does, and Escape still cancels it', async (_, editing, target) => {
        const { onCommit, onCancel } = renderEditing({
          initialEditing: editing,
          valueField: field,
        });
        safariPress(target());
        expect(onCommit).not.toHaveBeenCalled();
        expect(
          document.querySelector('[data-condition-editor], [data-testid="nl-value-editor"]')
        ).toBeInTheDocument();
        {
          const focused = document.activeElement;
          if (focused instanceof HTMLElement) act(() => focused.blur());
        }
        if (screen.queryByRole('menu')) {
          fireEvent.keyDown(document.body, { key: 'Escape' });
          expect(screen.queryByRole('menu')).toBeNull();
          expect(onCancel).not.toHaveBeenCalled();
          await waitFor(() => expect(document.activeElement).toBe(operatorButton()));
        }
        fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
        expect(onCancel).toHaveBeenCalledTimes(1);
      });

      it('applies the draft a host editor reports through onDraftChange on a press outside, not as focus leaves', () => {
        const { onCommit } = renderEditing({
          initialEditing: r1Age,
          valueField: field,
          renderEditor: hostInput,
        });
        openExpression();
        const input = screen.getByTestId('host-editor');
        act(() => input.focus());
        fireEvent.change(input, { target: { value: '< 30' } });
        act(() => screen.getByTestId('nl').focus());
        expect(onCommit).not.toHaveBeenCalled();
        pressOutside(popover());
        expect(onCommit.mock.calls).toEqual([[r1Age, '< 30', 'none']]);
      });

      it('shows the popover again when the browser closes its dialog while the host keeps it open', () => {
        const { onCancel } = renderEditing({ initialEditing: r1Risk, valueField: field });
        const dialog = screen.getByRole('dialog');
        if (!(dialog instanceof HTMLDialogElement)) throw new Error('dialog');
        act(() => dialog.close());
        expect(dialog.open).toBe(true);
        expect(onCancel).not.toHaveBeenCalled();
      });

      it('opens Edit expression on the whole condition the host gives, and applies one left as it opened as the popover draft', () => {
        const { onCommitValues } = renderEditing({
          initialEditing: r1Age,
          valueField: field,
          renderEditor: hostInput,
        });
        openExpression();
        expect(screen.getByTestId('host-editor')).toHaveValue('< 25');
        fireEvent.click(action('Apply'));
        expect(onCommitValues.mock.calls).toEqual([
          [r1Age, { kind: 'single', operator: '<', value: '25' }, 'none'],
        ]);
      });

      it('tells the host an expression commit from a condition commit by its kind', () => {
        const { onCommitValues } = renderEditing({
          initialEditing: r1Age,
          valueField: field,
          renderEditor: hostInput,
        });
        fireEvent.change(editor(), { target: { value: '30' } });
        fireEvent.keyDown(editor(), { key: 'Enter' });
        fireEvent.click(valueChip('r1', 'age'));
        openExpression();
        const input = screen.getByTestId('host-editor');
        fireEvent.change(input, { target: { value: '< 30' } });
        fireEvent.keyDown(input, { key: 'Enter' });
        expect(onCommitValues.mock.calls.map(([, commit]) => commit)).toEqual([
          { kind: 'single', operator: '<', value: '30' },
          { kind: 'expression', text: '< 30' },
        ]);
      });

      it('commits nothing from a host editor once Escape cancelled the popover and focus left before the host closed it', async () => {
        const outside = document.body.appendChild(document.createElement('button'));
        onTestFinished(() => outside.remove());
        const onCommit = vi.fn();
        const SlowCancelHost = () => {
          const [editing, setEditing] = useState<SentenceValueId | null>(r1Age);
          return view({
            rules: GRID_SENTENCE_RULES,
            ...GRID_SENTENCE_COLUMNS,
            selected: { kind: 'cell', rowId: 'r1', columnId: 'age' } satisfies SentenceSelection,
            onSelect: vi.fn(),
            edit: editWith({
              editing,
              onStartEdit: setEditing,
              valueField: field,
              renderEditor: hostInput,
              onCommit: (...args) => {
                onCommit(...args);
                setEditing(null);
              },
              onCancel: () => later(() => setEditing(null)),
            }),
          });
        };
        render(<SlowCancelHost />);
        openExpression();
        const input = screen.getByTestId('host-editor');
        act(() => input.focus());
        fireEvent.change(input, { target: { value: 'cancelled' } });
        fireEvent.keyDown(input, { key: 'Escape' });
        act(() => outside.focus());
        await settleLater();
        expect(onCommit).not.toHaveBeenCalled();
      });

      it('commits nothing from a condition added from + while it has no value, and says why', () => {
        const { onCommit } = renderEditing({
          initialEditing: r3Channel,
          valueField: field,
          ...CHANNEL_COLUMNS,
        });
        expect(screen.getByTestId('nl-editor-bar')).toHaveTextContent('Enter a value');
        expect(editor()).toHaveAttribute('aria-invalid', 'true');
        expect(editor()).toHaveAccessibleDescription('Enter a value');
        fireEvent.keyDown(editor(), { key: 'Enter' });
        fireEvent.keyDown(editor(), { key: 'Tab' });
        act(() => screen.getByTestId('nl').focus());
        pressAway();
        expect(onCommit).not.toHaveBeenCalled();
        expect(conditionGroup()).toBeInTheDocument();
        fireEvent.change(editor(), { target: { value: '"web"' } });
        expect(editor()).not.toHaveAccessibleDescription();
        expect(screen.queryByTestId('nl-editor-bar')).toBeNull();
      });

      it('applies from Apply an expression typed for a condition added from + into a host editor', async () => {
        const user = userEvent.setup();
        const { onCommitValues } = renderEditing({
          initialEditing: r3Channel,
          valueField: () => conditionField(AGE_OFFERS, single('<')),
          ...CHANNEL_COLUMNS,
          renderEditor: hostInput,
        });
        openExpression();
        pressApply();
        expect(onCommitValues).not.toHaveBeenCalled();
        expect(popover()).toBeInTheDocument();
        await user.type(screen.getByTestId('host-editor'), '"web"');
        pressApply();
        expect(onCommitValues.mock.calls).toEqual([
          [r3Channel, { kind: 'expression', text: '"web"' }, 'none'],
        ]);
      });

      it('applies an expression typed for a condition added from +, though its own fields hold no value', () => {
        const { onCommitValues } = renderEditing({
          initialEditing: r3Channel,
          valueField: () => conditionField(AGE_OFFERS, single('<')),
          ...CHANNEL_COLUMNS,
          renderEditor: hostInput,
        });
        openExpression();
        expect(action('Apply')).toHaveAttribute('aria-disabled', 'true');
        fireEvent.change(screen.getByTestId('host-editor'), { target: { value: '"web"' } });
        expect(action('Apply')).not.toHaveAttribute('aria-disabled');
        fireEvent.click(action('Apply'));
        expect(onCommitValues.mock.calls).toEqual([
          [r3Channel, { kind: 'expression', text: '"web"' }, 'none'],
        ]);
      });

      it.each<[string, ValueFieldData<FixtureOperator>, string]>([
        ['the operator the field holds', conditionField(AGE_OFFERS, single('<')), 'is less than'],
        [
          'the operator it repeats first',
          conditionField([...AGE_OFFERS, ...AGE_OFFERS], single('>')),
          'is greater than',
        ],
      ])('words a pending line with %s', (_, pendingField, words) => {
        renderEditing({
          initialEditing: r3Channel,
          valueField: () => pendingField,
          ...CHANNEL_COLUMNS,
        });
        expect(operatorButton()).toHaveTextContent(words);
        expect(card('r3').querySelector('li[data-pending]')).toHaveTextContent(
          new RegExp(`^channel ${words} `)
        );
      });
    });

    it('applies the draft in place from a press outside, with its operator', () => {
      const { onCommit } = renderEditing({
        initial: { kind: 'cell', rowId: 'r1', columnId: 'age' } satisfies SentenceSelection,
        initialEditing: r1Age,
        valueField: field,
      });
      fireEvent.change(editor(), { target: { value: '30' } });
      pressAway();
      expect(onCommit.mock.calls).toEqual([[r1Age, '30', 'none', '<']]);
      expect(document.querySelector('[data-condition-editor]')).toBeNull();
      expect(focusedStop()).toBe('r1:age');
    });

    it('keeps the edit open while focus moves anywhere, and commits once on a press outside', () => {
      const renderEditor = () => <textarea aria-label="expression" />;
      const { onCommit } = renderEditing({
        initialEditing: r1Age,
        valueField: field,
        renderEditor,
      });
      fireEvent.change(editor(), { target: { value: '30' } });
      for (const inside of [operatorButton(), screen.getByTestId('nl-editor-input')]) {
        fireEvent.blur(editor(), { relatedTarget: inside });
      }
      expect(onCommit).not.toHaveBeenCalled();
      expect(editor()).toHaveValue('30');
      fireEvent.blur(editor(), { relatedTarget: card('r2') });
      fireEvent.blur(editor());
      expect(onCommit).not.toHaveBeenCalled();
      pressAway();
      expect(onCommit.mock.calls).toEqual([[r1Age, '30', 'none', '<']]);
    });

    it.each<[string, Parameters<typeof pressOutside>[1]]>([
      ['a left click', {}],
      ['a middle click', { button: 1 }],
      ['a right click', { button: 2 }],
      ['a touch tap', { pointerType: 'touch' }],
    ])('applies the typed draft once from %s outside the popover, and runs nothing else', (_, init) => {
      const onOpenDecision = vi.fn();
      const onAdd = vi.fn();
      const { onCommit, onStartEdit, onClearCell, onCancel } = renderEditing({
        initial: { kind: 'cell', rowId: 'r1', columnId: 'age' } satisfies SentenceSelection,
        initialEditing: r1Age,
        onOpenDecision,
        onAddRule: onAdd,
      });
      fireEvent.change(editor(), { target: { value: '30' } });
      pressOutside(popover(), init);
      expect(onCommit.mock.calls).toEqual([[r1Age, '30', 'none']]);
      expect(screen.queryByTestId('nl-value-editor')).toBeNull();
      expect(screen.queryByRole('menu')).toBeNull();
      expect(
        [onStartEdit, onClearCell, onCancel, onOpenDecision, onAdd].map(
          (spy) => spy.mock.calls.length
        )
      ).toEqual([0, 0, 0, 0, 0]);
    });

    it('applies nothing from a press that starts inside the popover and is released outside it', () => {
      const { onCommit } = renderEditing({ initialEditing: r1Age });
      fireEvent.change(editor(), { target: { value: '30' } });
      fireEvent.pointerDown(editor(), { clientX: 5, clientY: 5 });
      fireEvent.mouseDown(editor(), { clientX: 5, clientY: 5 });
      fireEvent.click(popover(), { clientX: -10, clientY: -10, detail: 1 });
      expect(onCommit).not.toHaveBeenCalled();
      expect(editor()).toHaveValue('30');
    });

    it('keeps focus where it is on a press outside, which the backdrop takes', () => {
      renderEditing({ initialEditing: r1Age });
      expect(document.activeElement).toBe(editor());
      const at = { clientX: -10, clientY: -10 };
      expect(fireEvent.mouseDown(popover(), at)).toBe(false);
      expect(fireEvent.mouseDown(editor(), at)).toBe(true);
    });

    it('shows a pending line for a condition added from +, opens on it, and drops it on Cancel', () => {
      const { onCommit } = renderEditing({
        initialEditing: r3Channel,
        valueField: field,
        ...CHANNEL_COLUMNS,
      });
      const line = card('r3').querySelector<HTMLElement>('li[data-pending]');
      expect(line).toHaveTextContent(/^channel is greater than /);
      expect(
        within(card('r3')).queryByRole('button', { name: 'Remove channel from rule 3' })
      ).toBeNull();
      expect(editor()).toHaveValue('');
      expect(editor()).toHaveAccessibleName('Value');
      expect(conditionGroup()).toHaveAccessibleName('New channel condition, rule 3');
      fireEvent.click(screen.getByTestId('nl-editor-cancel'));
      expect(onCommit).not.toHaveBeenCalled();
      expect(card('r3').querySelector('li[data-pending]')).toBeNull();
      expect(card('r3').querySelector('[data-column-id="channel"]')).toBeNull();
    });

    it('words the pending line with the operator the select picks before Apply', () => {
      const { onCommit } = renderEditing({
        initialEditing: r3Channel,
        valueField: field,
        ...CHANNEL_COLUMNS,
        inputIds: ['channel'],
      });
      const pendingLine = () => card('r3').querySelector('li[data-pending]');
      pickOperator('is less than');
      expect(pendingLine()).toHaveTextContent(/^channel is less than /);
      expect(onCommit).not.toHaveBeenCalled();
      fireEvent.click(screen.getByTestId('nl-editor-cancel'));
      fireEvent.click(within(card('r3')).getByRole('button', { name: 'Add condition to rule 3' }));
      fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'channel' }));
      expect(pendingLine()).toHaveTextContent(/^channel is greater than /);
    });

    it('commits a pending condition only on a press outside, with its operator, and words it without a placeholder', () => {
      const { onCommit } = renderEditing({
        initialEditing: r3Channel,
        valueField: field,
        ...CHANNEL_COLUMNS,
      });
      fireEvent.change(editor(), { target: { value: '"web"' } });
      expect(onCommit).not.toHaveBeenCalled();
      pressAway();
      expect(onCommit.mock.calls).toEqual([[r3Channel, '"web"', 'none', '>']]);
      expect(card('r3').querySelector('li[data-pending]')).toBeNull();
    });

    it('words a pending line without an operator for a field only its expression shows', () => {
      renderEditing({
        initialEditing: r3Channel,
        valueField: () => ({ kind: 'expression', allowedValues: [], expression: '' }),
        ...CHANNEL_COLUMNS,
      });
      expect(card('r3').querySelector('li[data-pending]')).toHaveTextContent(
        /^channel Set a value$/
      );
    });

    describe('ranges and lists', () => {
      const SHAPED_OFFERS: readonly FixtureOffer[] = [
        { operator: '<', label: OPERATOR_WORDS['<'], shape: 'single' },
        { operator: 'between', label: OPERATOR_WORDS['between'], shape: 'range' },
        { operator: 'oneOf', label: OPERATOR_WORDS['oneOf'], shape: 'list' },
        { operator: 'noneOf', label: OPERATOR_WORDS['noneOf'], shape: 'list' },
      ];
      const COUNTRIES = ['"US"', '"CA"', '"MX"', '"GB"', '"DE"'];
      const BOTH_INCLUDED = { lowInclusive: true, highInclusive: true };
      const at = (rowId: string, columnId: string, index = 0): SentenceValueId => ({
        rowId,
        columnId,
        index,
      });
      const shapedField = (cell: SentenceCellId): ConditionField => {
        if (cell.rowId === 'm1' && cell.columnId === 'score') {
          return conditionField(SHAPED_OFFERS, {
            shape: 'range',
            operator: 'between',
            low: '700',
            high: '850',
            ends: BOTH_INCLUDED,
          });
        }
        if (cell.rowId === 'm1' && cell.columnId === 'country') {
          return conditionField(SHAPED_OFFERS, {
            shape: 'list',
            operator: 'oneOf',
            values: COUNTRIES,
          });
        }
        if (cell.rowId === 'm2' && cell.columnId === 'country') {
          return conditionField(SHAPED_OFFERS, {
            shape: 'list',
            operator: 'noneOf',
            values: ['"RU"', '"KP"'],
          });
        }
        const rule = MULTI_SENTENCE_RULES.find(({ rowId }) => rowId === cell.rowId);
        const token = rule && valueTokenOf(rule, { ...cell, index: 0 });
        return conditionField(SHAPED_OFFERS, single('<', token?.text ?? ''));
      };
      const renderShaped = (props: Omit<EditingHostProps, 'spies'> = {}) =>
        renderEditing({
          rules: MULTI_SENTENCE_RULES,
          ...MULTI_SENTENCE_COLUMNS,
          hitPolicy: MULTI_SENTENCE_POLICY,
          valueField: shapedField,
          ...props,
        });
      const end = (name: 'From' | 'To') => within(screen.getByRole('group', { name }));
      const endField = (name: 'From' | 'To') =>
        screen.getByTestId(name === 'From' ? 'nl-editor-low' : 'nl-editor-high');
      const included = (name: 'From' | 'To') =>
        end(name).getByRole('checkbox', { name: 'Included' });
      const openList = () => fireEvent.click(screen.getByTestId('nl-editor-list'));
      const closeList = openList;
      const box = (name: string) => screen.getByRole('checkbox', { name });
      const addField = () => screen.getByRole('textbox', { name: 'Add value' });

      it('edits both ends of a range and whether each is included in its sentence, focused on the clicked end', async () => {
        const { onCommitValues } = renderShaped({ initialEditing: at('m1', 'score', 1) });
        expect(operatorButton()).toHaveTextContent('is between');
        expect(endField('From')).toHaveValue('700');
        expect(endField('To')).toHaveValue('850');
        expect(document.activeElement).toBe(endField('To'));
        expect(included('From')).toBeChecked();
        expect(included('To')).toBeChecked();
        expect(await axe(conditionGroup())).toHaveNoViolations();
        fireEvent.change(endField('From'), { target: { value: '650' } });
        fireEvent.click(included('To'));
        expect(included('To')).not.toBeChecked();
        expect(onCommitValues).not.toHaveBeenCalled();
        fireEvent.keyDown(endField('From'), { key: 'Enter' });
        expect(onCommitValues.mock.calls).toEqual([
          [
            at('m1', 'score', 1),
            {
              kind: 'range',
              operator: 'between',
              low: '650',
              high: '850',
              ends: { lowInclusive: true, highInclusive: false },
            },
            'none',
          ],
        ]);
      });

      it('commits the held end once an end is emptied, on Enter', () => {
        const { onCommitValues } = renderShaped({ initialEditing: at('m1', 'score') });
        fireEvent.change(endField('To'), { target: { value: '' } });
        expect(screen.queryByTestId('nl-editor-bar')).not.toHaveTextContent('Enter both ends');
        fireEvent.keyDown(endField('From'), { key: 'Enter' });
        expect(onCommitValues.mock.calls).toEqual([
          [
            at('m1', 'score'),
            { kind: 'range', operator: 'between', low: '700', high: '850', ends: BOTH_INCLUDED },
            'none',
          ],
        ]);
      });

      it('turns a single value into a range from it, with a To twice the From and both ends included', () => {
        const { onCommitValues } = renderShaped({ initialEditing: at('m3', 'score') });
        pickOperator('is between');
        expect(onCommitValues.mock.calls).toEqual([
          [
            at('m3', 'score'),
            { kind: 'range', operator: 'between', low: '600', high: '1200', ends: BOTH_INCLUDED },
            'none',
          ],
        ]);
      });

      it("opens the operator list from a range's To field on Alt+ArrowDown, and carries its ends into a list", () => {
        const { onCommitValues } = renderShaped({ initialEditing: at('m1', 'score') });
        expect(endField('To')).toHaveAttribute('aria-keyshortcuts', 'Alt+ArrowDown Alt+ArrowUp');
        fireEvent.keyDown(endField('To'), { key: 'ArrowDown', altKey: true });
        fireEvent.click(screen.getByRole('menuitemradio', { name: 'is one of' }));
        expect(conditionGroup()).toBeInTheDocument();
        expect(onCommitValues).not.toHaveBeenCalled();
        expect(box('700')).toBeChecked();
        expect(box('850')).toBeChecked();
        expect(document.activeElement).toBe(box('700'));
      });

      it('edits a list as checkboxes of its values with a field that adds one, focused on the clicked value', async () => {
        const { onCommitValues } = renderShaped({ initialEditing: at('m1', 'country', 2) });
        expect(operatorButton()).toHaveTextContent('is one of');
        expect(document.activeElement).toBe(screen.getByTestId('nl-editor-list'));
        openList();
        expect(screen.getAllByRole('checkbox')).toHaveLength(5);
        for (const country of COUNTRIES) expect(box(country)).toBeChecked();
        expect(document.activeElement).toBe(box('"MX"'));
        expect(await axe(conditionGroup())).toHaveNoViolations();
        fireEvent.click(box('"MX"'));
        expect(box('"MX"')).not.toBeChecked();
        fireEvent.change(addField(), { target: { value: '"FR"' } });
        fireEvent.keyDown(addField(), { key: 'Enter' });
        expect(addField()).toHaveValue('');
        expect(box('"FR"')).toBeChecked();
        fireEvent.change(addField(), { target: { value: '"IT"' } });
        fireEvent.click(screen.getByRole('button', { name: 'Add value' }));
        expect(box('"IT"')).toBeChecked();
        expect(onCommitValues).not.toHaveBeenCalled();
        fireEvent.keyDown(addField(), { key: 'Enter' });
        expect(onCommitValues.mock.calls).toEqual([
          [
            at('m1', 'country', 2),
            {
              kind: 'list',
              operator: 'oneOf',
              values: ['"US"', '"CA"', '"GB"', '"DE"', '"FR"', '"IT"'],
            },
            'none',
          ],
        ]);
      });

      it.each<[string, () => void, string]>([
        ['a list', () => {}, '"RU"'],
        [
          'a range whose From was typed',
          () => {
            pickOperator('is between');
            fireEvent.change(endField('From'), { target: { value: '"XX"' } });
          },
          '"XX"',
        ],
      ])('checks and applies the value a single operator keeps from %s, outside the allowed values', (_, before, kept) => {
        const { onCommitValues } = renderShaped({
          initialEditing: at('m2', 'country'),
          valueField: (cell) => ({ ...shapedField(cell), allowedValues: ['"CN"'] }),
          refuse: true,
        });
        before();
        pickOperator('is less than');
        expect(onCommitValues.mock.lastCall).toEqual([
          at('m2', 'country'),
          { kind: 'single', operator: '<', value: kept },
          'none',
        ]);
        openMenu(screen.getByTestId('nl-editor-value'));
        const items = screen.getAllByRole('menuitemradio');
        expect(items.filter((item) => item.getAttribute('aria-checked') === 'true')).toEqual([
          screen.getByRole('menuitemradio', { name: kept }),
        ]);
        expect(screen.getByRole('menuitemradio', { name: kept })).toHaveAccessibleDescription(
          'Not one of the allowed values'
        );
        expect(screen.getByRole('menuitemradio', { name: '"CN"' })).toBeInTheDocument();
      });

      it("offers a list the column's allowed values with no field to add one, keeping a held value outside them marked", () => {
        const { onCommitValues } = renderShaped({
          initialEditing: at('m2', 'country'),
          valueField: (cell) => ({ ...shapedField(cell), allowedValues: ['"RU"', '"CN"'] }),
        });
        openList();
        const boxes = screen.getAllByRole('checkbox');
        expect(boxes.map((checkbox) => checkbox.getAttribute('aria-checked'))).toEqual([
          'true',
          'false',
          'true',
        ]);
        expect(boxes[2]).toBe(box('"KP"'));
        expect(box('"KP"')).toHaveAccessibleDescription('Not one of the allowed values');
        expect(screen.queryByRole('textbox')).toBeNull();
        fireEvent.click(box('"CN"'));
        closeList();
        expect(onCommitValues.mock.calls).toEqual([
          [
            at('m2', 'country'),
            { kind: 'list', operator: 'noneOf', values: ['"RU"', '"KP"', '"CN"'] },
            'none',
          ],
        ]);
      });

      it('keeps a list’s values in their sentence order, adding a checked one after them and putting a re-checked one back', () => {
        const { onCommitValues } = renderShaped({
          initialEditing: at('m2', 'country'),
          valueField: (cell) => ({
            ...shapedField(cell),
            held: { shape: 'list', operator: 'noneOf', values: ['"KP"', '"RU"'] },
            allowedValues: ['"RU"', '"CN"'],
          }),
        });
        pressAway();
        fireEvent.click(valueChip('m2', 'country'));
        fireEvent.click(box('"CN"'));
        fireEvent.click(box('"KP"'));
        fireEvent.click(box('"KP"'));
        closeList();
        expect(onCommitValues.mock.calls.map(([, commit]) => valuesOf(commit))).toEqual([
          ['"KP"', '"RU"'],
          ['"KP"', '"RU"', '"CN"'],
        ]);
      });

      it.each<[string, string[]]>([
        ['checking an allowed value', ['"CN"']],
        ['unchecking and re-checking a held value', ['"KP"', '"KP"']],
      ])('commits a list in its sentence order after %s', (_, clicks) => {
        const { onCommitValues } = renderShaped({
          initialEditing: at('m2', 'country'),
          valueField: (cell) => ({
            ...shapedField(cell),
            held: { shape: 'list', operator: 'noneOf', values: ['"KP"', '"RU"'] },
            allowedValues: ['"RU"', '"CN"'],
          }),
        });
        openList();
        for (const option of clicks) fireEvent.click(box(option));
        closeList();
        pressAway();
        expect(onCommitValues.mock.calls.map(([, commit]) => valuesOf(commit))).toEqual([
          clicks.includes('"CN"') ? ['"KP"', '"RU"', '"CN"'] : ['"KP"', '"RU"'],
        ]);
      });

      it("lists every value of a long list, past the sentence's +N more", () => {
        const countries = Array.from({ length: 25 }, (_, index) => `"Country ${index + 1}"`);
        renderShaped({
          rules: [longValueListRule(25)],
          initialEditing: at('long-list', 'country'),
          valueField: () =>
            conditionField(SHAPED_OFFERS, { shape: 'list', operator: 'oneOf', values: countries }),
        });
        openList();
        expect(screen.getAllByRole('checkbox')).toHaveLength(25);
        expect(box('"Country 25"')).toBeChecked();
      });

      it("draws no +N more after an entered long list's editor", () => {
        const countries = Array.from({ length: 25 }, (_, index) => `"Country ${index + 1}"`);
        renderShaped({
          rules: [longValueListRule(25)],
          initialEditing: at('long-list', 'country'),
          valueField: () =>
            conditionField(SHAPED_OFFERS, { shape: 'list', operator: 'oneOf', values: countries }),
        });
        expect(card('long-list').querySelector('[data-more-values]')).toBeNull();
      });

      it('keeps the last checked value checked, and commits it as the list', () => {
        const { onCommitValues } = renderShaped({ initialEditing: at('m2', 'country') });
        openList();
        fireEvent.click(box('"RU"'));
        fireEvent.click(box('"KP"'));
        expect(box('"KP"')).toBeChecked();
        pressAway();
        expect(onCommitValues.mock.calls).toEqual([
          [at('m2', 'country'), { kind: 'list', operator: 'noneOf', values: ['"KP"'] }, 'none'],
        ]);
      });

      it('toggles the box a press lands on, keeping the list open, though the press leaves focus nowhere, as Safari does, and Escape still cancels', async () => {
        const { onCommitValues, onCancel } = renderShaped({
          initialEditing: at('m1', 'country', 2),
        });
        openList();
        safariPress(box('"CA"'));
        expect(onCommitValues).not.toHaveBeenCalled();
        expect(box('"CA"')).not.toBeChecked();
        expect(document.activeElement).toBe(document.body);
        fireEvent.keyDown(document.body, { key: 'Escape' });
        expect(screen.queryByRole('checkbox')).toBeNull();
        expect(onCancel).not.toHaveBeenCalled();
        await waitFor(() =>
          expect(document.activeElement).toBe(screen.getByTestId('nl-editor-list'))
        );
        fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
        expect(onCancel).toHaveBeenCalledTimes(1);
      });

      it.each([
        ['box', () => included('To')],
        ['label', () => end('To').getByText('Included')],
      ])("toggles a range end's Included from a press on its %s, keeping the range open, though the press leaves focus nowhere, as Safari does, and Escape still cancels", (_, target) => {
        const { onCommitValues, onCancel } = renderShaped({ initialEditing: at('m1', 'score') });
        safariPress(target());
        expect(onCommitValues).not.toHaveBeenCalled();
        expect(included('To')).not.toBeChecked();
        expect(document.activeElement).toBe(document.body);
        fireEvent.keyDown(document.body, { key: 'Escape' });
        expect(onCancel).toHaveBeenCalledTimes(1);
      });

      it.each<[string, () => void]>([
        ['closing the list', () => closeList()],
        ['a press outside', () => pressAway()],
      ])('applies the text left in Add value with the list on %s', (_, settle) => {
        const { onCommitValues } = renderShaped({ initialEditing: at('m2', 'country') });
        openList();
        act(() => addField().focus());
        fireEvent.change(addField(), { target: { value: ' "FR" ' } });
        settle();
        expect(onCommitValues.mock.calls.map(([, commit]) => valuesOf(commit))).toEqual([
          ['"RU"', '"KP"', '"FR"'],
        ]);
      });

      it('keeps focus in Add value from a press on its + button, adding the text', () => {
        const { onCommitValues } = renderShaped({ initialEditing: at('m2', 'country') });
        openList();
        act(() => addField().focus());
        fireEvent.change(addField(), { target: { value: '"FR"' } });
        safariPress(screen.getByRole('button', { name: 'Add value' }));
        expect(document.activeElement).toBe(addField());
        expect(addField()).toHaveValue('');
        expect(box('"FR"')).toBeChecked();
        expect(onCommitValues).not.toHaveBeenCalled();
      });

      it('opens Edit expression on a whole range the host gives, applying it as it opened unchanged', () => {
        const { onCommitValues } = renderShaped({
          initialEditing: at('m1', 'score', 1),
          valueField: (cell) => ({ ...shapedField(cell), expression: '[700..850]' }),
          renderEditor: ({ value, ariaLabel }) => (
            <input aria-label={ariaLabel} data-testid="host-editor" defaultValue={value} />
          ),
        });
        openExpression();
        expect(screen.getByTestId('host-editor')).toHaveValue('[700..850]');
        fireEvent.click(action('Apply'));
        expect(onCommitValues.mock.calls).toEqual([
          [
            at('m1', 'score', 1),
            { kind: 'range', operator: 'between', low: '700', high: '850', ends: BOTH_INCLUDED },
            'none',
          ],
        ]);
      });
    });
  });
  describe('column popover', () => {
    let uninstallInertness: () => void = () => {};
    beforeAll(() => {
      uninstallInertness = installModalInertness();
    });
    afterAll(() => uninstallInertness());
    const AGE_FIELD: ColumnFieldData<FixtureType> = {
      kind: 'input',
      label: 'age',
      expression: 'applicant.age',
      type: 'text',
    };
    const FIELDS: Record<string, ColumnFieldData<FixtureType>> = {
      age: AGE_FIELD,
      risk: {
        kind: 'output',
        label: 'risk',
        name: 'risk',
        nameRequired: false,
        type: 'text',
        allowedValues: '"high", "low"',
      },
    };
    const columnEdit = (
      overrides: Partial<ColumnEdit<FixtureType>> = {}
    ): ColumnEdit<FixtureType> => ({
      field: (columnId) => FIELDS[columnId] ?? AGE_FIELD,
      onCommit: vi.fn(),
      ...overrides,
    });
    const pill = (name: string) =>
      within(screen.getByTestId('nl-bands')).getByRole('button', { name });
    const popover = () => screen.getByTestId('nl-column-editor');
    const openForm = (name: string) => {
      fireEvent.click(pill(name));
      fireEvent.click(inPopover().getByRole('button', { name: 'Edit' }));
    };
    const inPopover = () => within(popover());
    const field = (name: string) => inPopover().getByRole('textbox', { name }) as HTMLInputElement;
    const typeSelect = () => inPopover().getByRole('combobox', { name: 'Data type' });
    const action = (name: string) => inPopover().getByRole('button', { name });
    const renderColumns = (overrides: Partial<ColumnEdit<FixtureType>> = {}) => {
      const column = columnEdit(overrides);
      renderEditing({ column });
      return column;
    };

    it('keeps the pills plain without column editing', () => {
      renderEditing();
      expect(within(screen.getByTestId('nl-bands')).queryAllByRole('button')).toEqual([]);
    });

    it("opens an input's card from its pill with its type, values and readers, and Rename opens its form", () => {
      renderEditing({ column: columnEdit() });
      fireEvent.click(pill('age'));
      expect(screen.getByRole('dialog', { name: 'Input · age' })).toBe(popover());
      expect(inPopover().getByText('Text')).toBeInTheDocument();
      expect(inPopover().getByText('Any')).toBeInTheDocument();
      expect(inPopover().getByText('Read by')).toBeInTheDocument();
      expect(inPopover().getByText('3 rules')).toBeInTheDocument();
      expect(inPopover().queryByRole('textbox')).toBeNull();
      fireEvent.click(action('Edit'));
      expect(field('Label')).toHaveValue('age');
      expect(document.activeElement).toBe(field('Label'));
    });

    it("shows an output's card with its allowed values and the rules that set it, not readers", () => {
      renderColumns({ onRemove: vi.fn() });
      fireEvent.click(pill('risk'));
      expect(inPopover().getByText('"high", "low"')).toBeInTheDocument();
      expect(inPopover().queryByText('Read by')).toBeNull();
      expect(inPopover().getByText('Set by')).toBeInTheDocument();
      expect(inPopover().getByText('3 rules')).toBeInTheDocument();
      expect(action('Remove output')).toBeInTheDocument();
    });

    it('counts only the rules that set an output on its card, leaving out a rule with an empty outcome', () => {
      const rules = GRID_SENTENCE_RULES.map((rule, index) =>
        index < GRID_SENTENCE_RULES.length - 1
          ? rule
          : {
              ...rule,
              heading: rule.heading.map((part) =>
                typeof part !== 'string' && part.kind === 'value' ? { ...part, text: '' } : part
              ),
            }
      );
      renderEditing({ column: columnEdit(), rules });
      fireEvent.click(pill('risk'));
      expect(inPopover().getByText('2 rules')).toBeInTheDocument();
    });

    it("offers Remove only with the host's onRemove, which removes the column and closes the card", () => {
      const onRemove = vi.fn();
      renderColumns({ onRemove });
      fireEvent.click(pill('age'));
      fireEvent.click(action('Remove input'));
      expect(onRemove.mock.calls).toEqual([['age']]);
      expect(screen.queryByTestId('nl-column-editor')).toBeNull();
      cleanup();
      renderColumns();
      fireEvent.click(pill('age'));
      expect(inPopover().queryByRole('button', { name: /^Remove/ })).toBeNull();
    });

    it('moves focus to the next pill after Remove, and keeps it on the pill when the host keeps the column', () => {
      const spies: EditSpies = {
        onSelect: vi.fn(),
        onStartEdit: vi.fn(),
        onCommit: vi.fn(),
        onCommitValues: vi.fn(),
        onCancel: vi.fn(),
        onClearCell: vi.fn(),
      };
      const RemovingHost = () => {
        const [inputs, setInputs] = useState(GRID_SENTENCE_COLUMNS.inputs);
        const onRemove = (columnId: string) =>
          setInputs((current) => current.filter((item) => item.id !== columnId));
        return <EditingHost spies={spies} inputs={inputs} column={columnEdit({ onRemove })} />;
      };
      render(<RemovingHost />);
      fireEvent.click(pill('age'));
      fireEvent.click(action('Remove input'));
      expect(
        within(screen.getByTestId('nl-bands')).queryByRole('button', { name: 'age' })
      ).toBeNull();
      expect(document.activeElement).toBe(pill('income'));
      cleanup();
      renderColumns({ onRemove: vi.fn() });
      fireEvent.click(pill('age'));
      fireEvent.click(action('Remove input'));
      expect(document.activeElement).toBe(pill('age'));
    });

    it('moves focus to another band after Remove of its last input', () => {
      const spies: EditSpies = {
        onSelect: vi.fn(),
        onStartEdit: vi.fn(),
        onCommit: vi.fn(),
        onCommitValues: vi.fn(),
        onCancel: vi.fn(),
        onClearCell: vi.fn(),
      };
      const RemovingHost = () => {
        const [inputs, setInputs] = useState(GRID_SENTENCE_COLUMNS.inputs.slice(0, 1));
        const onRemove = (columnId: string) =>
          setInputs((current) => current.filter((item) => item.id !== columnId));
        return <EditingHost spies={spies} inputs={inputs} column={columnEdit({ onRemove })} />;
      };
      render(<RemovingHost />);
      fireEvent.click(pill('age'));
      fireEvent.click(action('Remove input'));
      expect(document.activeElement).toBe(pill('risk'));
    });

    it('closes the card on Escape and returns focus to its pill, from the keyboard alone', async () => {
      const user = userEvent.setup();
      renderColumns();
      act(() => pill('age').focus());
      await user.keyboard('{Enter}');
      expect(document.activeElement).toBe(action('Edit'));
      await user.keyboard('{Enter}');
      expect(field('Label')).toBeInTheDocument();
      await user.keyboard('{Escape}');
      expect(screen.queryByTestId('nl-column-editor')).toBeNull();
      expect(document.activeElement).toBe(pill('age'));
    });

    it("opens an input's popover from its pill, titled by its kind and name, over its label, expression and type, with no allowed values", async () => {
      const { container } = renderEditing({ column: columnEdit() });
      expect(pill('age')).toHaveAttribute('aria-expanded', 'false');
      openForm('age');
      expect(pill('age')).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('dialog', { name: 'Input · age' })).toBe(popover());
      expect(inPopover().getByText('Input · age')).toBeInTheDocument();
      expect(field('Label')).toHaveValue('age');
      expect(document.activeElement).toBe(field('Label'));
      expect(field('Input expression')).toHaveValue('applicant.age');
      expect(field('Input expression')).toBeRequired();
      expect(typeSelect()).toHaveTextContent('Text');
      expect(inPopover().queryByLabelText('Allowed values')).toBeNull();
      expect(
        inPopover()
          .getAllByRole('button')
          .map((button) => button.textContent)
      ).toEqual(['Cancel', 'Apply']);
      expect(screen.queryByTestId('nl-value-editor')).toBeNull();
      expect(await axe(container)).toHaveNoViolations();
    });

    it('opens the popover of a column picked from the +N more list, its pill shown in the band while it is open', async () => {
      const inputs = ['a', 'b', 'c', 'd', 'e'].map((id) => ({
        id,
        name: id,
        type: 'text' as const,
      }));
      renderEditing({ column: columnEdit(), inputs });
      await userEvent.click(
        within(screen.getByTestId('nl-bands')).getByRole('button', { name: '+2 more' })
      );
      await userEvent.click(screen.getByRole('button', { name: 'e' }));
      expect(pill('e')).toHaveAttribute('aria-expanded', 'true');
      expect(inPopover().getByRole('button', { name: 'Edit' })).toBeInTheDocument();
      await userEvent.click(inPopover().getByRole('button', { name: 'Edit' }));
      expect(field('Label')).toHaveValue('age');
      expect(document.activeElement).toBe(field('Label'));
    });

    it('returns focus to +1 more when the popover of a fourth column picked from it closes', async () => {
      const inputs = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id, type: 'text' as const }));
      renderEditing({ column: columnEdit(), inputs });
      await userEvent.click(
        within(screen.getByTestId('nl-bands')).getByRole('button', { name: '+1 more' })
      );
      await userEvent.click(screen.getByRole('button', { name: 'd' }));
      expect(pill('d')).toHaveAttribute('aria-expanded', 'true');
      await userEvent.keyboard('{Escape}');
      expect(document.activeElement).toBe(
        within(screen.getByTestId('nl-bands')).getByRole('button', { name: '+1 more' })
      );
    });

    it("titles a column's popover with its type's glyph, and offers each of the host's types with its own", () => {
      renderEditing({
        column: columnEdit({ field: () => ({ ...AGE_FIELD, type: 'number' }) }),
        inputs: GRID_SENTENCE_COLUMNS.inputs.map((column) => ({ ...column, type: 'number' })),
      });
      openForm('age');
      const header = inPopover().getByText('Input · age').parentElement;
      expect(header?.querySelector('svg')?.getAttribute('class')).toBe('lucide lucide-hash');
      expect(typeSelect().querySelector('svg')?.getAttribute('class')).toBe('lucide lucide-hash');
      fireEvent.click(typeSelect());
      fireEvent.click(screen.getByRole('option', { name: 'Text' }));
      expect(typeSelect().querySelector('svg')?.getAttribute('class')).toBe('lucide lucide-type');
    });

    it("names an output's binding as its output name, required only when the host says so", () => {
      renderColumns();
      openForm('risk');
      expect(inPopover().getByText('Output · risk')).toBeInTheDocument();
      expect(field('Output name')).toHaveValue('risk');
      expect(field('Output name')).not.toBeRequired();
      expect(field('Allowed values')).toHaveValue('"high", "low"');
    });

    it('opens the card from Enter or Space on the pill, and closes from it again', async () => {
      const user = userEvent.setup();
      renderColumns();
      act(() => pill('age').focus());
      await user.keyboard('{Enter}');
      expect(popover()).toBeInTheDocument();
      expect(inPopover().queryByRole('textbox')).toBeNull();
      await user.keyboard('{Escape}');
      expect(screen.queryByTestId('nl-column-editor')).toBeNull();
      expect(document.activeElement).toBe(pill('age'));
      await user.keyboard(' ');
      expect(popover()).toBeInTheDocument();
      fireEvent.click(pill('age'));
      expect(screen.queryByTestId('nl-column-editor')).toBeNull();
    });

    it('applies only the changed fields from Apply, with the picked type, and returns focus to the pill', () => {
      const { onCommit } = renderColumns();
      openForm('risk');
      fireEvent.change(field('Label'), { target: { value: '  Risk  ' } });
      fireEvent.click(typeSelect());
      fireEvent.click(screen.getByRole('option', { name: 'Number' }));
      expect(typeSelect()).toHaveTextContent('Number');
      expect(field('Allowed values')).toHaveAttribute('placeholder', 'e.g. 10, 20');
      fireEvent.click(action('Apply'));
      expect(vi.mocked(onCommit).mock.calls).toEqual([
        ['risk', { kind: 'output', label: 'Risk', type: 'number' }],
      ]);
      expect(screen.queryByTestId('nl-column-editor')).toBeNull();
      expect(document.activeElement).toBe(pill('risk'));
    });

    it('applies on Enter in a field, never mid-composition', () => {
      const { onCommit } = renderColumns();
      openForm('risk');
      fireEvent.change(field('Output name'), { target: { value: 'riskLevel' } });
      fireEvent.change(field('Allowed values'), { target: { value: '"high"' } });
      fireEvent.keyDown(field('Allowed values'), { key: 'Enter', isComposing: true });
      expect(onCommit).not.toHaveBeenCalled();
      fireEvent.keyDown(field('Allowed values'), { key: 'Enter' });
      expect(vi.mocked(onCommit).mock.calls).toEqual([
        ['risk', { kind: 'output', name: 'riskLevel', allowedValues: '"high"' }],
      ]);
      expect(document.activeElement).toBe(pill('risk'));
    });

    it('closes without a commit when nothing changed', () => {
      const { onCommit } = renderColumns();
      openForm('age');
      fireEvent.keyDown(field('Label'), { key: 'Enter' });
      expect(onCommit).not.toHaveBeenCalled();
      expect(screen.queryByTestId('nl-column-editor')).toBeNull();
    });

    it('cancels from Cancel or Escape back to the pill, keeping Escape in an open type list to the list', () => {
      const { onCommit } = renderColumns();
      openForm('age');
      fireEvent.change(field('Label'), { target: { value: 'Age' } });
      fireEvent.click(action('Cancel'));
      expect(screen.queryByTestId('nl-column-editor')).toBeNull();
      expect(document.activeElement).toBe(pill('age'));
      openForm('age');
      expect(field('Label')).toHaveValue('age');
      fireEvent.click(typeSelect());
      fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape' });
      expect(popover()).toBeInTheDocument();
      fireEvent.keyDown(field('Label'), { key: 'Escape' });
      expect(screen.queryByTestId('nl-column-editor')).toBeNull();
      expect(onCommit).not.toHaveBeenCalled();
    });

    it('opens as a modal dialog, leaving Tab and Shift+Tab to the browser', () => {
      const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
      onTestFinished(() => showModal.mockRestore());
      renderColumns({ onMoreProperties: vi.fn() });
      openForm('age');
      expect(popover().tagName).toBe('DIALOG');
      expect(showModal.mock.contexts).toEqual([popover()]);
      act(() => action('Apply').focus());
      expect(fireEvent.keyDown(action('Apply'), { key: 'Tab' })).toBe(true);
      expect(fireEvent.keyDown(field('Label'), { key: 'Tab', shiftKey: true })).toBe(true);
      expect(popover()).toBeInTheDocument();
    });

    it('closes without a commit on a press outside, and stays open on a press inside', () => {
      const { onCommit } = renderColumns();
      openForm('age');
      fireEvent.change(field('Label'), { target: { value: 'Age' } });
      fireEvent.pointerDown(field('Label'));
      fireEvent.click(field('Label'));
      expect(popover()).toBeInTheDocument();
      pressOutside(popover());
      expect(screen.queryByTestId('nl-column-editor')).toBeNull();
      expect(document.activeElement).not.toBe(pill('age'));
      expect(onCommit).not.toHaveBeenCalled();
    });

    it('refuses Apply while a required binding is empty, and says why', () => {
      const { onCommit } = renderColumns();
      openForm('age');
      fireEvent.change(field('Input expression'), { target: { value: '  ' } });
      expect(field('Input expression')).toHaveAttribute('aria-invalid', 'true');
      expect(field('Input expression')).toHaveAccessibleDescription(
        'This input column has no expression'
      );
      expect(action('Apply')).toBeDisabled();
      fireEvent.keyDown(field('Input expression'), { key: 'Enter' });
      expect(onCommit).not.toHaveBeenCalled();
      expect(popover()).toBeInTheDocument();
    });

    it('refuses Apply while the label is empty, and says why', () => {
      const column = renderColumns();
      openForm('age');
      fireEvent.change(field('Label'), { target: { value: '   ' } });
      expect(action('Apply')).toBeDisabled();
      expect(field('Label')).toHaveAttribute('aria-invalid', 'true');
      expect(field('Label')).toHaveAccessibleDescription('Enter a label');
      fireEvent.keyDown(field('Label'), { key: 'Enter' });
      expect(column.onCommit).not.toHaveBeenCalled();
    });

    it('keeps the popover open from a press off its fields or on a label that leaves focus nowhere, as Safari does, and Escape still cancels it', () => {
      const column = renderColumns();
      openForm('age');
      safariPress(inPopover().getByText('Input · age'));
      expect(document.activeElement).toBe(document.body);
      safariPress(inPopover().getByText('Input expression'));
      expect(popover()).toBeInTheDocument();
      {
        const focused = document.activeElement;
        if (focused instanceof HTMLElement) act(() => focused.blur());
      }
      press('Escape');
      expect(screen.queryByTestId('nl-column-editor')).toBeNull();
      expect(column.onCommit).not.toHaveBeenCalled();
    });

    it("offers More properties only with the host's action, which closes the popover", () => {
      const onMoreProperties = vi.fn();
      const { onCommit } = renderColumns({ onMoreProperties });
      openForm('risk');
      fireEvent.click(action('More properties'));
      expect(onMoreProperties.mock.calls).toEqual([['risk']]);
      expect(onCommit).not.toHaveBeenCalled();
      expect(screen.queryByTestId('nl-column-editor')).toBeNull();
      expect(document.activeElement).not.toBe(pill('risk'));
    });

    it("offers an output's allowed values, its placeholder its type's example", () => {
      renderColumns();
      openForm('risk');
      expect(field('Allowed values')).toHaveValue('"high", "low"');
      expect(field('Allowed values')).toHaveAttribute('placeholder', 'e.g. "web", "app"');
      expect(field('Allowed values')).toHaveAccessibleDescription(
        'Separate values with commas, and write each one as the example shows.'
      );
    });

    it("lets a column of a type the host's types lack pick one of them", () => {
      const { onCommit } = renderColumns({ field: () => ({ ...AGE_FIELD, type: 'date' }) });
      openForm('age');
      fireEvent.click(typeSelect());
      expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
        'Text',
        'Number',
      ]);
      fireEvent.click(screen.getByRole('option', { name: 'Number' }));
      fireEvent.click(action('Apply'));
      expect(vi.mocked(onCommit).mock.calls).toEqual([['age', { kind: 'input', type: 'number' }]]);
    });

    it.each<[string, readonly ColumnTypeOption<FixtureType>[]]>([
      ['reordered', [...COLUMN_TYPES].reverse()],
      ['shrunk', COLUMN_TYPES.slice(0, 1)],
    ])("keeps the column's type while the host's types are %s under the open popover, committing nothing unchanged", (_, types) => {
      const column = columnEdit();
      const { rerender, onSelect, onStartEdit, onCommit, onCommitValues, onCancel, onClearCell } =
        renderEditing({ column });
      openForm('age');
      rerender(
        <EditingHost
          spies={{ onSelect, onStartEdit, onCommit, onCommitValues, onCancel, onClearCell }}
          column={column}
          columnTypes={types}
        />
      );
      expect(typeSelect()).toHaveTextContent('Text');
      fireEvent.click(action('Apply'));
      expect(column.onCommit).not.toHaveBeenCalled();
    });

    it('commits a type picked before the host shrinks its types, and nothing for a repeat of the held one', () => {
      const repeated: ColumnTypeOption<FixtureType>[] = [
        ...COLUMN_TYPES,
        { type: 'text', label: 'Text again', icon: null, example: 'x' },
      ];
      const column = columnEdit();
      const { rerender, onSelect, onStartEdit, onCommit, onCommitValues, onCancel, onClearCell } =
        renderEditing({ column, columnTypes: repeated });
      openForm('age');
      fireEvent.click(typeSelect());
      fireEvent.click(screen.getByRole('option', { name: 'Text again' }));
      fireEvent.click(action('Apply'));
      expect(column.onCommit).not.toHaveBeenCalled();
      openForm('age');
      fireEvent.click(typeSelect());
      fireEvent.click(screen.getByRole('option', { name: 'Number' }));
      rerender(
        <EditingHost
          spies={{ onSelect, onStartEdit, onCommit, onCommitValues, onCancel, onClearCell }}
          column={column}
          columnTypes={COLUMN_TYPES.slice(0, 1)}
        />
      );
      fireEvent.click(action('Apply'));
      expect(vi.mocked(column.onCommit).mock.calls).toEqual([
        ['age', { kind: 'input', type: 'number' }],
      ]);
    });

    it('closes once the host has no field for the open column', () => {
      const fields = { current: true };
      const column = columnEdit({ field: () => (fields.current ? AGE_FIELD : undefined) });
      const { rerender, onSelect, onStartEdit, onCommit, onCommitValues, onCancel, onClearCell } =
        renderEditing({ column });
      openForm('age');
      expect(popover()).toBeInTheDocument();
      fields.current = false;
      rerender(
        <EditingHost
          spies={{ onSelect, onStartEdit, onCommit, onCommitValues, onCancel, onClearCell }}
          column={column}
        />
      );
      expect(screen.queryByTestId('nl-column-editor')).toBeNull();
      expect(pill('age')).toHaveAttribute('aria-expanded', 'false');
    });

    it('closes once the column is gone', () => {
      const column = columnEdit();
      const { rerender, onSelect, onStartEdit, onCommit, onCommitValues, onCancel, onClearCell } =
        renderEditing({ column });
      openForm('age');
      rerender(
        <EditingHost
          spies={{ onSelect, onStartEdit, onCommit, onCommitValues, onCancel, onClearCell }}
          column={column}
          {...GRID_SENTENCE_COLUMNS}
          inputs={GRID_SENTENCE_COLUMNS.inputs.filter((c) => c.id !== 'age')}
        />
      );
      expect(screen.queryByTestId('nl-column-editor')).toBeNull();
    });
  });

  describe('conditions', () => {
    const ConditionsHost = ({ onClearCell }: { onClearCell: FixtureEdit['onClearCell'] }) => {
      const [selected, setSelected] = useState<SentenceSelection | null>(null);
      return view({ edit: editWith({ onClearCell }), selected, onSelect: setSelected });
    };
    const renderConditions = (onClearCell: FixtureEdit['onClearCell'] = vi.fn()) => {
      render(<ConditionsHost onClearCell={onClearCell} />);
    };
    const condition = (rowId: string, columnId: string) => {
      const found = card(rowId).querySelector<HTMLElement>(`[data-condition="${columnId}"]`);
      if (!found) throw new Error(`no condition ${columnId} in ${rowId}`);
      return found;
    };
    const removes = (rowId: string) =>
      card(rowId).querySelectorAll<HTMLElement>('[data-rule-action="clear"]');
    const button = (rowId: string, name: string) =>
      within(card(rowId)).getByRole('button', { name });
    const removeOf = (rowId: string, columnId: string, name: string) => {
      fireEvent.click(condition(rowId, columnId));
      return button(rowId, name);
    };

    it.each<[string, FixtureEdit['onClearCell'], string]>([
      [
        'announces a refused clear in its words',
        () => ({ reason: 'not-a-value' }),
        'Not saved: Debt Ratio cannot be empty.',
      ],
      ['announces nothing for an accepted clear', () => undefined, ''],
    ])('%s', (_, onClearCell, announced) => {
      renderConditions(onClearCell);
      fireEvent.click(removeOf('m1', 'debt', 'Remove Debt Ratio from rule 1'));
      expect(screen.getByTestId('nl-live').textContent).toBe(announced);
    });

    it("clears a list line's condition from its remove action, and each of a lead's from its own", () => {
      const onClearCell = vi.fn();
      renderConditions(onClearCell);
      fireEvent.click(removeOf('m1', 'debt', 'Remove Debt Ratio from rule 1'));
      fireEvent.click(removeOf('m3', 'channel', 'Remove Channel from rule 3'));
      fireEvent.click(removeOf('m3', 'score', 'Remove Credit Score from rule 3'));
      expect(onClearCell.mock.calls).toEqual([
        [{ rowId: 'm1', columnId: 'debt' }],
        [{ rowId: 'm3', columnId: 'channel' }],
        [{ rowId: 'm3', columnId: 'score' }],
      ]);
    });

    const removeIn = (rowId: string, columnId: string) =>
      condition(rowId, columnId).querySelector<HTMLElement>(':scope > [data-rule-action="clear"]');

    it('ends each condition of the selected rule with its remove button, shown at rest only on the selected one and else on hover', () => {
      renderConditions();
      const onHover = 'group-hover/condition:max-w-none';
      expect(removes('m3')).toHaveLength(0);
      fireEvent.click(condition('m3', 'score'));
      expect(removes('m3')).toHaveLength(2);
      expect(removeIn('m3', 'score')).not.toHaveClass('max-w-0');
      expect(removeIn('m3', 'channel')).toHaveClass('max-w-0', onHover);
      expect(removeIn('m3', 'score')?.closest('[data-line-end]')).toBeNull();
      expect(condition('m3', 'score')).toHaveClass('group/condition');
    });

    it("tab-stops each remove button of the selected rule right after its condition's values, and none of other rules", () => {
      renderConditions();
      fireEvent.click(condition('m3', 'score'));
      const stops = innerTabStops('m3');
      for (const columnId of ['score', 'channel']) {
        const remove = removeIn('m3', columnId);
        const values = [...condition('m3', columnId).querySelectorAll('[data-stop][tabindex="0"]')];
        expect(remove).toHaveAttribute('tabindex', '0');
        expect(stops.indexOf(remove as HTMLElement)).toBe(
          stops.indexOf(values.at(-1) as Element) + 1
        );
      }
      expect(card('m1').querySelector('[data-rule-action="clear"][tabindex="0"]')).toBeNull();
    });

    it('clears an unselected condition from its hover remove button without opening the editor', () => {
      const onClearCell = vi.fn();
      renderConditions(onClearCell);
      fireEvent.click(condition('m3', 'score'));
      const remove = removeIn('m3', 'channel');
      if (!remove) throw new Error('no remove button');
      fireEvent.click(remove);
      expect(onClearCell).toHaveBeenCalledWith({ rowId: 'm3', columnId: 'channel' });
      expect(document.querySelector('[data-testid="nl-editor"]')).toBeNull();
    });

    it('shows the remove action at rest only on the selected condition line', () => {
      renderConditions();
      fireEvent.click(condition('m1', 'debt'));
      const lines = [...card('m1').querySelectorAll<HTMLElement>('li[data-column-id]')];
      expect(lines.length).toBeGreaterThan(1);
      for (const line of lines) {
        const inLine = line.querySelectorAll<HTMLElement>('[data-rule-action="clear"]');
        expect(inLine).toHaveLength(1);
        for (const remove of inLine) {
          expect(remove.classList.contains('max-w-0')).toBe(line.dataset.columnId !== 'debt');
          expect(remove).toHaveClass('text-foreground-de-emp');
        }
      }
    });

    it('clears a selected cell on Delete or Backspace, an input or an output alike', () => {
      const onClearCell = vi.fn();
      renderSelectable({
        rules: MULTI_SENTENCE_RULES,
        initial: { kind: 'cell', rowId: 'm3', columnId: 'channel' } satisfies SentenceSelection,
        edit: editWith({ onClearCell }),
      });
      act(() => valueChip('m3', 'channel').focus());
      expect(press('Delete')).toBe(false);
      press('Home');
      press('ArrowRight');
      expect(focusedStop()).toBe('m3:decision');
      expect(press('Backspace')).toBe(false);
      press('Home');
      expect(press('Delete')).toBe(true);
      expect(onClearCell.mock.calls).toEqual([
        [{ rowId: 'm3', columnId: 'channel' }],
        [{ rowId: 'm3', columnId: 'decision' }],
      ]);
    });

    it('opens the inputs a rule has no condition on from +, and edits one on its pending line', () => {
      const { onSelect } = renderEditing({
        inputIds: ['age', 'income'],
        initial: { kind: 'rule', rowId: 'r3' } satisfies SentenceSelection,
      });
      const add = button('r3', 'Add condition to rule 3');
      expect(add).toHaveAttribute('aria-haspopup', 'menu');
      const frame = screen.getByTestId('nl');
      Object.defineProperty(frame, 'clientWidth', { value: 800 });
      Object.defineProperty(frame, 'clientHeight', { value: 400 });
      const boxes = vi
        .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
        .mockImplementation(function (this: HTMLElement) {
          return this.closest('[data-pending]') && this.dataset.kind === 'value'
            ? { ...rect(300, 380), top: 130, bottom: 154 }
            : rect(0, 0);
        });
      fireEvent.click(add);
      const menu = screen.getByRole('menu');
      expect(menu).toHaveAttribute('aria-label', 'Add condition to rule 3');
      expect(
        within(menu)
          .getAllByRole('menuitem')
          .map((item) => item.textContent)
      ).toEqual(['income']);
      fireEvent.click(within(menu).getByRole('menuitem', { name: 'income' }));
      expect(onSelect.mock.calls).toEqual([[{ kind: 'cell', rowId: 'r3', columnId: 'income' }]]);
      const input = editor();
      expect(input).toHaveValue('');
      expect(input).toHaveAccessibleName('New income condition, rule 3');
      expect(screen.getByTestId('nl-value-editor')).toHaveStyle({ top: '154px', left: '300px' });
      boxes.mockRestore();
      expect(document.activeElement).toBe(input);
      fireEvent.keyDown(input, { key: 'Escape' });
      expect(document.activeElement).toBe(add);
      expect(add.tabIndex).toBe(0);
    });

    it('returns focus to + when a new condition is cancelled with nothing selected', () => {
      renderEditing({
        initialEditing: { rowId: 'r3', columnId: 'income', index: 0 },
      });
      fireEvent.keyDown(editor(), { key: 'Escape' });
      expect(document.activeElement).toBe(button('r3', 'Add condition to rule 3'));
    });

    const [withRegion, regionId] = tableWithNewInput(EDITABLE_TABLE);
    const FOUR_LINES = tableWithValue(
      withRegion,
      { rowId: 'r2', columnId: regionId, index: 0 },
      '"EU"'
    );

    interface TableHostProps {
      initial: SentenceSelection | null;
      start?: EditableTable;
      late?: boolean;
    }

    const TableHost = ({ initial, start = EDITABLE_TABLE, late = false }: TableHostProps) => {
      const [table, setTable] = useState(start);
      const [selected, setSelected] = useState(initial);
      const [editing, setEditing] = useState<SentenceValueId | null>(null);
      return view({
        rules: wordedRules(table),
        ...tableColumns(table),
        hitPolicy: GRID_SENTENCE_POLICY,
        selected,
        onSelect: setSelected,
        edit: editWith({
          editing,
          onStartEdit: setEditing,
          onDeleteRule: (rowId) => setTable((current) => tableWithoutRule(current, rowId)),
          onCommit: (value, commit) => {
            const [text = ''] = valuesOf(commit);
            setTable((current) =>
              text === '' ? tableWithoutCell(current, value) : tableWithValue(current, value, text)
            );
            setEditing(null);
          },
          onClearCell: (cell) => {
            const clear = () => setTable((current) => tableWithoutCell(current, cell));
            if (late) later(clear);
            else clear();
          },
          inputIds: table.inputs.map((input) => input.id),
        }),
      });
    };

    it.each<[string, SentenceCellId, boolean]>([
      ['its last line', { rowId: 'r2', columnId: 'channel' }, false],
      ['its lead', { rowId: 'r1', columnId: 'age' }, false],
      ['its last line, a moment later', { rowId: 'r2', columnId: 'channel' }, true],
      ['its lead, a moment later', { rowId: 'r1', columnId: 'age' }, true],
    ])('keeps focus on the rule after Delete removes its condition from %s', async (_, cell, late) => {
      render(<TableHost initial={{ kind: 'cell', ...cell }} late={late} />);
      act(() => valueChip(cell.rowId, cell.columnId).focus());
      press('Delete');
      await settleLater();
      expect(card(cell.rowId).querySelector(`[data-column-id="${cell.columnId}"]`)).toBeNull();
      expect(document.activeElement).toBe(card(cell.rowId));
      expect(card(cell.rowId)).toHaveAttribute('tabindex', '0');
    });

    it('keeps focus on the rule after Delete removes its lead condition in a shadow root', () => {
      const host = document.body.appendChild(document.createElement('div'));
      const shadow = host.attachShadow({ mode: 'open' });
      const container = shadow.appendChild(document.createElement('div'));
      render(<TableHost initial={{ kind: 'cell', rowId: 'r1', columnId: 'age' }} />, { container });
      const row = within(container).getByTestId('nl-row-r1');
      const age = row.querySelector<HTMLElement>('[data-kind="value"][data-column-id="age"]');
      if (!age) throw new Error('no age value in r1');
      act(() => age.focus());
      fireEvent.keyDown(age, { key: 'Delete' });
      expect(row.querySelector('[data-column-id="age"]')).toBeNull();
      expect(shadow.activeElement).toBe(row);
      host.remove();
    });

    it.each<[string, SentenceCellId, KeyboardEventInit, string]>([
      ['Enter to the next rule', { rowId: 'r1', columnId: 'age' }, { key: 'Enter' }, 'r2:age'],
    ])('moves by %s when committing an empty value removes its condition', (_, cell, key, stop) => {
      render(<TableHost initial={{ kind: 'cell', ...cell }} />);
      act(() => valueChip(cell.rowId, cell.columnId).focus());
      press('Enter');
      fireEvent.change(editor(), { target: { value: '' } });
      fireEvent.keyDown(editor(), key);
      expect(card(cell.rowId).querySelector(`[data-column-id="${cell.columnId}"]`)).toBeNull();
      expect(focusedStop()).toBe(stop);
    });

    it.each<[string, KeyboardEventInit, string]>([
      ['Enter to the next rule', { key: 'Enter' }, 'r2:channel'],
    ])('moves by %s when committing a condition added from +', (_, key, stop) => {
      render(<TableHost initial={{ kind: 'rule', rowId: 'r1' }} />);
      fireEvent.click(button('r1', 'Add condition to rule 1'));
      fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'channel' }));
      fireEvent.change(editor(), { target: { value: '"web"' } });
      fireEvent.keyDown(editor(), key);
      expect(valueChip('r1', 'channel')).toHaveTextContent('"web"');
      expect(focusedStop()).toBe(stop);
    });

    it('keeps focus on the rule after its ✕ removes a line with lines after it', () => {
      render(
        <TableHost initial={{ kind: 'cell', rowId: 'r2', columnId: 'age' }} start={FOUR_LINES} />
      );
      const remove = button('r2', 'Remove age from rule 2');
      act(() => remove.focus());
      fireEvent.click(remove);
      expect(document.activeElement).toBe(card('r2'));
    });

    it.each([
      ['press outside', () => pressOutside(screen.getByTestId('nl-value-editor'))],
      ['Enter', () => fireEvent.keyDown(editor(), { key: 'Enter' })],
    ])('closes the editor of the condition its ✕ removes after a refused %s commit, staying on its rule', (_, settle) => {
      const { onCancel, onClearCell, onSelect } = renderEditing({
        initial: { kind: 'cell', rowId: 'r1', columnId: 'age' } satisfies SentenceSelection,
        initialEditing: { rowId: 'r1', columnId: 'age', index: 0 },
        refuse: true,
      });
      fireEvent.change(editor(), { target: { value: '' } });
      settle();
      fireEvent.click(button('r1', 'Remove age from rule 1'));
      expect(onClearCell).toHaveBeenCalledWith({ rowId: 'r1', columnId: 'age' });
      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId('nl-editor')).toBeNull();
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('returns focus to the rule after its ✕ removes a condition whose commit was refused while focus is on the view', () => {
      renderEditing({
        initial: { kind: 'cell', rowId: 'r1', columnId: 'age' } satisfies SentenceSelection,
        initialEditing: { rowId: 'r1', columnId: 'age', index: 0 },
        refuse: true,
      });
      fireEvent.change(editor(), { target: { value: '' } });
      fireEvent.blur(editor());
      act(() => screen.getByTestId('nl').focus());
      fireEvent.click(button('r1', 'Remove age from rule 1'));
      expect(card('r1').contains(document.activeElement)).toBe(true);
    });

    const noValueLead = [
      'when ',
      { kind: 'input', columnId: 'age', text: 'age' },
      ' is less than ',
      { kind: 'value', columnId: 'age', index: 0, text: '25' },
      ' and ',
      { kind: 'input', columnId: 'income', text: 'income' },
      ' is not empty',
    ] satisfies SentencePart[];
    const NO_VALUE_RULES = GRID_SENTENCE_RULES.map((rule) =>
      rule.rowId === 'r1' ? { ...rule, lead: noValueLead } : rule
    );

    const noValueInput = () => {
      const input = card('r1').querySelector<HTMLElement>(
        '[data-kind="input"][data-column-id="income"]'
      );
      if (!input) throw new Error('no income input in r1');
      return input;
    };

    it('selects a condition with no value by a click on its input', () => {
      const { onSelect } = renderSelectable({ rules: NO_VALUE_RULES });
      fireEvent.click(noValueInput());
      expect(onSelect).toHaveBeenLastCalledWith({ kind: 'cell', rowId: 'r1', columnId: 'income' });
    });

    it('edits a condition with no value by a click on its input', () => {
      const { onStartEdit } = renderEditing({ rules: NO_VALUE_RULES });
      fireEvent.click(noValueInput());
      expect(onStartEdit).toHaveBeenCalledWith({ rowId: 'r1', columnId: 'income', index: 0 });
    });

    it('removes a condition with no value by Delete on its input', () => {
      const { onClearCell } = renderEditing({
        rules: NO_VALUE_RULES,
        initial: { kind: 'rule', rowId: 'r1' },
      });
      act(() => card('r1').focus());
      walk('ArrowRight', 'ArrowRight', 'ArrowRight');
      expect(document.activeElement).toHaveAttribute('data-column-id', 'income');
      press('Delete');
      expect(onClearCell).toHaveBeenCalledWith({ rowId: 'r1', columnId: 'income' });
    });

    it.each<[string, KeyboardEventInit, string]>([
      ['Escape back to its input', { key: 'Escape' }, 'r1:income'],
      ['Enter down to the next rule', { key: 'Enter' }, 'r2:income'],
    ])('moves by %s from the editor of a condition with no value', (_, key, stop) => {
      renderEditing({
        rules: NO_VALUE_RULES,
        initial: { kind: 'cell', rowId: 'r1', columnId: 'income' },
      });
      act(() => card('r1').querySelector<HTMLElement>('[data-column-id="income"]')?.focus());
      press('Enter');
      fireEvent.keyDown(editor(), key);
      expect(focusedStop()).toBe(stop);
    });

    it('names the editor of a condition with no value as its cell, not as a new condition', () => {
      renderEditing({
        rules: NO_VALUE_RULES,
        initial: { kind: 'cell', rowId: 'r1', columnId: 'income' },
      });
      act(() => card('r1').querySelector<HTMLElement>('[data-column-id="income"]')?.focus());
      press('Enter');
      expect(editor()).toHaveAccessibleName('income, rule 1');
    });

    it('keeps focus on the rule after its ✕ re-words it', () => {
      render(<TableHost initial={{ kind: 'cell', rowId: 'r2', columnId: 'channel' }} />);
      const remove = button('r2', 'Remove channel from rule 2');
      act(() => remove.focus());
      fireEvent.click(remove);
      expect(card('r2').querySelectorAll('li[data-column-id]')).toHaveLength(0);
      expect(document.activeElement).toBe(card('r2'));
      fireEvent.click(card('r2').querySelector('[data-condition="age"]') as HTMLElement);
      const removeAge = button('r2', 'Remove age from rule 2');
      act(() => removeAge.focus());
      fireEvent.click(removeAge);
      expect(document.activeElement).toBe(card('r2'));
    });

    it("keeps each rule's line count, so the windowing arithmetic still holds", () => {
      const { unmount } = renderView();
      const lineTexts = () =>
        MULTI_SENTENCE_RULES.map((rule) =>
          [...card(rule.rowId).querySelectorAll('li[data-column-id]')].map(
            (line) => line.textContent
          )
        );
      const readOnly = lineTexts();
      unmount();
      renderConditions();
      expect(lineTexts()).toEqual(readOnly);
    });
  });

  describe('rule menu', () => {
    /** A rule's actions show only once it is selected, so a click on its card comes first. */
    const actions = (rowId: string) => {
      const name = `Rule ${rowId.slice(1)} actions`;
      const shown = within(card(rowId)).queryByRole('button', { name });
      if (shown) return shown;
      fireEvent.click(card(rowId));
      return within(card(rowId)).getByRole('button', { name });
    };
    const addButton = (rowId: string) => {
      const name = `Add condition to rule ${rowId.slice(1)}`;
      const shown = within(card(rowId)).queryByRole('button', { name });
      if (shown) return shown;
      fireEvent.click(card(rowId));
      return within(card(rowId)).getByRole('button', { name });
    };
    const MenusHost = ({ overrides }: { overrides: Partial<FixtureEdit> }) => {
      const [selected, setSelected] = useState<SentenceSelection | null>(null);
      return view({
        rules: GRID_SENTENCE_RULES,
        ...GRID_SENTENCE_COLUMNS,
        selected,
        onSelect: setSelected,
        edit: editWith(overrides),
      });
    };
    const renderMenus = (overrides: Partial<FixtureEdit> = {}) =>
      render(<MenusHost overrides={overrides} />);
    const menuItems = () =>
      within(screen.getByRole('menu'))
        .getAllByRole('menuitem')
        .map((item) => item.textContent);
    type RuleChange = (rules: readonly SentenceRule[], rowId: string) => readonly SentenceRule[];
    interface RuleChangeHostProps {
      change: RuleChange;
      next?: string;
      initial?: string;
      onDeleteRule?: FixtureEdit['onDeleteRule'];
      late?: boolean;
    }
    const RuleChangeHost = ({
      change,
      next,
      initial = 'r2',
      onDeleteRule,
      late,
    }: RuleChangeHostProps) => {
      const [rules, setRules] = useState<readonly SentenceRule[]>(GRID_SENTENCE_RULES);
      const [selected, setSelected] = useState<SentenceSelection | null>({
        kind: 'rule',
        rowId: initial,
      });
      const apply = (rowId: string) => {
        setRules((current) => change(current, rowId));
        if (next) setSelected({ kind: 'rule', rowId: next });
      };
      return view({
        rules,
        selected,
        onSelect: setSelected,
        edit: editWith({
          onInsertRule: (index) => apply(rules[index - 1]?.rowId ?? ''),
          onDeleteRule: (rowId) => {
            onDeleteRule?.(rowId);
            if (late) later(() => apply(rowId));
            else apply(rowId);
          },
        }),
      });
    };
    const removeRule: RuleChange = (rules, rowId) => rules.filter((rule) => rule.rowId !== rowId);
    const insertBelow: RuleChange = (rules, rowId) =>
      rules.flatMap((rule) => (rule.rowId === rowId ? [rule, { ...rule, rowId: 'r2b' }] : [rule]));

    it("opens its own rule's menu from ⋯, runs the picked action for that rule, and focuses ⋯ again on close", () => {
      const onDeleteRule = vi.fn();
      renderMenus({ onDeleteRule });
      expect(actions('r2')).toHaveAttribute('aria-haspopup', 'menu');
      fireEvent.click(actions('r2'));
      const menu = screen.getByRole('menu');
      expect(menu).toHaveAttribute('aria-label', 'Rule 2 actions');
      expect(menuItems()).toEqual(['Delete rule 2']);
      fireEvent.click(within(menu).getByRole('menuitem', { name: 'Delete rule 2' }));
      expect(onDeleteRule.mock.calls).toEqual([['r2']]);
      expect(screen.queryByRole('menu')).toBeNull();
      expect(document.activeElement).toBe(card('r2'));
      fireEvent.click(actions('r2'));
      fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
      expect(screen.queryByRole('menu')).toBeNull();
      expect(document.activeElement).toBe(actions('r2'));
    });

    const RULE_ACTIONS = [
      'onInsertRule',
      'onDuplicateRule',
      'onClearRule',
      'onMoveRule',
      'onDeleteRule',
    ] as const;
    const ruleActionSpies = () => ({
      onInsertRule: vi.fn(),
      onDuplicateRule: vi.fn(),
      onClearRule: vi.fn(),
      onMoveRule: vi.fn(),
      onDeleteRule: vi.fn(),
    });

    it("words a rule's menu in groups, insert to clear, move, delete, each pick calling its action for that rule", () => {
      const spies = ruleActionSpies();
      renderMenus(spies);
      const pick = (rowId: string, name: string) => {
        fireEvent.click(actions(rowId));
        fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name }));
      };
      fireEvent.click(actions('r2'));
      expect(menuItems()).toEqual([
        'Insert rule above',
        'Insert rule below',
        'Duplicate rule',
        'Clear rule',
        'Move up',
        'Move down',
        'Delete rule 2',
      ]);
      expect(screen.getByRole('menu').querySelectorAll('[role="separator"]')).toHaveLength(2);
      fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
      pick('r2', 'Insert rule above');
      pick('r2', 'Insert rule below');
      pick('r2', 'Duplicate rule');
      pick('r2', 'Clear rule');
      pick('r2', 'Move up');
      pick('r2', 'Move down');
      pick('r2', 'Delete rule 2');
      expect(RULE_ACTIONS.map((name) => spies[name].mock.calls)).toEqual([
        [[1], [2]],
        [['r2']],
        [['r2']],
        [
          [1, 0],
          [1, 2],
        ],
        [['r2']],
      ]);
    });

    it.each<[string, string, string]>([
      ['first', 'r1', 'Move up'],
      ['last', 'r3', 'Move down'],
    ])('offers no move past the %s rule', (_, rowId, name) => {
      const spies = ruleActionSpies();
      renderMenus(spies);
      fireEvent.click(actions(rowId));
      const item = within(screen.getByRole('menu')).getByRole('menuitem', { name });
      expect(item).toHaveAttribute('aria-disabled', 'true');
      fireEvent.click(item);
      expect(spies.onMoveRule).not.toHaveBeenCalled();
    });

    it('announces a moved rule by its positions', () => {
      renderMenus(ruleActionSpies());
      fireEvent.click(actions('r2'));
      fireEvent.click(
        within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Move down' })
      );
      expect(screen.getByTestId('nl-live')).toHaveTextContent('Rule moved from position 2 to 3');
    });

    it.each<['onInsertRule' | 'onMoveRule', readonly string[], number]>([
      [
        'onInsertRule',
        ['Duplicate rule', 'Clear rule', 'Move up', 'Move down', 'Delete rule 2'],
        2,
      ],
      [
        'onMoveRule',
        ['Insert rule above', 'Insert rule below', 'Duplicate rule', 'Clear rule', 'Delete rule 2'],
        1,
      ],
    ])('leaves out the entries of an action the host omits, %s, and a divider left without a group', (omitted, items, dividers) => {
      renderMenus({ ...ruleActionSpies(), [omitted]: undefined });
      fireEvent.click(actions('r2'));
      expect(menuItems()).toEqual(items);
      expect(screen.getByRole('menu').querySelectorAll('[role="separator"]')).toHaveLength(
        dividers
      );
    });

    it("words a rule's add-condition menu from the inputs it has no condition on, then Add input", () => {
      const onAddInput = vi.fn();
      renderMenus({ inputIds: ['income', 'age', 'gone', 'income'], onAddInput });
      fireEvent.click(addButton('r3'));
      expect(menuItems()).toEqual(['income', 'Add input column']);
      expect(screen.getByRole('menu').querySelectorAll('[role="separator"]')).toHaveLength(1);
      fireEvent.click(
        within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Add input column' })
      );
      expect(onAddInput.mock.calls).toEqual([['r3']]);
      expect(screen.queryByTestId('nl-value-editor')).toBeNull();
    });

    it('says every input is read from + in one disabled item while there is no input to add and no Add input', () => {
      renderMenus({ inputIds: ['age'] });
      fireEvent.click(addButton('r3'));
      const menu = screen.getByRole('menu');
      const items = within(menu).getAllByRole('menuitem');
      expect(items.map((item) => item.textContent)).toEqual(['Every input is already read']);
      expect(items[0]).toHaveAttribute('aria-disabled', 'true');
      expect(menu.textContent?.match(/Every input is already read/g)).toHaveLength(1);
    });

    it('heads the menu with "Every input is already read" over Add input once every input is read', () => {
      renderMenus({ inputIds: ['age'], onAddInput: vi.fn() });
      fireEvent.click(addButton('r3'));
      expect(menuItems()).toEqual(['Add input column']);
      expect(screen.getByRole('menu')).toHaveTextContent('Every input is already read');
    });

    it('says nothing of the inputs read when the host gives Add input but no inputs', () => {
      renderMenus({ onAddInput: vi.fn() });
      fireEvent.click(addButton('r3'));
      const menu = screen.getByRole('menu');
      expect(menuItems()).toEqual(['Add input column']);
      expect(menu).not.toHaveTextContent('Every input is already read');
      expect(menu).not.toHaveTextContent('Add a condition on');
    });

    it('opens no add-condition menu when the host gives neither inputs nor Add input', () => {
      renderMenus({});
      fireEvent.click(addButton('r3'));
      expect(screen.queryByRole('menu')).toBeNull();
    });

    it('opens no add-condition menu when the host lists only inputs no band shows', () => {
      renderMenus({ inputIds: ['gone'] });
      fireEvent.click(addButton('r3'));
      expect(screen.queryByRole('menu')).toBeNull();
    });

    it('heads the add-condition menu with "Add a condition on"', () => {
      renderMenus({ inputIds: ['income', 'age'], onAddInput: vi.fn() });
      fireEvent.click(addButton('r3'));
      expect(screen.getByRole('menu')).toHaveTextContent('Add a condition on');
      expect(screen.getByRole('menu')).not.toHaveTextContent('Every input is already read');
    });

    it('marks only the button whose menu is open as expanded', () => {
      renderMenus({ onAddInput: vi.fn() });
      const add = addButton;
      const expanded = () =>
        screen
          .queryAllByRole('button', { expanded: true })
          .map((button) => button.getAttribute('aria-label'));
      fireEvent.click(add('r2'));
      expect(expanded()).toEqual(['Add condition to rule 2']);
      expect(add('r2')).toHaveAttribute('aria-haspopup', 'menu');
      expect(actions('r2')).toHaveAttribute('aria-expanded', 'false');
      fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
      expect(add('r2')).toHaveAttribute('aria-expanded', 'false');
      fireEvent.click(actions('r2'));
      expect(expanded()).toEqual(['Rule 2 actions']);
      fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
      expect(expanded()).toEqual([]);
    });

    it.each<[string, string, RuleChange, string, string]>([
      ["removes the menu's own rule", 'Delete rule 2', removeRule, 'r3', 'r3'],
      ['inserts it, and walks on from there', 'Insert rule below', insertBelow, 'r2b', 'r3'],
    ])('focuses the rule the host selects once a menu pick %s', (_, label, change, next, below) => {
      render(<RuleChangeHost change={change} next={next} />);
      fireEvent.click(actions('r2'));
      fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: label }));
      expect(screen.queryAllByTestId('nl-row-r2')).toHaveLength(change === removeRule ? 0 : 1);
      expect(document.activeElement).toBe(card(next));
      expect(walk('ArrowDown')).toEqual([below]);
    });

    it.each<[string, () => void]>([
      ['the rules scroll', () => scrollTo(150)],
      ['the window resizes', () => window.dispatchEvent(new Event('resize'))],
      ['an outer container scrolls', () => fireEvent.scroll(document.body)],
      ['the page scrolls', () => fireEvent.scroll(document)],
    ])('closes the rule menu when %s, not when the menu scrolls, and focuses ⋯ again', (_, close) => {
      renderMenus();
      fireEvent.click(actions('r2'));
      fireEvent.scroll(screen.getByRole('menu'));
      expect(screen.getByRole('menu')).toBeInTheDocument();
      act(close);
      expect(screen.queryByRole('menu')).toBeNull();
      expect(document.activeElement).toBe(actions('r2'));
    });

    it.each([
      'the rules scroll',
      'a container outside the shadow root scrolls',
    ])('closes the rule menu of a view in a shadow root when %s, not when the menu scrolls', (scroller) => {
      const outer = document.body.appendChild(document.createElement('div'));
      onTestFinished(() => outer.remove());
      const shadow = outer
        .appendChild(document.createElement('div'))
        .attachShadow({ mode: 'open' });
      const container = shadow.appendChild(document.createElement('div'));
      render(
        view({
          rules: GRID_SENTENCE_RULES,
          selected: { kind: 'rule', rowId: 'r2' },
          onSelect: vi.fn(),
          edit: editWith(),
        }),
        { container }
      );
      const inView = within(container);
      fireEvent.click(
        within(inView.getByTestId('nl-row-r2')).getByRole('button', { name: 'Rule 2 actions' })
      );
      const menu = () => inView.queryByRole('menu') ?? screen.queryByRole('menu');
      const open = menu();
      if (!open) throw new Error('no rule menu');
      fireEvent.scroll(open);
      expect(menu()).not.toBeNull();
      act(() => {
        fireEvent.scroll(scroller === 'the rules scroll' ? inView.getByTestId('nl') : outer);
      });
      expect(menu()).toBeNull();
    });

    it('closes the rule menu of a view slotted into a scrolling shadow-root panel when the panel scrolls', () => {
      const panel = document.body.appendChild(document.createElement('div'));
      onTestFinished(() => panel.remove());
      const scroller = panel
        .attachShadow({ mode: 'open' })
        .appendChild(document.createElement('div'));
      const slot = scroller.appendChild(document.createElement('slot'));
      const container = panel.appendChild(document.createElement('div'));
      Object.defineProperty(container, 'assignedSlot', { configurable: true, value: slot });
      render(
        view({
          rules: GRID_SENTENCE_RULES,
          selected: { kind: 'rule', rowId: 'r2' },
          onSelect: vi.fn(),
          edit: editWith(),
        }),
        { container }
      );
      fireEvent.click(actions('r2'));
      fireEvent.scroll(screen.getByRole('menu'));
      expect(screen.getByRole('menu')).toBeInTheDocument();
      act(() => {
        fireEvent.scroll(scroller);
      });
      expect(screen.queryByRole('menu')).toBeNull();
      expect(document.activeElement).toBe(actions('r2'));
    });

    it.each<[string, readonly SentenceRule[], boolean]>([
      ['its rule is gone', GRID_SENTENCE_RULES.filter((rule) => rule.rowId !== 'r2'), true],
      ['editing is gone', GRID_SENTENCE_RULES, false],
    ])('closes the rule menu once %s, running nothing, and focuses the view or the selected rule', (_, rules, editable) => {
      const onDeleteRule = vi.fn();
      const edit = editWith({ onDeleteRule });
      const onSelect = vi.fn();
      const { rerender } = render(
        view({
          rules: GRID_SENTENCE_RULES,
          selected: { kind: 'rule', rowId: 'r2' },
          onSelect,
          edit,
        })
      );
      fireEvent.click(actions('r2'));
      expect(screen.getByRole('menu')).toBeInTheDocument();
      rerender(
        view({
          rules,
          selected: { kind: 'rule', rowId: 'r2' },
          onSelect,
          edit: editable ? edit : undefined,
        })
      );
      expect(screen.queryByRole('menu')).toBeNull();
      expect(onDeleteRule).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(editable ? screen.getByTestId('nl') : card('r2'));
    });

    it('keeps the rule menu at its button when a rule inserted above moves it', () => {
      const original = HTMLElement.prototype.getBoundingClientRect;
      const boxes = vi
        .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
        .mockImplementation(function (this: HTMLElement) {
          if (this.dataset.ruleAction !== 'rule') return original.call(this);
          const top = mountedRows().findIndex((row) => row.contains(this)) * 40;
          return { ...rect(10, 30), top, y: top, bottom: top + 24 };
        });
      const edit = editWith();
      const onSelect = vi.fn();
      const { rerender } = render(
        view({
          rules: GRID_SENTENCE_RULES,
          selected: { kind: 'rule', rowId: 'r2' },
          onSelect,
          edit,
        })
      );
      fireEvent.click(actions('r2'));
      const before = screen.getByTestId('nl-context-menu-anchor').style.top;
      const [first] = GRID_SENTENCE_RULES;
      if (!first) throw new Error('no first rule');
      rerender(
        view({
          rules: [{ ...first, rowId: 'r0' }, ...GRID_SENTENCE_RULES],
          selected: { kind: 'rule', rowId: 'r2' },
          onSelect,
          edit,
        })
      );
      const after = screen.getByTestId('nl-context-menu-anchor').style.top;
      boxes.mockRestore();
      expect([before, after]).toEqual(['64px', '104px']);
    });

    it('closes the rule menu when its rule is deselected and rules inserted above move it out of the mounted rules', () => {
      const rules = manySentenceRules(2000);
      const props = {
        ...MULTI_SENTENCE_COLUMNS,
        hitPolicy: MULTI_SENTENCE_POLICY,
        selected: { kind: 'rule', rowId: 'row-2' } satisfies SentenceSelection,
        onSelect: vi.fn(),
        edit: editWith(),
      };
      const { rerender } = render(view({ ...props, rules }));
      const trigger = card('row-2').querySelector<HTMLElement>('[data-rule-action="rule"]');
      if (!trigger) throw new Error('no ⋯ in row-2');
      fireEvent.click(trigger);
      expect(screen.getByRole('menu')).toBeInTheDocument();
      const inserted = manySentenceRules(50).map((rule) => ({
        ...rule,
        rowId: `new-${rule.rowId}`,
      }));
      rerender(view({ ...props, selected: null, rules: [...inserted, ...rules] }));
      expect(screen.queryByTestId('nl-row-row-2')).toBeNull();
      expect(screen.queryByRole('menu')).toBeNull();
      expect(document.activeElement).toBe(screen.getByTestId('nl'));
    });

    it.each<[string, (rowId: string) => HTMLElement | null]>([
      [
        '+ Condition',
        (rowId) => within(card(rowId)).queryByRole('button', { name: /Add condition to rule/ }),
      ],
      ['⋯', (rowId) => actions(rowId)],
      ['a remove ×', (rowId) => card(rowId).querySelector('[data-rule-action="clear"]')],
    ])('moves to the next or previous rule from %s with the down and up arrows, and opens nothing', (_, control) => {
      const { onSelect } = renderSelectable({
        initial: { kind: 'rule', rowId: 'r2' },
        edit: editWith(),
      });
      const down = control('r2');
      if (!down) throw new Error('no control');
      act(() => down.focus());
      fireEvent.keyDown(down, { key: 'ArrowDown' });
      expect(onSelect).toHaveBeenLastCalledWith({ kind: 'rule', rowId: 'r3' });
      expect(document.activeElement).toBe(card('r3'));
      expect(screen.queryByRole('menu')).toBeNull();
      const up = control('r3');
      if (!up) throw new Error('no control');
      act(() => up.focus());
      fireEvent.keyDown(up, { key: 'ArrowUp' });
      expect(onSelect).toHaveBeenLastCalledWith({ kind: 'rule', rowId: 'r2' });
      expect(document.activeElement).toBe(card('r2'));
    });

    it('leaves the down arrow with a modifier to a rule action', () => {
      const { onSelect } = renderSelectable({
        initial: { kind: 'rule', rowId: 'r2' },
        edit: editWith(),
      });
      const more = actions('r2');
      act(() => more.focus());
      onSelect.mockClear();
      fireEvent.keyDown(more, { key: 'ArrowDown', altKey: true });
      expect(onSelect).not.toHaveBeenCalled();
    });

    it("tabs from the selected stop through its rule's condition and its remove, + and ⋯ to Add rule, leaving their keys to the browser", () => {
      const { onSelect } = renderSelectable({
        initial: { kind: 'cell', rowId: 'r3', columnId: 'risk' } satisfies SentenceSelection,
        edit: editWith(),
      });
      const add = addButton('r3');
      const chip = valueChip('r3', 'risk');
      act(() => chip.focus());
      expect(press('Tab')).toBe(true);
      const tabbable = [
        ...screen.getByTestId('nl').querySelectorAll<HTMLElement>('button, [tabindex]'),
      ].filter(
        (element) =>
          element.tabIndex >= 0 &&
          (element === chip ||
            (chip.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0)
      );
      const addRule = screen.getByRole('button', { name: 'Add rule' });
      const remove = card('r3').querySelector<HTMLElement>('[data-rule-action="clear"]');
      expect(tabbable).toEqual([chip, valueChip('r3', 'age'), remove, add, actions('r3'), addRule]);
      expect(
        within(card('r2')).queryByRole('button', { name: 'Add condition to rule 2' })
      ).toBeNull();
      for (const action of [add, actions('r3'), addRule]) {
        act(() => action.focus());
        expect(press('Tab')).toBe(true);
      }
      act(() => add.focus());
      expect(press('Tab', { shiftKey: true })).toBe(true);
      expect(press('ArrowLeft')).toBe(true);
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('deletes its rule from the menu, leaves Delete on the rule to the host, and focuses the rule the host selects', () => {
      const onDeleteRule = vi.fn();
      render(<RuleChangeHost change={removeRule} next="r3" onDeleteRule={onDeleteRule} />);
      act(() => card('r2').focus());
      expect(press('Delete')).toBe(true);
      expect(onDeleteRule).not.toHaveBeenCalled();
      expect(within(card('r2')).queryByRole('button', { name: 'Delete rule 2' })).toBeNull();
      deleteFromMenu(card('r2'), 2);
      expect(onDeleteRule.mock.calls).toEqual([['r2']]);
      expect(screen.queryByTestId('nl-row-r2')).toBeNull();
      expect(screen.queryByRole('menu')).toBeNull();
      expect(document.activeElement).toBe(card('r3'));
    });

    it('leaves no refocus pending from a delete the host refused, so its later select of another rule takes no focus', () => {
      const props = {
        rules: GRID_SENTENCE_RULES,
        onSelect: vi.fn(),
        edit: editWith({ onDeleteRule: vi.fn() }),
      };
      const { rerender } = render(view({ ...props, selected: { kind: 'rule', rowId: 'r2' } }));
      deleteFromMenu(card('r2'), 2);
      expect(props.edit.onDeleteRule).toHaveBeenCalledWith('r2');
      expect(document.activeElement).toBe(card('r2'));
      rerender(view({ ...props, selected: { kind: 'rule', rowId: 'r1' } }));
      expect(document.activeElement).toBe(card('r2'));
    });

    it('leaves no refocus pending from a clear the host refused, so its later select of another rule takes no focus', () => {
      const props = {
        rules: GRID_SENTENCE_RULES,
        ...GRID_SENTENCE_COLUMNS,
        onSelect: vi.fn(),
        edit: editWith({ onClearCell: vi.fn() }),
      };
      const { rerender } = render(
        view({ ...props, selected: { kind: 'cell', rowId: 'r2', columnId: 'age' } })
      );
      const chip = valueChip('r2', 'age');
      act(() => chip.focus());
      press('Delete');
      expect(props.edit.onClearCell).toHaveBeenCalledWith({ rowId: 'r2', columnId: 'age' });
      expect(document.activeElement).toBe(chip);
      rerender(view({ ...props, selected: { kind: 'rule', rowId: 'r1' } }));
      expect(document.activeElement).toBe(chip);
    });

    it.each<[string, string, Pick<RuleChangeHostProps, 'next' | 'late'>, string]>([
      ['r2', 'selects the next rule', { next: 'r3' }, 'r3'],
      ['r2', 'selects the next rule a moment later', { next: 'r3', late: true }, 'r3'],
      ['r2', 'keeps its selection', {}, 'nl'],
    ])('with %s selected, focuses what the host %s once it removes the rule its menu deletes', async (initial, _, answer, focused) => {
      render(<RuleChangeHost change={removeRule} initial={initial} {...answer} />);
      deleteFromMenu(card('r2'), 2);
      await settleLater();
      expect(screen.queryByTestId('nl-row-r2')).toBeNull();
      expect(focusedStop()).toBe(focused);
    });

    it.each<[string, string, () => void]>([
      ['r2', 'a key', () => press('Shift')],
      ['r2', 'a press', () => fireEvent.pointerDown(screen.getByTestId('nl'))],
    ])('with %s selected, refocuses the rule or its ⋯ after a refused menu delete, and drops its refocus at %s', (initial, _, gesture) => {
      const props = { rules: GRID_SENTENCE_RULES, onSelect: vi.fn(), edit: editWith() };
      const { rerender } = render(view({ ...props, selected: { kind: 'rule', rowId: initial } }));
      deleteFromMenu(card('r2'), 2);
      expect(document.activeElement).toBe(initial === 'r2' ? card('r2') : actions('r2'));
      gesture();
      rerender(
        view({
          ...props,
          rules: removeRule(GRID_SENTENCE_RULES, 'r2'),
          selected: { kind: 'rule', rowId: 'r3' },
        })
      );
      expect(document.activeElement).toBe(screen.getByTestId('nl'));
    });

    it.each([
      'the document',
      'a shadow root',
    ])('leaves focus on the confirmation the host moves it to from the menu delete, in %s', (scope) => {
      const confirm = document.body.appendChild(document.createElement('button'));
      onTestFinished(() => confirm.remove());
      const host = document.body.appendChild(document.createElement('div'));
      onTestFinished(() => host.remove());
      const shadow = scope === 'a shadow root' ? host.attachShadow({ mode: 'open' }) : undefined;
      const container = (shadow ?? host).appendChild(document.createElement('div'));
      render(
        view({
          rules: GRID_SENTENCE_RULES,
          selected: { kind: 'rule', rowId: 'r2' } satisfies SentenceSelection,
          onSelect: vi.fn(),
          edit: editWith({ onDeleteRule: () => confirm.focus() }),
        }),
        { container }
      );
      deleteFromMenu(within(container).getByTestId('nl-row-r2'), 2);
      expect(document.activeElement).toBe(confirm);
    });

    it('focuses the rule the host selects after its menu deletes its rule in a shadow root', () => {
      const host = document.body.appendChild(document.createElement('div'));
      onTestFinished(() => host.remove());
      const shadow = host.attachShadow({ mode: 'open' });
      const container = shadow.appendChild(document.createElement('div'));
      render(<RuleChangeHost change={removeRule} next="r3" />, { container });
      const inView = within(container);
      deleteFromMenu(inView.getByTestId('nl-row-r2'), 2);
      expect(inView.queryByTestId('nl-row-r2')).toBeNull();
      expect(shadow.activeElement).toBe(inView.getByTestId('nl-row-r3'));
    });
  });

  describe('rule name', () => {
    const named = GRID_SENTENCE_RULES.map((rule) =>
      rule.rowId === 'r1' ? { ...rule, name: 'Young' } : rule
    );
    const nameField = (rowId: string) =>
      within(card(rowId)).queryByRole('textbox', { name: 'Rule name' });

    it('names each rule in a field, with the name of a named rule as its value', () => {
      const onRenameRule = vi.fn();
      render(
        view({
          rules: named,
          selected: { kind: 'rule', rowId: 'r2' },
          onSelect: vi.fn(),
          edit: editWith({ onRenameRule }),
        })
      );
      expect(nameField('r1')).toHaveValue('Young');
      expect(nameField('r2')).toHaveValue('');
      expect(nameField('r2')).toHaveAttribute('placeholder', 'Name this rule…');
      fireEvent.change(nameField('r1') as HTMLElement, { target: { value: ' Old ' } });
      fireEvent.keyDown(nameField('r1') as HTMLElement, { key: 'Enter' });
      expect(onRenameRule.mock.calls).toEqual([['r1', 'Old']]);
    });

    it('shows the name field in edit mode on a named rule and on the selected one, a tab stop only on the selected one', () => {
      render(
        view({
          rules: named,
          selected: { kind: 'rule', rowId: 'r2' },
          onSelect: vi.fn(),
          edit: editWith({ onRenameRule: vi.fn() }),
        })
      );
      expect(nameField('r1')).toHaveAttribute('tabindex', '-1');
      expect(nameField('r2')).not.toBeNull();
      expect(nameField('r2')).not.toHaveAttribute('tabindex', '-1');
      expect(nameField('r3')).toBeNull();
    });

    it('renames a rule and moves to the next or previous rule from its name field with the down and up arrows', () => {
      const onRenameRule = vi.fn();
      const { onSelect } = renderSelectable({
        rules: named,
        initial: { kind: 'rule', rowId: 'r2' },
        edit: editWith({ onRenameRule }),
      });
      const field = nameField('r2') as HTMLElement;
      act(() => field.focus());
      fireEvent.change(field, { target: { value: 'Middle' } });
      fireEvent.keyDown(field, { key: 'ArrowDown' });
      expect(onRenameRule.mock.calls).toEqual([['r2', 'Middle']]);
      expect(onSelect).toHaveBeenLastCalledWith({ kind: 'rule', rowId: 'r3' });
      expect(document.activeElement).toBe(card('r3'));
      act(() => nameField('r3')?.focus());
      fireEvent.keyDown(nameField('r3') as HTMLElement, { key: 'ArrowUp' });
      expect(onSelect).toHaveBeenLastCalledWith({ kind: 'rule', rowId: 'r2' });
      expect(document.activeElement).toBe(card('r2'));
    });

    it('leaves the up and down arrows with a modifier to the name field', () => {
      const { onSelect } = renderSelectable({
        rules: named,
        initial: { kind: 'rule', rowId: 'r2' },
        edit: editWith({ onRenameRule: vi.fn() }),
      });
      const field = nameField('r2') as HTMLElement;
      act(() => field.focus());
      onSelect.mockClear();
      fireEvent.keyDown(field, { key: 'ArrowDown', shiftKey: true });
      expect(onSelect).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(field);
    });

    it('restores the name and returns focus to the rule card on Escape in its name field', () => {
      const onRenameRule = vi.fn();
      const { onSelect } = renderSelectable({
        rules: named,
        initial: { kind: 'rule', rowId: 'r2' },
        edit: editWith({ onRenameRule }),
      });
      const field = nameField('r2') as HTMLElement;
      act(() => field.focus());
      onSelect.mockClear();
      fireEvent.change(field, { target: { value: 'Middle' } });
      fireEvent.keyDown(field, { key: 'Escape' });
      expect(document.activeElement).toBe(card('r2'));
      expect(onRenameRule).not.toHaveBeenCalled();
      expect(nameField('r2')).toHaveValue('');
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('shows no name row for an unnamed rule outside edit mode', () => {
      render(view({ rules: named, selected: null, onSelect: vi.fn() }));
      expect(card('r1').querySelector('[data-rule-title]')).toHaveTextContent('Young');
      expect(card('r2').querySelector('[data-rule-title]')).toBeNull();
      expect(card('r3').querySelector('[data-rule-title]')).toBeNull();
    });

    it('fills and outlines a selected row, and rings it for keyboard focus', () => {
      render(view({ rules: named, selected: { kind: 'rule', rowId: 'r2' }, onSelect: vi.fn() }));
      const surface = card('r2').querySelector<HTMLElement>('[data-row-selected="true"]');
      expect(surface).not.toBeNull();
      expect(surface?.className).toContain(
        'data-[row-selected=true]:bg-[color-mix(in_srgb,var(--color-primary)_8%,var(--color-background))]'
      );
      expect(surface).toHaveClass('data-[row-selected=true]:outline-2');
      expect(surface?.className).toContain('group-focus-visible/row:outline-2');
      expect(card('r1').querySelector('[data-row-selected]')).toBeNull();
    });

    it('names the field after the host\'s label, and "Rule name" without one', () => {
      const { rerender } = render(
        view({
          rules: named,
          selected: null,
          onSelect: vi.fn(),
          edit: editWith({ onRenameRule: vi.fn(), ruleNameLabel: 'Notes' }),
        })
      );
      expect(within(card('r1')).getByRole('textbox', { name: 'Notes' })).toHaveAttribute(
        'placeholder',
        'Name this rule…'
      );
      rerender(
        view({
          rules: named,
          selected: null,
          onSelect: vi.fn(),
          edit: editWith({ onRenameRule: vi.fn() }),
        })
      );
      expect(nameField('r1')).toHaveValue('Young');
    });

    it('keeps a name read-only without the callback', () => {
      render(view({ rules: named, selected: null, onSelect: vi.fn(), edit: editWith() }));
      expect(nameField('r1')).toBeNull();
      expect(card('r1')).toHaveTextContent('Young');
    });

    it('keeps the name typed for an unnamed rule when a press outside the view clears its selection', async () => {
      const onRenameRule = vi.fn();
      renderSelectable({ rules: named, edit: editWith({ onRenameRule }) });
      fireEvent.click(card('r2'));
      const field = nameField('r2') as HTMLElement;
      const user = userEvent.setup();
      await user.click(field);
      await user.type(field, 'Senior');
      const outside = document.body.appendChild(document.createElement('button'));
      onTestFinished(() => outside.remove());
      await user.click(outside);
      expect(onRenameRule).toHaveBeenCalledWith('r2', 'Senior');
    });

    it("keeps focus in the field a click selects its rule from, and leaves the field's keys out of navigation", () => {
      const { onSelect } = renderSelectable({
        rules: named,
        edit: editWith({ onRenameRule: vi.fn() }),
      });
      const field = nameField('r1') as HTMLElement;
      act(() => field.focus());
      fireEvent.click(field);
      expect(onSelect).toHaveBeenCalledWith({ kind: 'rule', rowId: 'r1' });
      expect(document.activeElement).toBe(field);
      onSelect.mockClear();
      fireEvent.keyDown(field, { key: 'ArrowLeft' });
      fireEvent.keyDown(field, { key: 'Delete' });
      expect(onSelect).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(field);
    });
  });

  describe('policy', () => {
    const FIRST: FixturePick = { kind: 'policy', policy: 'first' };
    const trigger = () => screen.getByRole('button', { name: /Hit policy/ });

    it('names the trigger by its shown words, then the policy, not its code', () => {
      renderView({ hitPolicy: FIRST, onPolicyChange: vi.fn() });
      expect(trigger()).toHaveAccessibleName(/^first match, Hit policy: First/);
    });

    it('offers no menu from a picker the host gives no hit policies', async () => {
      renderView({ hitPolicy: FIRST, hitPolicies: [], onPolicyChange: vi.fn() });
      const user = userEvent.setup();
      await user.click(trigger());
      expect(screen.queryByRole('menu')).toBeNull();
      expect(trigger()).toBeDisabled();
      expect(trigger()).not.toHaveAttribute('aria-haspopup');
    });

    it.each<[string, FixturePick, boolean, string, string]>([
      ['the picked policy', FIRST, true, 'first match', 'Stops at the first matching rule.'],
      [
        'a picked total',
        { kind: 'total', policy: 'collect', total: 'min' },
        true,
        'lowest match',
        'Returns the smallest match.',
      ],
      [
        'nothing for a pick the host lacks',
        { kind: 'total', policy: 'first', total: 'sum' },
        true,
        '',
        '',
      ],
      [
        'the words outside editing',
        GRID_SENTENCE_POLICY,
        false,
        'unique',
        'Exactly one rule may match. Overlaps are errors.',
      ],
    ])('shows %s after the rule count, with its hint after it', (_, hitPolicy, editing, words, hint) => {
      renderView({ hitPolicy, ...(editing ? { onPolicyChange: vi.fn() } : {}) });
      if (editing) expect(screen.getByTestId('nl-policy').textContent).toBe(words);
      expect(screen.getByTestId('nl-header').textContent).toBe(
        `Discount${MULTI_SENTENCE_RULES.length} rules·${words}${hint}`
      );
    });

    it('shows the hit policy after the rule count, with a dot hidden from readers', () => {
      renderView({ hitPolicy: FIRST, onPolicyChange: vi.fn() });
      const count = screen.getByTestId('nl-rule-count');
      const policy = screen.getByTestId('nl-policy');
      expect(count.compareDocumentPosition(policy) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(count.nextElementSibling).toHaveAttribute('aria-hidden', 'true');
      expect(count.nextElementSibling).toHaveTextContent('·');
      expect(count.nextElementSibling?.nextElementSibling).toBe(policy);
    });

    it.each([
      ['reading', {}],
      ['editing', { onPolicyChange: vi.fn() }],
    ])('draws no dot after the rule count when an empty catalog leaves the policy blank, %s', (_, editing) => {
      renderView({ hitPolicies: [], ...editing });
      const count = screen.getByTestId('nl-rule-count');
      expect(count.nextElementSibling).not.toHaveTextContent('·');
      expect(screen.getByTestId('nl-header').textContent).not.toContain('·');
    });

    it('reports the picked policy and focuses the trigger again', async () => {
      const user = userEvent.setup();
      const onPolicyChange = vi.fn();
      renderView({ hitPolicy: FIRST, onPolicyChange });
      await user.click(trigger());
      const unique = screen.getByRole('menuitemradio', { name: /^Unique/ });
      expect(unique).toHaveAccessibleDescription(
        'Exactly one rule may match. Overlaps are errors.'
      );
      expect(screen.getByRole('menuitemradio', { name: /^First/ })).toHaveAttribute(
        'aria-checked',
        'true'
      );
      await user.click(unique);
      expect(onPolicyChange).toHaveBeenCalledWith(GRID_SENTENCE_POLICY);
      expect(screen.queryByRole('menu')).toBeNull();
      expect(document.activeElement).toBe(trigger());
    });

    it('picks a total by keyboard, and refuses a refused one with its reason', async () => {
      const user = userEvent.setup();
      const onPolicyChange = vi.fn();
      renderView({ hitPolicy: FIRST, onPolicyChange });
      const openTotals = async () => {
        act(() => trigger().focus());
        await user.keyboard('{Enter}');
        act(() => screen.getByRole('menuitem', { name: /^Collect and total/ }).focus());
        await user.keyboard('{ArrowRight}');
        return screen.findByRole('menuitemradio', { name: /^Sum/ });
      };
      const sum = await openTotals();
      expect(sum).toHaveAttribute('aria-disabled', 'true');
      expect(sum).toHaveAccessibleDescription('Needs a number output.');
      expect(
        screen.getByRole('menuitem', { name: /^Collect and total/ })
      ).toHaveAccessibleDescription('Totals the matches.');
      expect(document.activeElement).toBe(screen.getByRole('menuitemradio', { name: /^Minimum/ }));
      await user.keyboard('{Enter}');
      expect(onPolicyChange).toHaveBeenCalledWith({
        kind: 'total',
        policy: 'collect',
        total: 'min',
      });
      await user.click(await openTotals());
      expect(onPolicyChange).toHaveBeenCalledTimes(1);
    });

    it('ends the picker with the header mark, announced on the trigger', () => {
      renderView({
        onPolicyChange: vi.fn(),
        headerMark: { tone: 'error', title: 'Priority needs ranked output values', glyph: true },
      });
      const badge = screen.getByTestId('nl-header').querySelector('[data-glyph]')?.parentElement;
      expect(badge?.querySelector('[data-glyph]')).toHaveAttribute('data-glyph', 'error');
      expect(badge).toHaveAttribute('data-mark-title', 'Priority needs ranked output values');
      expect(trigger()).toHaveAccessibleDescription(
        'Error: Priority needs ranked output values Returns the matches as a list.'
      );
    });

    it('ends the plain label with the header mark when there is no picker', () => {
      renderView({
        hitPolicy: GRID_SENTENCE_POLICY,
        headerMark: { tone: 'warning', title: 'No rules', glyph: true },
      });
      const header = screen.getByTestId('nl-header');
      expect(header.querySelector('[data-glyph="warning"]')).not.toBeNull();
      expect(screen.getByTitle('Unique')).toHaveAccessibleDescription(
        'Warning: No rules Exactly one rule may match. Overlaps are errors.'
      );
    });
  });

  describe('decision links', () => {
    const linkedRules: SentenceRule[] = GRID_SENTENCE_RULES.map((rule) => ({
      ...rule,
      lead: rule.lead.map((part) =>
        typeof part !== 'string' && part.kind === 'input' && part.columnId === 'income'
          ? { ...part, producedBy: 'income-decision' }
          : part
      ),
    }));
    const link = (rowId: string) =>
      within(card(rowId)).getByRole('button', { name: "Open income's decision" });
    const noValueLinkedRules: SentenceRule[] = GRID_SENTENCE_RULES.map((rule) => ({
      ...rule,
      lead: [
        'when ',
        { kind: 'input', columnId: 'income', text: 'income', producedBy: 'income-decision' },
        ' is not empty',
      ],
    }));

    it('reaches a read-only link by Tab and opens it by Space without scrolling the page', async () => {
      const onOpenDecision = vi.fn();
      renderView({ rules: linkedRules, onOpenDecision });
      const token = link('r1');
      expect(token).toHaveAttribute('tabindex', '0');
      const user = userEvent.setup();
      const reached: Element[] = [];
      for (let step = 0; step < 8 && document.activeElement !== token; step++) {
        await user.tab();
        if (document.activeElement) reached.push(document.activeElement);
      }
      expect(reached).toContain(token);
      expect(fireEvent.keyDown(token, { key: ' ' })).toBe(false);
      expect(onOpenDecision).toHaveBeenCalledTimes(1);
      expect(fireEvent.keyDown(token, { key: ' ', repeat: true })).toBe(false);
      expect(onOpenDecision).toHaveBeenCalledTimes(1);
    });

    it('opens no link when the host cancels Enter or Space in the capture phase', async () => {
      const onOpenDecision = vi.fn();
      const cancel = (event: React.SyntheticEvent) => event.preventDefault();
      render(
        <section aria-label="Host" onKeyDownCapture={cancel}>
          {view({ rules: linkedRules, onOpenDecision })}
        </section>
      );
      act(() => link('r1').focus());
      await userEvent.setup().keyboard('{Enter} ');
      expect(onOpenDecision).not.toHaveBeenCalled();
    });

    it('opens a link by Enter and Space under a container that stops their propagation, adding no window listener', async () => {
      const onOpenDecision = vi.fn();
      const added = vi.spyOn(window, 'addEventListener');
      const stop = (event: React.SyntheticEvent) => event.stopPropagation();
      render(
        <section aria-label="Host" onKeyDown={stop} onKeyUp={stop}>
          {view({ rules: linkedRules, onOpenDecision })}
        </section>
      );
      const user = userEvent.setup();
      act(() => link('r1').focus());
      added.mockClear();
      await user.keyboard('{Enter}');
      await user.keyboard(' ');
      expect(onOpenDecision).toHaveBeenCalledTimes(2);
      expect(added.mock.calls.filter(([type]) => String(type).startsWith('key'))).toEqual([]);
      added.mockRestore();
    });

    it('wraps a linked input as inline text, left-aligned, its box cloned onto each line', async () => {
      const onOpenDecision = vi.fn();
      renderSelectable({ rules: linkedRules, onOpenDecision });
      const token = link('r1');
      expect(token.tagName).toBe('SPAN');
      expect(token).not.toHaveClass('text-center', 'inline-block', 'inline-flex', 'block');
      expect(token).toHaveClass('[box-decoration-break:clone]');
      act(() => token.focus());
      await userEvent.keyboard('{Enter}');
      expect(onOpenDecision).toHaveBeenCalledTimes(1);
    });

    it('opens the decision by a click on the input in select mode and by Alt+Enter on its cell in edit mode, without selecting or editing', () => {
      const onOpenDecision = vi.fn();
      const initial = { kind: 'cell', rowId: 'r1', columnId: 'income' } satisfies SentenceSelection;
      const { onSelect } = renderSelectable({ rules: linkedRules, onOpenDecision, initial });
      expect(link('r1')).toHaveAttribute('tabindex', '-1');
      fireEvent.click(link('r2'));
      expect(onOpenDecision).toHaveBeenCalledWith('income-decision', true);
      expect(onSelect).not.toHaveBeenCalled();
      cleanup();
      const edit = editWith();
      renderSelectable({ rules: linkedRules, onOpenDecision, edit, initial });
      act(() => valueChip('r1', 'income').focus());
      press('Enter', { altKey: true });
      expect(onOpenDecision).toHaveBeenCalledTimes(2);
      expect(edit.onStartEdit).not.toHaveBeenCalled();
    });

    it('renders a produced input as a plain name in edit mode and as a link in read mode', () => {
      const props = { rules: linkedRules, onOpenDecision: vi.fn() };
      const { unmount } = renderSelectable({ ...props, edit: editWith() });
      const name = card('r1').querySelector('[data-kind="input"][data-column-id="income"]');
      expect(name).not.toHaveAttribute('role');
      expect(name).not.toHaveAttribute('tabindex');
      expect(name).toHaveAttribute('data-decision-id', 'income-decision');
      expect(screen.queryByRole('button', { name: "Open income's decision" })).toBeNull();
      expect(name?.className).not.toContain('underline');
      unmount();
      renderView(props);
      expect(link('r1')).toHaveAttribute('role', 'button');
    });

    it('offers Open <decision> in the editor of a produced input, closing the editor before it opens the decision', () => {
      const onOpenDecision = vi.fn();
      const { onCancel } = renderEditing({
        rules: linkedRules,
        onOpenDecision,
        initial: { kind: 'cell', rowId: 'r1', columnId: 'income' },
        initialEditing: { rowId: 'r1', columnId: 'income', index: 0 },
      });
      fireEvent.click(screen.getByTestId('nl-editor-producer'), { detail: 1 });
      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(onOpenDecision.mock.calls).toEqual([['income-decision', false]]);
      expect(onCancel.mock.invocationCallOrder[0]).toBeLessThan(
        onOpenDecision.mock.invocationCallOrder[0] ?? 0
      );
    });

    it('moves nothing after a refused Enter once its editor opens the decision', async () => {
      const user = userEvent.setup();
      const onOpenDecision = vi.fn();
      const { onCommit, onSelect } = renderEditing({
        rules: linkedRules,
        onOpenDecision,
        refuse: true,
        initial: { kind: 'cell', rowId: 'r1', columnId: 'income' },
        initialEditing: { rowId: 'r1', columnId: 'income', index: 0 },
      });
      const editor = screen.getByTestId('nl-editor');
      await user.type(editor, '9{Enter}');
      expect(onCommit).toHaveBeenCalled();
      expect(screen.getByTestId('nl-editor')).toBeInTheDocument();
      onSelect.mockClear();
      fireEvent.click(screen.getByTestId('nl-editor-producer'), { detail: 1 });
      expect(onOpenDecision).toHaveBeenCalledTimes(1);
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('offers no decision link in the editor of an input nothing produces', () => {
      renderEditing({
        rules: linkedRules,
        onOpenDecision: vi.fn(),
        initial: { kind: 'cell', rowId: 'r1', columnId: 'age' },
        initialEditing: { rowId: 'r1', columnId: 'age', index: 0 },
      });
      expect(screen.queryByTestId('nl-editor-producer')).toBeNull();
    });

    it('marks a selected linked input with no value as current on its link alone, without axe violations', async () => {
      const { container } = renderSelectable({
        rules: noValueLinkedRules,
        onOpenDecision: vi.fn(),
        initial: { kind: 'cell', rowId: 'r2', columnId: 'income' } satisfies SentenceSelection,
      });
      const current = [...container.querySelectorAll('[aria-current]')];
      expect(current).toEqual([link('r2')]);
      expect(link('r2')).toHaveAttribute('aria-current', 'true');
      expect(link('r1')).not.toHaveAttribute('aria-current');
      expect(await axe(container)).toHaveNoViolations();
    });

    it('takes onSelect only with selected, without which no stop or link is tabbable', () => {
      render(
        <DecisionText
          name="Discount"
          table={{ rules: linkedRules, ...GRID_SENTENCE_COLUMNS, hitPolicy: GRID_SENTENCE_POLICY }}
          hitPolicies={HIT_POLICIES}
          columnTypes={COLUMN_TYPES}
          ariaLabel="Rules"
          dataTestId="nl"
          onOpenDecision={vi.fn()}
          // @ts-expect-error
          mode={{ kind: 'select', onSelect: vi.fn() }}
        />
      );
      const controls = document.querySelectorAll<HTMLElement>(
        'li[data-row-id] [tabindex], li[data-row-id] button'
      );
      expect(screen.getAllByRole('button', { name: "Open income's decision" })).toHaveLength(2);
      expect([...controls].filter((control) => control.tabIndex >= 0)).toEqual([]);
    });

    it('keeps a selectable link in the tab order when its input has no value to open it from', async () => {
      const onOpenDecision = vi.fn();
      renderSelectable({
        rules: noValueLinkedRules,
        onOpenDecision,
        ...NO_COLUMNS,
        initial: { kind: 'cell', rowId: 'r1', columnId: 'income' } satisfies SentenceSelection,
      });
      const user = userEvent.setup();
      await user.tab();
      expect(document.activeElement).toBe(link('r1'));
      await user.keyboard('{Enter}');
      expect(onOpenDecision.mock.calls).toEqual([['income-decision', true]]);
    });

    it.each([
      'read-only',
      'selectable',
    ])('opens the decision of a linked input with no value on a click in the %s view, which arrow keys select', async (mode) => {
      const onOpenDecision = vi.fn();
      const onStartEdit = vi.fn();
      const edit = undefined;
      const props = { rules: noValueLinkedRules, onOpenDecision };
      const { onSelect } =
        mode === 'read-only'
          ? { onSelect: vi.fn(), ...renderView(props) }
          : renderSelectable({ ...props, edit, initial: { kind: 'rule', rowId: 'r2' } });
      const user = userEvent.setup();
      await user.click(link('r2'));
      expect(onOpenDecision.mock.calls).toEqual([['income-decision', false]]);
      expect(onSelect).not.toHaveBeenCalled();
      expect(onStartEdit).not.toHaveBeenCalled();
      if (mode === 'read-only') return;
      act(() => card('r2').focus());
      expect(walk('ArrowRight', 'ArrowRight')).toEqual(['r2:risk', 'r2:income']);
      expect(document.activeElement).toBe(link('r2'));
      expect(onSelect.mock.calls).toEqual([
        [{ kind: 'cell', rowId: 'r2', columnId: 'risk' }],
        [{ kind: 'cell', rowId: 'r2', columnId: 'income' }],
      ]);
      expect(onStartEdit).not.toHaveBeenCalled();
    });

    it('opens the editor of a linked input with no value on a click, Space or Enter in the editable view, not its decision', async () => {
      const onOpenDecision = vi.fn();
      const onStartEdit = vi.fn();
      renderSelectable({
        rules: noValueLinkedRules,
        onOpenDecision,
        edit: editWith({ onStartEdit }),
        initial: { kind: 'cell', rowId: 'r2', columnId: 'income' } satisfies SentenceSelection,
      });
      const user = userEvent.setup();
      const name = () => {
        const found = card('r2').querySelector<HTMLElement>('[data-kind="input"][data-stop]');
        if (!found) throw new Error('no input stop');
        return found;
      };
      await user.click(name());
      act(() => name().focus());
      await user.keyboard(' ');
      await user.keyboard('{Enter}');
      expect(onStartEdit.mock.calls).toEqual([
        [{ rowId: 'r2', columnId: 'income', index: 0 }],
        [{ rowId: 'r2', columnId: 'income', index: 0 }],
        [{ rowId: 'r2', columnId: 'income', index: 0 }],
      ]);
      expect(onOpenDecision).not.toHaveBeenCalled();
    });

    it('opens the decision of a selected linked input with no value on Space and Enter in the selectable view', async () => {
      const onOpenDecision = vi.fn();
      renderSelectable({
        rules: noValueLinkedRules,
        onOpenDecision,
        initial: { kind: 'cell', rowId: 'r2', columnId: 'income' } satisfies SentenceSelection,
      });
      const user = userEvent.setup();
      act(() => link('r2').focus());
      await user.keyboard(' ');
      expect(onOpenDecision.mock.calls).toEqual([['income-decision', true]]);
      await user.keyboard('{Enter}');
      expect(onOpenDecision).toHaveBeenCalledTimes(2);
    });

    it('stops on each input with no value in reading order, and opens its decision by Alt+Enter', () => {
      const onOpenDecision = vi.fn();
      const lead = [
        'when ',
        { kind: 'input', columnId: 'income', text: 'income', producedBy: 'income-decision' },
        ' is set and ',
        { kind: 'input', columnId: 'age', text: 'age' },
        ' is ',
        { kind: 'value', columnId: 'age', index: 0, text: '25' },
        ' and ',
        { kind: 'input', columnId: 'channel', text: 'channel', producedBy: 'channel-decision' },
        ' is set',
      ] satisfies SentencePart[];
      const rules = GRID_SENTENCE_RULES.map((rule) => ({ ...rule, lead }));
      renderSelectable({ rules, onOpenDecision, initial: { kind: 'rule', rowId: 'r1' } });
      act(() => card('r1').focus());
      expect(walk('ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight')).toEqual([
        'r1:risk',
        'r1:income',
        'r1:age',
        'r1:channel',
      ]);
      walk('ArrowLeft', 'ArrowLeft');
      press('Enter', { altKey: true });
      expect(onOpenDecision.mock.calls).toEqual([['income-decision', true]]);
    });

    it('keeps a read-only link in the tab order, and the input plain without onOpenDecision', () => {
      const props = { rules: linkedRules, onOpenDecision: vi.fn() };
      const { rerender } = renderView(props);
      expect(link('r1')).toHaveAttribute('tabindex', '0');
      rerender(view({ ...props, onOpenDecision: undefined }));
      expect(screen.queryByRole('button', { name: "Open income's decision" })).toBeNull();
    });
  });
});
