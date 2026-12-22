import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_STORY_TABLE,
  type EditableTable,
  wordedRules,
} from './__fixtures__/editableSentences.fixtures';
import { COLUMN_TYPES, type FixtureRefusal, HIT_POLICIES } from './__fixtures__/sentences.fixtures';
import { type StoryTable, storyTableOf, storyTableProps } from './__fixtures__/storyTableHost';
import { DecisionText } from './DecisionText';
import type { SentenceSelection, SentenceValueId } from './sentenceTypes';

vi.unmock('@uipath/apollo-wind/components/ui/tooltip');
afterEach(cleanup);

const NOT_A_NUMBER = 'Not saved: age needs a number.';

/** A table whose r2 channel list holds its values in an order other than the column's allowed values. */
const REORDERED_TABLE: EditableTable = {
  ...DEFAULT_STORY_TABLE,
  rules: DEFAULT_STORY_TABLE.rules.map((rule) =>
    rule.rowId === 'r2'
      ? {
          ...rule,
          conditions: rule.conditions.map((condition) =>
            condition.inputId === 'channel'
              ? { ...condition, values: ['"app"', '"web"'] }
              : condition
          ),
        }
      : rule
  ),
};

const note = (text: string): FixtureRefusal => ({ reason: 'note', text });

interface HostProps {
  table?: EditableTable;
  /** The refusal the host answers every commit with. */
  refusal?: string;
  /** Whether the host takes every commit but leaves the editor open. */
  keepsOpen?: boolean;
  /** Whether the host can swap a condition's input. */
  changeInput?: boolean;
  selected?: SentenceSelection | null;
  onCommit?: (...args: unknown[]) => void;
  onChangeInput?: (...args: unknown[]) => void;
  onCancel?: () => void;
  onUndo?: () => void;
  onOpenDecision?: (decisionId: string, byKey: boolean) => void;
}

const Host = ({
  table = DEFAULT_STORY_TABLE,
  refusal,
  keepsOpen = false,
  changeInput = true,
  selected: initialSelected = null,
  onCommit,
  onChangeInput,
  onCancel,
  onUndo = () => {},
  onOpenDecision,
}: HostProps) => {
  const [state, setState] = useState<StoryTable>(storyTableOf(table));
  const [selected, setSelected] = useState<SentenceSelection | null>(initialSelected);
  const [editing, setEditing] = useState<SentenceValueId | null>(null);
  const { columns, hitPolicy, edit, onPolicyChange, onAddRule } = storyTableProps({
    state,
    onChange: setState,
    onSelect: setSelected,
    onMoreProperties: () => {},
    renderEditor: undefined,
  });
  return (
    <>
      <DecisionText
        name="Discount"
        table={{ rules: wordedRules(state.table), ...columns, hitPolicy }}
        hitPolicies={HIT_POLICIES}
        columnTypes={COLUMN_TYPES}
        ariaLabel="Rules"
        dataTestId="nl"
        onOpenDecision={onOpenDecision}
        mode={{
          kind: 'edit',
          selected,
          onSelect: setSelected,
          onPolicyChange,
          onAddRule,
          onUndo,
          onRedo: () => {},
          edit: {
            ...edit,
            ...(keepsOpen ? { editing, onStartEdit: setEditing } : {}),
            onCommit: (value, commit, move) => {
              onCommit?.(value, commit, move);
              if (keepsOpen) return undefined;
              return refusal === undefined ? edit.onCommit(value, commit, move) : note(refusal);
            },
            onChangeInput: changeInput
              ? (from, to, commit) => {
                  onChangeInput?.(from, to, commit);
                  return refusal === undefined
                    ? edit.onChangeInput?.(from, to, commit)
                    : note(refusal);
                }
              : undefined,
            onCancel: () => {
              onCancel?.();
              if (keepsOpen) setEditing(null);
            },
          },
        }}
      />
      <output data-testid="selection">{JSON.stringify(selected)}</output>
      <button type="button" data-testid="elsewhere">
        Elsewhere
      </button>
    </>
  );
};

const card = (rowId: string) => screen.getByTestId(`nl-row-${rowId}`);
const chip = (rowId: string, columnId: string, index = 0): HTMLElement => {
  const found = card(rowId).querySelector<HTMLElement>(
    `[data-kind="value"][data-column-id="${columnId}"][data-value-index="${index}"]`
  );
  if (!found) throw new Error(`no ${columnId} value ${index} in ${rowId}`);
  return found;
};
const nameChip = (rowId: string, columnId: string): HTMLElement => {
  const found = card(rowId).querySelector<HTMLElement>(
    `[data-kind="input"][data-column-id="${columnId}"]`
  );
  if (!found) throw new Error(`no ${columnId} name in ${rowId}`);
  return found;
};
const group = () => document.querySelector<HTMLElement>('[data-condition-editor]');
const field = () => screen.getByTestId('nl-editor') as HTMLInputElement;
const selection = (): unknown => JSON.parse(screen.getByTestId('selection').textContent ?? 'null');
const typeInto = (input: HTMLElement, text: string) =>
  fireEvent.change(input, { target: { value: text } });
