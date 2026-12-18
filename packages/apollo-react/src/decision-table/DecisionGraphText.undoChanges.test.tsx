import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SINGLE_DECISION, tableOf } from './__fixtures__/decisionGraph.fixtures';
import { tableColumns, wordedRules } from './__fixtures__/editableSentences.fixtures';
import { GRID_SENTENCE_POLICY } from './__fixtures__/sentences.fixtures';
import { type FixtureGraphBody, textPropsOf } from './__fixtures__/textMode';
import { DecisionGraphText } from './DecisionGraphText';

beforeEach(() => {
  HTMLElement.prototype.scrollTo = () => {};
  vi.stubGlobal('IntersectionObserver', undefined);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const TABLE = tableOf(3);
const CHANGED: ReadonlySet<string> = new Set(['r1']);

const Host = ({
  onUndoChanges,
  onUndo,
  fromNodeOnly = false,
}: {
  onUndoChanges?: () => void;
  onUndo?: () => void;
  fromNodeOnly?: boolean;
}) => {
  const [changed, setChanged] = useState(true);
  const undo = changed ? () => setChanged(false) : undefined;
  return (
    <DecisionGraphText
      nodes={SINGLE_DECISION.nodes.map((node) =>
        node.kind === 'decision' ? { ...node, onUndoChanges: undo } : node
      )}
      renderBody={(decisionId): FixtureGraphBody => ({
        kind: 'table',
        text: textPropsOf({
          rules: wordedRules(TABLE),
          ...tableColumns(TABLE),
          hitPolicy: GRID_SENTENCE_POLICY,
          ariaLabel: `Rules of ${decisionId}`,
          dataTestId: `text-${decisionId}`,
          changedRules: changed ? CHANGED : new Set(),
          onUndo,
          onUndoChanges:
            undo && !fromNodeOnly
              ? () => {
                  onUndoChanges?.();
                  undo();
                }
              : undefined,
        }),
      })}
      mode={{
        kind: 'edit',
        selected: null,
        onReveal: () => {},
        edit: { actions: [], wordRefusal: String },
      }}
      dataTestId="graph"
    />
  );
};

const undoButton = () => screen.queryByTestId('graph-undo-changes-risk');
const toggle = () => screen.getByTestId('graph-toggle-risk');

describe('DecisionGraphText undo changes', () => {
  it('keeps the button on a card far from the scrollport, from the decision', async () => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    render(<Host />);
    expect(
      screen.getByTestId('graph-body-risk').querySelector('[data-graph-placeholder]')
    ).not.toBeNull();
    await userEvent.click(undoButton() as HTMLElement);
    expect(undoButton()).toBeNull();
    expect(screen.getByTestId('graph-live').textContent).toBe('Changes to Risk undone');
  });

  it("keeps the decision's button once its body mounts without one of its own", async () => {
    render(<Host fromNodeOnly onUndo={() => {}} />);
    expect(screen.getByTestId('text-risk')).toBeInTheDocument();
    expect(undoButton()).not.toBeNull();
    await userEvent.click(undoButton() as HTMLElement);
    expect(undoButton()).toBeNull();
  });

  it("keeps the decision's button once a read-only body mounts", async () => {
    render(<Host fromNodeOnly />);
    expect(screen.getByTestId('text-risk')).toBeInTheDocument();
    expect(undoButton()).not.toBeNull();
    await userEvent.click(undoButton() as HTMLElement);
    expect(undoButton()).toBeNull();
  });

  it('shows the button in the card heading, named for the decision', () => {
    render(<Host />);
    expect(undoButton()?.textContent).toBe('Undo changes');
    expect(undoButton()?.getAttribute('aria-label')).toBe('Undo changes to Risk');
    expect(document.querySelectorAll('[data-changed-badge]')).toHaveLength(1);
  });

  it('passes the table undo key from the button to the decision', async () => {
    const onUndo = vi.fn();
    render(<Host onUndo={onUndo} />);
    (undoButton() as HTMLElement).focus();
    await userEvent.keyboard('{Control>}z{/Control}');
    expect(onUndo).toHaveBeenCalledTimes(1);
  });

  it('a press on Undo changes does not fold the card', async () => {
    const onUndoChanges = vi.fn();
    render(<Host onUndoChanges={onUndoChanges} />);
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    await userEvent.click(undoButton() as HTMLElement);
    expect(onUndoChanges).toHaveBeenCalledTimes(1);
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(screen.queryByTestId('graph-body-risk')).not.toBeNull();
    expect(screen.getByTestId('graph-live').textContent).toBe('Changes to Risk undone');
  });

  it('moves focus to the card toggle after Undo changes', async () => {
    render(<Host />);
    await userEvent.click(undoButton() as HTMLElement);
    expect(undoButton()).toBeNull();
    expect(document.activeElement).toBe(toggle());
  });
});
