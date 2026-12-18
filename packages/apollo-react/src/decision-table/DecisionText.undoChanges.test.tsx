import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  EDITABLE_TABLE,
  tableColumns,
  wordedRules,
} from './__fixtures__/editableSentences.fixtures';
import { GRID_SENTENCE_POLICY, manySentenceRules } from './__fixtures__/sentences.fixtures';
import { type FlatTextProps, textPropsOf } from './__fixtures__/textMode';
import { DecisionText } from './DecisionText';

afterEach(cleanup);

const BASE = {
  rules: wordedRules(EDITABLE_TABLE),
  ...tableColumns(EDITABLE_TABLE),
  hitPolicy: GRID_SENTENCE_POLICY,
  ariaLabel: 'Rules',
  dataTestId: 'nl',
};

const CHANGED: ReadonlySet<string> = new Set(['r1']);

const textOf = (props: Partial<FlatTextProps>) => (
  <DecisionText name="Discount" {...textPropsOf({ ...BASE, ...props })} />
);

const undoButton = () => screen.queryByRole('button', { name: 'Undo changes to Discount' });

describe('DecisionText undo changes', () => {
  it('shows Undo changes only in edit mode with onUndoChanges', () => {
    const modes: [string, Partial<FlatTextProps>, boolean][] = [
      ['edit with the callback', { onUndoChanges: () => {} }, true],
      ['edit without it', { onAddRule: () => {} }, false],
      ['select', { onSelect: () => {} }, false],
      ['read', {}, false],
    ];
    for (const [name, props, shown] of modes) {
      const { unmount } = render(textOf({ ...props, changedRules: CHANGED }));
      expect([name, undoButton() !== null]).toEqual([name, shown]);
      expect(document.querySelectorAll('[data-changed-badge]')).toHaveLength(1);
      unmount();
    }
  });

  it('shows the button as text before the rule count, named for the decision', () => {
    render(textOf({ onUndoChanges: () => {} }));
    const button = undoButton();
    expect(button?.textContent).toBe('Undo changes');
    const count = screen.getByTestId('nl-rule-count');
    expect(button?.compareDocumentPosition(count)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('calls onUndoChanges once and announces it', async () => {
    const onUndoChanges = vi.fn();
    render(textOf({ onUndoChanges }));
    await userEvent.click(undoButton() as HTMLElement);
    expect(onUndoChanges).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('nl-live').textContent).toBe('Changes to Discount undone');
  });

  it.each(['{Enter}', ' '])('presses the button with the key %j', async (key) => {
    const onUndoChanges = vi.fn();
    render(textOf({ onUndoChanges }));
    act(() => undoButton()?.focus());
    await userEvent.keyboard(key);
    expect(onUndoChanges).toHaveBeenCalledTimes(1);
  });

  it('takes the focus back when the button goes away', async () => {
    const Host = () => {
      const [changed, setChanged] = useState(true);
      return textOf({
        changedRules: changed ? CHANGED : new Set(),
        onUndoChanges: changed ? () => setChanged(false) : undefined,
      });
    };
    render(<Host />);
    await userEvent.click(undoButton() as HTMLElement);
    expect(undoButton()).toBeNull();
    expect(document.querySelectorAll('[data-changed-badge]')).toHaveLength(0);
    expect(document.activeElement).toBe(screen.getByTestId('nl'));
  });

  it('takes the focus back when the host withdraws the focused button without a press', () => {
    let withdraw = () => {};
    const Host = () => {
      const [changed, setChanged] = useState(true);
      withdraw = () => setChanged(false);
      return textOf({ onUndoChanges: changed ? () => {} : undefined });
    };
    render(<Host />);
    act(() => (undoButton() as HTMLElement).focus());
    act(() => withdraw());
    expect(undoButton()).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('nl'));
  });

  it('leaves the focus where the user moved it when the button goes away', async () => {
    const Host = () => {
      const [changed, setChanged] = useState(true);
      return (
        <>
          <button type="button" data-testid="elsewhere" onClick={() => setChanged(false)} />
          {textOf({ onUndoChanges: changed ? () => {} : undefined })}
        </>
      );
    };
    render(<Host />);
    await userEvent.click(undoButton() as HTMLElement);
    await userEvent.click(screen.getByTestId('elsewhere'));
    expect(undoButton()).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('elsewhere'));
  });
});

describe('sentenceRuleHeights', () => {
  it('a changed rule has the height of an unchanged rule', () => {
    const spacerHeights = (changedRules: ReadonlySet<string>) => {
      const { unmount } = render(
        textOf({ rules: manySentenceRules(300), changedRules, scroll: 'self' })
      );
      const heights = screen
        .queryAllByTestId('nl-row-spacer')
        .map((spacer) => (spacer as HTMLElement).style.height);
      unmount();
      return heights;
    };
    const unchanged = spacerHeights(new Set());
    expect(unchanged.length).toBeGreaterThan(0);
    expect(spacerHeights(new Set(manySentenceRules(300).map((rule) => rule.rowId)))).toEqual(
      unchanged
    );
  });
});
