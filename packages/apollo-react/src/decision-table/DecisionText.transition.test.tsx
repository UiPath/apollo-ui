import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { startTransition, Suspense, use, useState } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { installEscapeCloseRequest, installModalInertness } from './__fixtures__/modalDialog';
import {
  COLUMN_TYPES,
  type FixtureOffer,
  HIT_POLICIES,
  MULTI_SENTENCE_COLUMNS,
  MULTI_SENTENCE_POLICY,
  MULTI_SENTENCE_RULES,
  offerOf,
  wordRefusal,
} from './__fixtures__/sentences.fixtures';
import type { FixtureEdit } from './__fixtures__/textMode';
import { DecisionText } from './DecisionText';
import type { SentenceValueId } from './sentenceTypes';

vi.unmock('@uipath/apollo-wind/components/ui/tooltip');
afterEach(cleanup);
let uninstallEscape: () => void = () => {};
let uninstallInertness: () => void = () => {};
beforeAll(() => {
  uninstallEscape = installEscapeCloseRequest();
  uninstallInertness = installModalInertness();
});
afterAll(() => {
  uninstallEscape();
  uninstallInertness();
});

const OPS: readonly FixtureOffer[] = [offerOf('<', 'single'), offerOf('>', 'single')];
const at = (rowId: string, columnId: string, index = 0): SentenceValueId => ({
  rowId,
  columnId,
  index,
});
const operatorButton = () => screen.getByTestId('nl-editor-operator');
const group = () => {
  const found = document.querySelector<HTMLElement>('[data-condition-editor]');
  if (!found) throw new Error('no entered condition');
  return within(found);
};
const pressAway = () => fireEvent.pointerDown(document.body);
const never = new Promise<void>(() => {});
const Gate = ({ wait }: { wait: boolean }) => {
  if (wait) use(never);
  return null;
};

describe('DecisionText value popover across a suspended transition', () => {
  it.each([
    ['an outcome', 'decision', false],
    ['a condition with other offers', 'debt', false],
    ['nothing', 'decision', true],
  ])('commits the shown editor in its own offers after a suspended transition to %s', (_, other, skip) => {
    const onCommit = vi.fn();
    let openOther: () => void = () => {};
    const valueField: FixtureEdit['valueField'] = (cell) =>
      cell.columnId === 'debt'
        ? {
            kind: 'condition',
            allowedValues: [],
            expression: '< 1',
            operators: [offerOf('<', 'single'), offerOf('!=', 'single')],
            held: { shape: 'single', operator: '<', value: '1' },
          }
        : cell.columnId === 'score'
          ? {
              kind: 'condition',
              allowedValues: [],
              expression: '< 600',
              operators: OPS,
              held: { shape: 'single', operator: '<', value: '600' },
            }
          : { kind: 'outcome', allowedValues: [] };
    const SuspendingHost = () => {
      const [editing, setEditing] = useState<SentenceValueId | null>(at('m3', 'score'));
      openOther = () => startTransition(() => setEditing(at('m2', other)));
      return (
        <Suspense fallback={<p>loading</p>}>
          <DecisionText
            name="Discount"
            table={{
              rules: MULTI_SENTENCE_RULES,
              ...MULTI_SENTENCE_COLUMNS,
              hitPolicy: MULTI_SENTENCE_POLICY,
            }}
            hitPolicies={HIT_POLICIES}
            columnTypes={COLUMN_TYPES}
            ariaLabel="Rules"
            dataTestId="nl"
            mode={{
              kind: 'edit',
              selected: null,
              onSelect: () => {},
              onPolicyChange: () => {},
              onAddRule: () => {},
              onUndo: () => {},
              onRedo: () => {},
              edit: {
                editing,
                onStartEdit: setEditing,
                onCommit,
                onCancel: () => setEditing(null),
                onClearCell: () => {},
                onDeleteRule: () => {},
                valueField,
                wordRefusal,
              },
            }}
          />
          <Gate wait={editing?.rowId === 'm2'} />
        </Suspense>
      );
    };
    render(<SuspendingHost />);
    fireEvent.pointerDown(operatorButton(), { button: 0, ctrlKey: false, pointerType: 'mouse' });
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'is greater than' }));
    const picked = [at('m3', 'score'), { kind: 'single', operator: '>', value: '600' }, 'none'];
    expect(onCommit.mock.calls).toEqual([picked]);
    if (!skip) act(() => openOther());
    expect(operatorButton()).toHaveTextContent('is greater than');
    fireEvent.change(group().getByRole('textbox'), { target: { value: '650' } });
    pressAway();
    expect(onCommit.mock.calls).toEqual([
      picked,
      [at('m3', 'score'), { kind: 'single', operator: '>', value: '650' }, 'none'],
    ]);
  });
});

