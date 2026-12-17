import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { SINGLE_DECISION, tableOf } from './__fixtures__/decisionGraph.fixtures';
import { DIFF_COLUMNS, DIFF_POLICY, DIFF_RULES } from './__fixtures__/diffSentences.fixtures';
import { tableColumns, wordedRules } from './__fixtures__/editableSentences.fixtures';
import {
  COLUMN_TYPES,
  GRID_SENTENCE_POLICY,
  HIT_POLICIES,
  MULTI_SENTENCE_COLUMNS,
  MULTI_SENTENCE_POLICY,
  MULTI_SENTENCE_RULES,
  manySentenceRules,
  wordRefusal,
} from './__fixtures__/sentences.fixtures';
import {
  type FixtureEdit,
  type FlatTextProps,
  outcomeField,
  textPropsOf,
} from './__fixtures__/textMode';
import { DecisionGraphText } from './DecisionGraphText';
import { DecisionText } from './DecisionText';
import { sentenceRuleOffsets } from './sentenceRuleHeights';
import type { SentenceNote, SentenceRule } from './sentenceTypes';

const NOTES: readonly SentenceNote[] = [
  { id: '1', label: 'Requirement', text: 'REQ-12' },
  { id: '2', label: 'Source', text: 'Policy handbook, p. 4' },
];

const withNotes = (
  rules: readonly SentenceRule[],
  notes: readonly SentenceNote[],
  index = 0
): SentenceRule[] =>
  rules.map((rule, position) => (position === index ? { ...rule, notes } : rule));