const openMenu = (trigger: HTMLElement) =>
  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: 'mouse' });
const press = (target: Element) => {
  fireEvent.pointerDown(target);
  fireEvent.mouseDown(target);
  fireEvent.pointerUp(target);
  fireEvent.click(target);
};
const itemNames = (role: string) =>
  screen.getAllByRole(role).map((item) => item.textContent?.trim());

const AGE_R1 = { rowId: 'r1', columnId: 'age', index: 0 };
const CELL_AGE_R1: SentenceSelection = { kind: 'cell', rowId: 'r1', columnId: 'age' };

describe('DecisionText condition editor', () => {
  it('a click on the input name opens the name menu', () => {
    render(<Host />);
    fireEvent.click(nameChip('r1', 'age'));
    expect(screen.getByRole('group', { name: 'age 25, rule 1' })).toBeInTheDocument();
    expect(screen.getByTestId('nl-editor-input')).toHaveAttribute('aria-expanded', 'true');
    expect(itemNames('menuitem')).toEqual(['channel', 'member', 'Remove this condition']);
  });

  it('a click on the operator words opens the operator list', () => {
    render(<Host />);
    fireEvent.click(within(card('r1')).getAllByText('is less than')[0] as HTMLElement);
    const checked = screen
      .getAllByRole('menuitemradio')
      .filter((item) => item.getAttribute('aria-checked') === 'true');
    expect(checked.map((item) => item.textContent)).toEqual(['is less than']);
    expect(itemNames('menuitem')).toEqual(['Edit expression']);
  });

  it('a click on a value puts a field in the sentence with its text selected', () => {
    render(<Host />);
    fireEvent.click(chip('r1', 'age'));
    expect(group()?.contains(field())).toBe(true);
    expect(field().value).toBe('25');
    expect(document.activeElement).toBe(field());
    expect([field().selectionStart, field().selectionEnd]).toEqual([0, 2]);
  });

  it('Enter on a cell goes to its value field', () => {
    render(<Host selected={CELL_AGE_R1} />);
    chip('r1', 'age').focus();
    fireEvent.keyDown(chip('r1', 'age'), { key: 'Enter' });
    expect(document.activeElement).toBe(field());
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('Alt+ArrowDown on a cell opens the operator list', () => {
    render(<Host selected={CELL_AGE_R1} />);
    chip('r1', 'age').focus();
    fireEvent.keyDown(chip('r1', 'age'), { key: 'ArrowDown', altKey: true });
    expect(screen.getByTestId('nl-editor-operator')).toHaveAttribute('aria-expanded', 'true');
    expect(itemNames('menuitemradio')).toContain('is greater than');
  });

  it('Tab stays inside the entered cell', () => {
    render(<Host />);
    fireEvent.click(chip('r1', 'age'));
    const visited = (shiftKey: boolean, times: number) =>
      Array.from({ length: times }, () => {
        fireEvent.keyDown(document.activeElement as Element, { key: 'Tab', shiftKey });
        expect(group()?.contains(document.activeElement)).toBe(true);
        return (document.activeElement as HTMLElement).dataset.testid;
      });
    expect(visited(false, 4)).toEqual([
      'nl-editor-input',
      'nl-editor-operator',
      'nl-editor',
      'nl-editor-input',
    ]);
    expect(visited(true, 2)).toEqual(['nl-editor', 'nl-editor-operator']);
  });

  it('an operator pick with a complete draft commits once and leaves the cell', () => {
    const onCommit = vi.fn();
    render(<Host onCommit={onCommit} />);
    fireEvent.click(within(card('r1')).getAllByText('is less than')[0] as HTMLElement);
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'is greater than' }));
    expect(onCommit.mock.calls).toEqual([
      [AGE_R1, { kind: 'single', operator: 'is greater than', value: '25' }, 'none'],
    ]);
    expect(group()).toBeNull();
  });

  it('an operator pick that needs a second value fills it from the first and commits', () => {
    const onCommit = vi.fn();
    render(<Host onCommit={onCommit} />);
    fireEvent.click(within(card('r1')).getAllByText('is less than')[0] as HTMLElement);
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'is between' }));
    expect(onCommit.mock.calls).toEqual([
      [
        AGE_R1,
        {
          kind: 'range',
          operator: 'is between',
          low: '25',
          high: '50',
          ends: { lowInclusive: true, highInclusive: true },
        },
        'none',
      ],
    ]);
    expect(group()).toBeNull();
  });

  it('Enter in a field commits and keeps the cell selected', () => {
    const onCommit = vi.fn();
    render(<Host onCommit={onCommit} />);
    fireEvent.click(chip('r1', 'age'));
    typeInto(field(), '30');
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(onCommit.mock.calls).toEqual([
      [AGE_R1, { kind: 'single', operator: 'is less than', value: '30' }, 'none'],
    ]);
    expect(group()).toBeNull();
    expect(selection()).toEqual({ kind: 'cell', rowId: 'r1', columnId: 'age' });
  });

  it('a press outside commits in place and the press acts', () => {
    const onCommit = vi.fn();
    render(<Host onCommit={onCommit} />);
    fireEvent.click(chip('r1', 'age'));
    typeInto(field(), '30');
    press(card('r3'));
    expect(onCommit.mock.calls).toEqual([
      [AGE_R1, { kind: 'single', operator: 'is less than', value: '30' }, 'none'],
    ]);
    expect(group()).toBeNull();
    expect(selection()).toEqual({ kind: 'rule', rowId: 'r3' });
  });

  it('a press outside with an emptied end keeps the held end', () => {
    const onCommit = vi.fn();
    render(<Host onCommit={onCommit} />);
    fireEvent.click(chip('r2', 'age'));
    typeInto(screen.getByTestId('nl-editor-low'), '');
    press(card('r3'));
    expect(onCommit.mock.calls).toEqual([
      [
        { rowId: 'r2', columnId: 'age', index: 0 },
        {
          kind: 'range',
          operator: 'is between',
          low: '25',
          high: '60',
          ends: { lowInclusive: true, highInclusive: true },
        },
        'none',
      ],
    ]);
    expect(group()).toBeNull();
    expect(within(card('r2')).getByText('25')).toBeInTheDocument();
  });

  it('Escape cancels and returns focus to the cell', () => {
    const onCommit = vi.fn();
    const onCancel = vi.fn();
    render(<Host onCommit={onCommit} onCancel={onCancel} />);
    fireEvent.click(chip('r1', 'age'));
    typeInto(field(), '30');
    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onCommit).not.toHaveBeenCalled();
    expect(group()).toBeNull();
    expect(document.activeElement).toBe(chip('r1', 'age'));
  });

  it('does not commit an accepted draft twice while the host keeps the editor open', () => {
    const onCommit = vi.fn();
    render(<Host keepsOpen onCommit={onCommit} />);
    fireEvent.click(chip('r1', 'age'));
    openMenu(screen.getByTestId('nl-editor-operator'));
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'is greater than' }));
    const picked = [AGE_R1, { kind: 'single', operator: 'is greater than', value: '25' }, 'none'];
    expect(onCommit.mock.calls).toEqual([picked]);
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(onCommit.mock.calls).toEqual([picked]);
    typeInto(field(), '31');
    fireEvent.keyDown(field(), { key: 'Enter' });
    const typed = [AGE_R1, { kind: 'single', operator: 'is greater than', value: '31' }, 'none'];
    expect(onCommit.mock.calls).toEqual([picked, typed]);
    fireEvent.keyDown(field(), { key: 'Enter' });
    fireEvent.pointerDown(document.body);
    expect(onCommit.mock.calls).toEqual([picked, typed]);
  });

  it('a host refusal shows in the cell bar and keeps the cell entered', () => {
    const onCommit = vi.fn();
    render(<Host onCommit={onCommit} refusal={NOT_A_NUMBER} />);
    fireEvent.click(chip('r1', 'age'));
    typeInto(field(), 'x');
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(within(screen.getByTestId('nl-editor-bar')).getByRole('alert')).toHaveTextContent(
      NOT_A_NUMBER
    );
    expect(group()).not.toBeNull();
    expect(field().value).toBe('x');
  });

  it.each([
    ['is cancelled', (target: Element) => fireEvent.pointerCancel(target)],
    ['ends with no click', (target: Element) => fireEvent.pointerUp(target)],
  ])('a refused press outside that %s lets the next click on Cancel through', async (_, end) => {
    const onCancel = vi.fn();
    render(<Host onCancel={onCancel} refusal={NOT_A_NUMBER} />);
    fireEvent.click(chip('r1', 'age'));
    typeInto(field(), 'x');
    const elsewhere = screen.getByTestId('elsewhere');
    fireEvent.pointerDown(elsewhere);
    end(elsewhere);
    await new Promise((resolve) => setTimeout(resolve));
    fireEvent.click(screen.getByTestId('nl-editor-cancel'));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('Cancel in the cell bar cancels', () => {
    const onCommit = vi.fn();
    const onCancel = vi.fn();
    render(<Host onCommit={onCommit} onCancel={onCancel} refusal={NOT_A_NUMBER} />);
    fireEvent.click(chip('r1', 'age'));
    typeInto(field(), 'x');
    fireEvent.keyDown(field(), { key: 'Enter' });
    fireEvent.click(screen.getByTestId('nl-editor-cancel'));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(group()).toBeNull();
  });

  it('the last checked value cannot be unchecked', () => {
    render(<Host />);
    fireEvent.click(chip('r2', 'channel'));
    expect(screen.getByTestId('nl-editor-list')).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(screen.getByRole('checkbox', { name: '"app"' }));
    const last = screen.getByRole('checkbox', { name: '"web"' });
    expect(last).toHaveAttribute('aria-disabled', 'true');
    expect(last).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(last);
    expect(last).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('checkbox', { name: '"app"' })).toHaveAttribute(
      'aria-checked',
      'false'
    );
  });

  it('checked values keep the sentence order', () => {
    const onCommit = vi.fn();
    render(<Host table={REORDERED_TABLE} onCommit={onCommit} />);
    fireEvent.click(chip('r2', 'channel'));
    fireEvent.click(screen.getByRole('checkbox', { name: '"branch"' }));
    press(screen.getByTestId('elsewhere'));
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit.mock.calls[0]?.[1]).toEqual({
      kind: 'list',
      operator: 'is one of',
      values: ['"app"', '"web"', '"branch"'],
    });
  });

  it('a host with one operator still offers Edit expression from the operator', () => {
    render(<Host selected={{ kind: 'cell', rowId: 'r3', columnId: 'member' }} />);
    chip('r3', 'member').focus();
    fireEvent.keyDown(chip('r3', 'member'), { key: 'ArrowDown', altKey: true });
    const operator = screen.getByTestId('nl-editor-operator');
    expect(operator).toHaveAttribute('aria-expanded', 'true');
    expect(operator).not.toHaveAttribute('aria-keyshortcuts');
    expect(itemNames('menuitemradio')).toEqual(['is']);
    expect(itemNames('menuitem')).toEqual(['Edit expression']);
  });

  it('an allowed value pick commits at once', () => {
    const onCommit = vi.fn();
    render(<Host onCommit={onCommit} />);
    fireEvent.click(chip('r3', 'member'));
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'no' }));
    expect(onCommit.mock.calls).toEqual([
      [
        { rowId: 'r3', columnId: 'member', index: 0 },
        { kind: 'single', operator: 'is', value: 'no' },
        'none',
      ],
    ]);
    expect(group()).toBeNull();
  });

  it('a refused value pick keeps the cell entered and returns focus to its value', async () => {
    render(<Host refusal={NOT_A_NUMBER} />);
    fireEvent.click(chip('r3', 'member'));
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'no' }));
    const value = group()?.querySelector<HTMLElement>('[data-cell-control="value"]');
    await waitFor(() => expect(document.activeElement).toBe(value));
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('a staged input change offers no Edit expression', () => {
    render(<Host />);
    fireEvent.click(nameChip('r1', 'age'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'channel' }));
    openMenu(screen.getByTestId('nl-editor-operator'));
    expect(itemNames('menuitemradio')).toContain('is');
    expect(screen.queryByRole('menuitem', { name: 'Edit expression' })).toBeNull();
  });

  it('a refused press outside keeps the draft and swallows the click, and a retry applies', () => {
    const onCommit = vi.fn();
    const { rerender } = render(<Host onCommit={onCommit} refusal={NOT_A_NUMBER} />);
    const clicked = vi.fn();
    screen.getByTestId('elsewhere').addEventListener('click', clicked);
    fireEvent.click(chip('r1', 'age'));
    typeInto(field(), '30');
    press(screen.getByTestId('elsewhere'));
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(clicked).not.toHaveBeenCalled();
    expect(field().value).toBe('30');

    rerender(<Host onCommit={onCommit} />);
    press(screen.getByTestId('elsewhere'));
    expect(onCommit).toHaveBeenCalledTimes(2);
    expect(group()).toBeNull();
  });

  it('Enter on a checkbox applies the checklist', () => {
    const onCommit = vi.fn();
    render(<Host onCommit={onCommit} />);
    fireEvent.click(chip('r2', 'channel'));
    const branch = screen.getByRole('checkbox', { name: '"branch"' });
    fireEvent.click(branch);
    fireEvent.keyDown(branch, { key: 'Enter' });
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit.mock.calls[0]?.[1]).toMatchObject({ kind: 'list' });
    expect((onCommit.mock.calls[0]?.[1] as { values: string[] }).values).toContain('"branch"');
  });

  it.each([
    ['name', () => nameChip('r1', 'age'), 'nl-editor-input'],
    ['operator', () => chip('r1', 'age'), 'nl-editor-operator'],
  ])('arrow keys, Home, End and Ctrl+Z on the %s button stay inside the editor', (_, enter, testId) => {
    const onUndo = vi.fn();
    render(<Host onUndo={onUndo} selected={CELL_AGE_R1} />);
    fireEvent.click(enter());
    if (screen.queryByRole('menu')) fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    const button = screen.getByTestId(testId);
    for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) {
      fireEvent.keyDown(button, { key });
      expect(selection()).toEqual(CELL_AGE_R1);
    }
    fireEvent.keyDown(button, { key: 'z', ctrlKey: true });
    expect(onUndo).not.toHaveBeenCalled();
    expect(group()).not.toBeNull();
  });

  it('Change to names the group after the new input', () => {
    render(<Host />);
    fireEvent.click(nameChip('r1', 'age'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'channel' }));
    expect(group()).toHaveAttribute('aria-label', 'New channel condition, rule 1');
  });

  it('Change to calls onChangeInput once with the new cell', () => {
    const onChangeInput = vi.fn();
    const onCommit = vi.fn();
    render(<Host onChangeInput={onChangeInput} onCommit={onCommit} />);
    fireEvent.click(nameChip('r1', 'age'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'channel' }));
    expect(onChangeInput).not.toHaveBeenCalled();
    openMenu(screen.getByTestId('nl-editor-value'));
    fireEvent.click(screen.getByRole('menuitemradio', { name: '"web"' }));
    expect(onChangeInput.mock.calls).toEqual([
      [
        { rowId: 'r1', columnId: 'age' },
        { rowId: 'r1', columnId: 'channel' },
        { kind: 'single', operator: 'is', value: '"web"' },
      ],
    ]);
    expect(onCommit).not.toHaveBeenCalled();
    expect(group()).toBeNull();
  });

  it('without onChangeInput the name menu has only Remove this condition', () => {
    render(<Host changeInput={false} />);
    fireEvent.click(nameChip('r1', 'age'));
    expect(itemNames('menuitem')).toEqual(['Remove this condition']);
  });

  it('Open decision in the name menu cancels the edit before it opens the decision', () => {
    const calls: unknown[] = [];
    render(
      <Host
        onCancel={() => calls.push('cancel')}
        onOpenDecision={(decisionId, byKey) => calls.push(['open', decisionId, byKey])}
      />
    );
    fireEvent.click(nameChip('r1', 'income'));
    fireEvent.click(screen.getByRole('menuitem', { name: "Open income's decision" }));
    expect(calls).toEqual(['cancel', ['open', 'net-income', false]]);
    expect(group()).toBeNull();
  });

  it('Edit expression opens the expression editor', () => {
    render(<Host />);
    fireEvent.click(within(card('r1')).getAllByText('is less than')[0] as HTMLElement);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Edit expression' }));
    expect(group()).toBeNull();
    const dialog = screen.getByTestId('nl-value-editor');
    expect(within(dialog).getByRole('textbox')).toHaveValue('< 25');
  });

  it('a new condition is entered and reaches the host only on apply', () => {
    const onCommit = vi.fn();
    render(<Host onCommit={onCommit} />);
    fireEvent.click(card('r3'));
    fireEvent.click(within(card('r3')).getByRole('button', { name: 'Add condition to rule 3' }));
    fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: /^income/ }));
    expect(screen.getByRole('group', { name: 'New income condition, rule 3' })).toBeInTheDocument();
    typeInto(field(), '40000');
    expect(onCommit).not.toHaveBeenCalled();
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(onCommit.mock.calls).toEqual([
      [
        { rowId: 'r3', columnId: 'income', index: 0 },
        { kind: 'single', operator: 'is', value: '40000' },
        'none',
      ],
    ]);
  });

  it('an outcome opens the popover as before', () => {
    render(<Host />);
    fireEvent.click(chip('r1', 'risk'));
    expect(group()).toBeNull();
    expect(
      within(screen.getByTestId('nl-value-editor')).getByRole('radio', { name: '"high"' })
    ).toBeChecked();
  });
});