describe('DecisionText value popover reopened after a value with no row', () => {
  it.each([
    [false],
    [true],
  ])('shows the host field of the second opening (host has onCancel: %s)', (withCancel) => {
    let drive: (editing: SentenceValueId | null, version?: number) => void = () => {};
    const Host = () => {
      const [state, setState] = useState<{ editing: SentenceValueId | null; version: number }>({
        editing: at('m3', 'score'),
        version: 0,
      });
      drive = (editing, version) => setState((s) => ({ editing, version: version ?? s.version }));
      const valueField: FixtureEdit['valueField'] = (cell) =>
        cell.columnId === 'score'
          ? {
              kind: 'condition',
              allowedValues: [],
              expression: state.version === 0 ? '< 600' : '> 700',
              operators: [offerOf('<', 'single'), offerOf('>', 'single')],
              held:
                state.version === 0
                  ? { shape: 'single', operator: '<', value: '600' }
                  : { shape: 'single', operator: '>', value: '700' },
            }
          : { kind: 'outcome', allowedValues: [] };
      return (
        <DecisionText
          name="Discount"
          table={{
            rules: MULTI_SENTENCE_RULES,
            ...MULTI_SENTENCE_COLUMNS,
            hitPolicy: MULTI_SENTENCE_POLICY,
          }}
          hitPolicies={HIT_POLICIES}
          columnTypes={COLUMN_TYPES}
          ariaLabel="Rules"
          dataTestId="nl"
          mode={{
            kind: 'edit',
            selected: null,
            onSelect: () => {},
            onPolicyChange: () => {},
            onAddRule: () => {},
            onUndo: () => {},
            onRedo: () => {},
            edit: {
              editing: state.editing,
              onStartEdit: (value) => drive(value),
              onCommit: () => {},
              onCancel: withCancel ? () => drive(null) : undefined,
              onClearCell: () => {},
              onDeleteRule: () => {},
              valueField,
              wordRefusal,
            },
          }}
        />
      );
    };
    render(<Host />);
    expect(operatorButton()).toHaveTextContent('is less than');
    act(() => drive(at('not-yet-added', 'score'), 1));
    act(() => drive(at('m3', 'score')));
    expect(operatorButton()).toHaveTextContent('is greater than');
    expect(group().getByRole('textbox')).toHaveValue('700');
    act(() => drive(at('m3', 'score', 1), 0));
    expect(operatorButton()).toHaveTextContent('is less than');
    expect(group().getByRole('textbox')).toHaveValue('600');
  });

  it('commits the second opening in the offers the host gives it', () => {
    const onCommit = vi.fn();
    let drive: (editing: SentenceValueId | null, version?: number) => void = () => {};
    const Host = () => {
      const [state, setState] = useState<{ editing: SentenceValueId | null; version: number }>({
        editing: at('m3', 'score'),
        version: 0,
      });
      drive = (editing, version) => setState((s) => ({ editing, version: version ?? s.version }));
      const valueField: FixtureEdit['valueField'] = (cell) =>
        cell.columnId === 'score'
          ? state.version === 0
            ? {
                kind: 'condition',
                allowedValues: [],
                expression: '< 600',
                operators: [offerOf('<', 'single'), offerOf('>', 'single')],
                held: { shape: 'single', operator: '<', value: '600' },
              }
            : {
                kind: 'condition',
                allowedValues: [],
                expression: '> 700',
                operators: [offerOf('>', 'single')],
                held: { shape: 'single', operator: '>', value: '700' },
              }
          : { kind: 'outcome', allowedValues: [] };
      return (
        <DecisionText
          name="Discount"
          table={{
            rules: MULTI_SENTENCE_RULES,
            ...MULTI_SENTENCE_COLUMNS,
            hitPolicy: MULTI_SENTENCE_POLICY,
          }}
          hitPolicies={HIT_POLICIES}
          columnTypes={COLUMN_TYPES}
          ariaLabel="Rules"
          dataTestId="nl"
          mode={{
            kind: 'edit',
            selected: null,
            onSelect: () => {},
            onPolicyChange: () => {},
            onAddRule: () => {},
            onUndo: () => {},
            onRedo: () => {},
            edit: {
              editing: state.editing,
              onStartEdit: (value) => drive(value),
              onCommit,
              onClearCell: () => {},
              onDeleteRule: () => {},
              valueField,
              wordRefusal,
            },
          }}
        />
      );
    };
    render(<Host />);
    act(() => drive(at('not-yet-added', 'score'), 1));
    act(() => drive(at('m3', 'score')));
    pressAway();
    expect(onCommit.mock.calls).toEqual([
      [at('m3', 'score'), { kind: 'single', operator: '>', value: '700' }, 'none'],
    ]);
  });
});