const renderView = (props: Partial<FlatTextProps> = {}) =>
  render(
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

const rowIdAt = (rules: readonly SentenceRule[], index: number) => rules[index]?.rowId ?? '';
const card = (rowId: string) => screen.getByTestId(`nl-row-${rowId}`);
const notesOf = (rowId: string) => screen.queryByTestId(`nl-row-${rowId}-notes`);

const pairsOf = (list: HTMLElement) =>
  Array.from(list.querySelectorAll('dt')).map((term) => [
    term.textContent,
    term.nextElementSibling?.textContent,
  ]);

describe('DecisionText rule notes', () => {
  afterEach(cleanup);

  it('shows each note as its label and text at the end of the card, after the conditions', () => {
    const rowId = rowIdAt(MULTI_SENTENCE_RULES, 0);
    renderView({ rules: withNotes(MULTI_SENTENCE_RULES, NOTES) });
    const notes = notesOf(rowId);
    if (!notes) throw new Error('notes missing');
    expect(notes.tagName).toBe('DL');
    expect(pairsOf(notes)).toEqual([
      ['Requirement', 'REQ-12'],
      ['Source', 'Policy handbook, p. 4'],
    ]);
    expect(notes.parentElement?.lastElementChild).toBe(notes);
    const conditions = within(card(rowId)).getAllByRole('list')[0];
    if (!conditions) throw new Error('condition lines missing');
    expect(
      conditions.compareDocumentPosition(notes) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('skips a blank note, and shows none when every note is blank', () => {
    const rules = withNotes(
      withNotes(MULTI_SENTENCE_RULES, [
        { id: '1', label: 'Requirement', text: '  ' },
        NOTES[1] as SentenceNote,
      ]),
      [{ id: '2', label: 'Source', text: '' }],
      1
    );
    renderView({ rules });
    const first = notesOf(rowIdAt(rules, 0));
    if (!first) throw new Error('notes missing');
    expect(pairsOf(first)).toEqual([['Source', 'Policy handbook, p. 4']]);
    expect(notesOf(rowIdAt(rules, 1))).toBeNull();
  });

  it('renders a rule with no notes as before', () => {
    const rules = withNotes(MULTI_SENTENCE_RULES, [], 1);
    renderView({ rules });
    for (const rule of rules) {
      expect(notesOf(rule.rowId)).toBeNull();
      expect(card(rule.rowId).querySelector('dl')).toBeNull();
    }
  });

  it('gives the notes no keyboard stop in select and edit modes', () => {
    const rowId = rowIdAt(MULTI_SENTENCE_RULES, 0);
    const rules = withNotes(MULTI_SENTENCE_RULES, NOTES);
    const view = renderView({ rules, selected: { kind: 'rule', rowId }, onSelect: vi.fn() });
    expect(notesOf(rowId)?.querySelectorAll('[tabindex], button, input')).toHaveLength(0);
    view.unmount();
    renderView({ rules, selected: { kind: 'rule', rowId }, onAddRule: vi.fn() });
    expect(notesOf(rowId)?.querySelectorAll('[tabindex], button, input')).toHaveLength(0);
  });

  it('shows the notes of a changed rule in a diff with no diff marking, and none on a removed rule', () => {
    const changedId = 'r5';
    const removed: SentenceRule = {
      ...(DIFF_RULES[0] as SentenceRule),
      rowId: 'gone',
      notes: NOTES,
    };
    renderView({
      rules: DIFF_RULES.map((rule) =>
        rule.rowId === changedId ? { ...rule, notes: NOTES } : rule
      ),
      ...DIFF_COLUMNS,
      hitPolicy: DIFF_POLICY,
      diff: {
        mode: 'full',
        rules: [{ rowId: changedId, change: 'update' }],
        removedRules: [{ rule: removed, after: changedId }],
      },
    });
    const notes = notesOf(changedId);
    if (!notes) throw new Error('notes missing');
    expect(pairsOf(notes)).toHaveLength(2);
    expect(notes.querySelector('[data-change], del, ins, s')).toBeNull();
    expect(card('removed:0').dataset.change).toBe('delete');
    expect(notesOf('removed:0')).toBeNull();
  });
});

const editWith = (onEditNote?: FixtureEdit['onEditNote']): FixtureEdit => ({
  onCommit: vi.fn(),
  onClearCell: vi.fn(),
  onDeleteRule: vi.fn(),
  valueField: outcomeField,
  wordRefusal,
  onEditNote,
});

describe('DecisionText rule note editing', () => {
  afterEach(cleanup);

  const rowId = rowIdAt(MULTI_SENTENCE_RULES, 0);
  const renderEditable = (onEditNote?: FixtureEdit['onEditNote']) =>
    renderView({
      rules: withNotes(MULTI_SENTENCE_RULES, [{ id: '0', label: 'Ticket', text: '' }, ...NOTES]),
      selected: { kind: 'rule', rowId },
      edit: editWith(onEditNote),
    });
  const field = (noteId: string) =>
    screen.getByTestId(`nl-row-${rowId}-note-${noteId}`) as HTMLTextAreaElement;

  it('saves the trimmed text with the rule and note ids on Enter, named by the note label', async () => {
    const onEditNote = vi.fn();
    renderEditable(onEditNote);
    const requirement = within(card(rowId)).getByRole('textbox', { name: 'Requirement' });
    expect(requirement).toBe(field('1'));
    await userEvent.clear(requirement);
    await userEvent.type(requirement, '  REQ-99 {Enter}');
    expect(onEditNote).toHaveBeenCalledTimes(1);
    expect(onEditNote).toHaveBeenCalledWith(rowId, '1', 'REQ-99');
  });

  it('saves on blur and leaves an unchanged note alone', async () => {
    const onEditNote = vi.fn();
    renderEditable(onEditNote);
    await userEvent.click(field('2'));
    fireEvent.blur(field('2'));
    expect(onEditNote).not.toHaveBeenCalled();
    await userEvent.type(field('2'), ', p. 5');
    fireEvent.blur(field('2'));
    expect(onEditNote).toHaveBeenCalledWith(rowId, '2', 'Policy handbook, p. 4, p. 5');
  });

  it('shows a blank note as a field so it can be filled in', async () => {
    const onEditNote = vi.fn();
    renderEditable(onEditNote);
    expect(field('0').value).toBe('');
    await userEvent.type(field('0'), 'JIRA-7{Enter}');
    expect(onEditNote).toHaveBeenCalledWith(rowId, '0', 'JIRA-7');
  });

  it('restores the note on Escape without saving', async () => {
    const onEditNote = vi.fn();
    renderEditable(onEditNote);
    const requirement = field('1');
    await userEvent.type(requirement, '-x');
    expect(requirement.value).toBe('REQ-12-x');
    await userEvent.type(requirement, '{Escape}');
    expect(requirement.value).toBe('REQ-12');
    fireEvent.blur(requirement);
    expect(onEditNote).not.toHaveBeenCalled();
  });

  it('puts the fields in the tab order only while their row is selected', () => {
    const otherRowId = rowIdAt(MULTI_SENTENCE_RULES, 1);
    renderView({
      rules: withNotes(withNotes(MULTI_SENTENCE_RULES, NOTES), NOTES, 1),
      selected: { kind: 'rule', rowId },
      edit: editWith(vi.fn()),
    });
    expect(field('1').tabIndex).toBe(0);
    expect(screen.getByTestId(`nl-row-${otherRowId}-note-1`).tabIndex).toBe(-1);
  });

  it('drops the card heights measured without the note fields once notes become editable', () => {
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
    const rules = manySentenceRules(2000).map((rule) => ({
      ...rule,
      notes: [{ id: '0', label: 'Ticket', text: '' }],
    }));
    const view = (onEditNote?: FixtureEdit['onEditNote']) => (
      <DecisionText
        name="Discount"
        {...textPropsOf({
          rules,
          ...MULTI_SENTENCE_COLUMNS,
          hitPolicy: MULTI_SENTENCE_POLICY,
          ariaLabel: 'Rules',
          dataTestId: 'nl',
          edit: editWith(onEditNote),
        })}
      />
    );
    const { rerender } = render(view());
    const readOnly = sentenceRuleOffsets(rules);
    const measuredCard = card('row-2');
    Object.defineProperty(measuredCard, 'offsetHeight', {
      value: (readOnly[3] ?? 0) - (readOnly[2] ?? 0),
    });
    act(() => {
      for (const callback of observers) {
        callback(
          [{ target: measuredCard } as unknown as ResizeObserverEntry],
          {} as ResizeObserver
        );
      }
    });
    rerender(view(vi.fn()));
    const editable = sentenceRuleOffsets(rules, undefined, true);
    const frame = screen.getByTestId('nl');
    act(() => {
      frame.scrollTop = editable[500] ?? 0;
      fireEvent.scroll(frame);
    });
    const first = Number(
      document.querySelector<HTMLElement>('li[data-row-id]')?.dataset.rowId?.replace('row-', '')
    );
    const [leading] = screen.getAllByTestId('nl-row-spacer');
    vi.unstubAllGlobals();
    expect(leading).toHaveStyle({ height: `${editable[first] ?? 0}px` });
  });

  it('keeps the notes read-only, blank ones skipped, in edit mode without onEditNote', () => {
    renderEditable();
    const notes = notesOf(rowId);
    if (!notes) throw new Error('notes missing');
    expect(within(notes).queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.queryByTestId(`nl-row-${rowId}-note-1`)).toBeNull();
    expect(pairsOf(notes)).toEqual([
      ['Requirement', 'REQ-12'],
      ['Source', 'Policy handbook, p. 4'],
    ]);
  });
});

describe('DecisionGraphText rule notes', () => {
  beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', undefined);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('shows the notes in an open table body', async () => {
    const table = tableOf(2);
    const rules = withNotes(wordedRules(table), NOTES);
    render(
      <DecisionGraphText
        nodes={SINGLE_DECISION.nodes}
        expansion={{ expanded: new Set(['risk']), onChange: vi.fn() }}
        mode={{ kind: 'read', selected: null }}
        dataTestId="graph"
        renderBody={() => ({
          kind: 'table',
          text: {
            table: { rules, ...tableColumns(table), hitPolicy: GRID_SENTENCE_POLICY },
            hitPolicies: HIT_POLICIES,
            columnTypes: COLUMN_TYPES,
            ariaLabel: 'Rules',
            dataTestId: 'text',
            mode: { kind: 'read', selected: null },
          },
        })}
      />
    );
    const rowId = rowIdAt(rules, 0);
    const notes = await screen.findByTestId(`text-row-${rowId}-notes`);
    expect(pairsOf(notes)).toEqual([
      ['Requirement', 'REQ-12'],
      ['Source', 'Policy handbook, p. 4'],
    ]);
  });
});
