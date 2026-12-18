import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity, createElement, StrictMode, useEffect, useRef, useState } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { installEscapeCloseRequest, installModalInertness } from './__fixtures__/modalDialog';
import {
  COLUMN_TYPES,
  type FixtureOffer,
  type FixtureOperator,
  HIT_POLICIES,
  MULTI_SENTENCE_COLUMNS,
  MULTI_SENTENCE_POLICY,
  MULTI_SENTENCE_RULES,
  offerOf,
  wordRefusal,
} from './__fixtures__/sentences.fixtures';
import type { FixtureEdit } from './__fixtures__/textMode';
import { DecisionText } from './DecisionText';
import type { SentenceSelection, SentenceValueId } from './sentenceTypes';
import type { ExpressionEditorProps, HeldValues, ValueFieldData } from './valueTypes';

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

const OPS: readonly FixtureOffer[] = [
  offerOf('<', 'single'),
  offerOf('>', 'single'),
  offerOf('between', 'range'),
  offerOf('noneOf', 'list'),
];
const condition = (
  held: HeldValues<FixtureOperator>,
  expression: string,
  allowedValues: readonly string[] = [],
  operators: readonly FixtureOffer[] = OPS
): ValueFieldData<FixtureOperator> => ({
  kind: 'condition',
  allowedValues,
  expression,
  operators,
  held,
});
const LESS_THAN_600 = condition({ shape: 'single', operator: '<', value: '600' }, '< 600');
const EXPRESSION_600: ValueFieldData<FixtureOperator> = {
  kind: 'expression',
  allowedValues: [],
  expression: '< 600',
};
const NO_EXPRESSION: ValueFieldData<FixtureOperator> = { ...EXPRESSION_600, expression: '' };
const at = (rowId: string, columnId: string, index = 0): SentenceValueId => ({
  rowId,
  columnId,
  index,
});

const Host = ({
  initial,
  valueField,
  renderEditor,
  onCommit,
  onCancel = () => {},
  refusesCancel = false,
  cancelsLater = false,
  keepsOpen = false,
}: {
  initial: SentenceValueId;
  valueField: FixtureEdit['valueField'];
  renderEditor?: FixtureEdit['renderEditor'];
  onCommit: FixtureEdit['onCommit'];
  onCancel?: FixtureEdit['onCancel'];
  refusesCancel?: boolean;
  cancelsLater?: boolean;
  keepsOpen?: boolean;
}) => {
  const [editing, setEditing] = useState<SentenceValueId | null>(initial);
  const [selected, setSelected] = useState<SentenceSelection | null>(null);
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
        selected,
        onSelect: setSelected,
        onPolicyChange: () => {},
        onAddRule: () => {},
        onUndo: () => {},
        onRedo: () => {},
        edit: {
          editing,
          onStartEdit: setEditing,
          onCommit: (value, commit, move) => {
            onCommit(value, commit, move);
            if (!keepsOpen) setEditing(null);
          },
          onCancel: () => {
            onCancel();
            if (cancelsLater) setTimeout(() => setEditing(null));
            else if (!refusesCancel) setEditing(null);
          },
          onClearCell: () => {},
          onDeleteRule: () => {},
          valueField,
          renderEditor,
          wordRefusal,
        },
      }}
    />
  );
};

const popover = () => within(screen.getByTestId('nl-value-editor'));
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
const conditionGroup = () => {
  const found = document.querySelector<HTMLElement>('[data-condition-editor]');
  if (!found) throw new Error('no entered condition');
  return within(found);
};
if (!customElements.get('popover-test-shadow')) {
  customElements.define(
    'popover-test-shadow',
    class extends HTMLElement {
      constructor() {
        super();
        this.attachShadow({ mode: 'open' }).appendChild(document.createElement('input'));
      }
    }
  );
}
/** A host editor on the contract, in light DOM or its own shadow root: it reports its text, hands over its handle once mounted, or once `ready` runs when late, and records the keys that reach it, taking them while it owns keys. */
const ContractEditor = ({
  props,
  shadow = false,
  late = false,
  ownsKeys,
  prevents,
  stops = false,
  keys = [],
}: {
  props: ExpressionEditorProps;
  shadow?: boolean;
  late?: boolean;
  ownsKeys?: () => boolean;
  prevents?: boolean;
  stops?: boolean;
  keys?: string[];
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const latest = useRef(props);
  latest.current = props;
  useEffect(() => {
    const host = ref.current;
    if (!host || host.firstChild || host.shadowRoot) return;
    const parent = shadow ? host.attachShadow({ mode: 'open' }) : host;
    const input = document.createElement('input');
    input.setAttribute('data-testid', 'dom-editor');
    input.setAttribute('aria-label', latest.current.ariaLabel);
    input.value = latest.current.value;
    parent.append(input);
    input.addEventListener('input', () => latest.current.onChange(input.value));
    input.addEventListener('keydown', (event) => {
      keys.push(event.key);
      if (prevents ?? ownsKeys?.()) event.preventDefault();
      if (stops) event.stopPropagation();
    });
    const handle = { focus: () => input.focus(), ownsKeys };
    if (late) readyLater = () => act(() => latest.current.onReady(handle));
    else latest.current.onReady(handle);
  }, [shadow, late, ownsKeys, prevents, stops, keys]);
  return <div ref={ref} data-testid="dom-host" />;
};
let readyLater = () => {};

const hostEditor = (props: ExpressionEditorProps) => (
  <div>
    {createElement('popover-test-shadow', { 'data-testid': 'shadow' })}
    <div contentEditable="plaintext-only" suppressContentEditableWarning data-testid="plain">
      600
    </div>
    <div role="slider" tabIndex={0} aria-label="Weight" aria-valuenow={1} data-testid="slider" />
    <a href="#help" data-testid="link">
      Help
    </a>
    <span data-testid="caption">FEEL</span>
    <select aria-label="Dialect" data-testid="dialect">
      <option>FEEL</option>
      <option>JS</option>
    </select>
    <ContractEditor props={props} />
  </div>
);

const domInput = (): HTMLInputElement => {
  const host = screen.getByTestId('dom-host');
  const input = (host.shadowRoot ?? host).querySelector('input');
  if (!input) throw new Error('no host input');
  return input;
};

const typeInto = (input: HTMLInputElement, text: string) => {
  input.value = text;
  fireEvent.input(input);
};

describe('DecisionText value popover settling', () => {
  it('puts the footer links on their own line, above Cancel and Apply', () => {
    render(
      <Host initial={at('m3', 'score')} valueField={() => EXPRESSION_600} onCommit={vi.fn()} />
    );
    const link = popover().getByRole('button', { name: 'Edit expression' });
    const apply = popover().getByRole('button', { name: 'Apply' });
    const links = link.parentElement;
    const actions = apply.parentElement;
    expect(links?.parentElement).toBe(actions?.parentElement);
    expect(links?.nextElementSibling).toBe(actions);
    expect(links?.parentElement).toHaveClass('flex-col');
  });

  it('applies the expression the editor shows, unedited, once the fields changed the value', () => {
    const onCommit = vi.fn();
    render(
      <Host
        initial={at('m3', 'score')}
        valueField={() => LESS_THAN_600}
        renderEditor={hostEditor}
        onCommit={onCommit}
      />
    );
    fireEvent.change(screen.getByTestId('nl-editor'), { target: { value: '700' } });
    openExpression();
    const shown = domInput().value;
    fireEvent.click(popover().getByRole('button', { name: 'Apply' }));
    expect(onCommit.mock.calls[0]?.[1]).toEqual({ kind: 'expression', text: shown });
  });

  it('commits a range filled from the single value once the operator becomes a range', () => {
    const onCommit = vi.fn();
    render(
      <Host
        initial={at('m3', 'score')}
        valueField={() => LESS_THAN_600}
        renderEditor={hostEditor}
        onCommit={onCommit}
      />
    );
    pickOperator('is between');
    expect(onCommit.mock.calls[0]?.[1]).toEqual(
      expect.objectContaining({ kind: 'range', low: '600', high: '1200' })
    );
  });

  it("leaves a press on any control in the host's editor its default", () => {
    render(
      <Host
        initial={at('m3', 'score')}
        valueField={() => EXPRESSION_600}
        renderEditor={hostEditor}
        onCommit={vi.fn()}
      />
    );
    fireEvent.click(popover().getByRole('button', { name: 'Edit expression' }));
    const shadowInput = screen.getByTestId('shadow').shadowRoot?.querySelector('input');
    if (!shadowInput) throw new Error('no shadow input');
    expect(
      [
        shadowInput,
        ...['dialect', 'plain', 'slider', 'link'].map((id) => screen.getByTestId(id)),
      ].map((control) => fireEvent.mouseDown(control))
    ).toEqual([true, true, true, true, true]);
  });

  it("keeps a list's last value checked and commits it as the single value once the operator takes one", () => {
    const onCommit = vi.fn();
    const field = () => condition({ shape: 'list', operator: 'noneOf', values: ['"RU"'] }, '');
    render(<Host initial={at('m3', 'country')} valueField={field} onCommit={onCommit} />);
    fireEvent.click(screen.getByTestId('nl-editor-list'));
    fireEvent.click(screen.getByRole('checkbox', { name: '"RU"' }));
    expect(screen.getByRole('checkbox', { name: '"RU"' })).toBeChecked();
    pickOperator('is less than');
    expect(onCommit.mock.calls[0]?.[1]).toEqual(
      expect.objectContaining({ kind: 'single', value: '"RU"' })
    );
  });

  it('keeps the last checked value of a list with allowed values checked', () => {
    const onCommit = vi.fn();
    const field = () =>
      condition({ shape: 'list', operator: 'noneOf', values: ['"RU"', '"KP"'] }, '', ['"CN"']);
    render(<Host initial={at('m2', 'country')} valueField={field} onCommit={onCommit} />);
    fireEvent.click(screen.getByTestId('nl-editor-list'));
    fireEvent.click(screen.getByRole('checkbox', { name: '"RU"' }));
    const last = screen.getByRole('checkbox', { name: '"KP"' });
    expect(last).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(last);
    expect(last).toBeChecked();
    expect(screen.getByRole('checkbox', { name: '"RU"' })).not.toBeChecked();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('commits the held From once a range whose From is a space turns into a single value with allowed values', () => {
    const onCommit = vi.fn();
    const field = () =>
      condition(
        {
          shape: 'range',
          operator: 'between',
          low: '"RU"',
          high: '"KP"',
          ends: { lowInclusive: true, highInclusive: true },
        },
        '',
        ['"CN"']
      );
    render(<Host initial={at('m2', 'country')} valueField={field} onCommit={onCommit} />);
    fireEvent.change(screen.getByRole('textbox', { name: 'From' }), { target: { value: ' ' } });
    pickOperator('is less than');
    expect(onCommit.mock.calls[0]?.[1]).toEqual(
      expect.objectContaining({ kind: 'single', value: '"RU"' })
    );
  });

  it.each<[string, ValueFieldData<FixtureOperator>]>([
    ['its text field', NO_EXPRESSION],
    ['an allowed value', { ...NO_EXPRESSION, allowedValues: ['"CN"', '"US"'] }],
  ])('leaves Tab and Shift+Tab to the browser from %s of an expression that cannot apply yet', (_, field) => {
    render(<Host initial={at('m3', 'country')} valueField={() => field} onCommit={vi.fn()} />);
    const stop =
      field.allowedValues.length > 0
        ? popover().getAllByRole('radio')[0]
        : screen.getByTestId('nl-editor');
    if (!stop) throw new Error('no field');
    expect([
      fireEvent.keyDown(stop, { key: 'Tab' }),
      fireEvent.keyDown(stop, { key: 'Tab', shiftKey: true }),
      fireEvent.keyDown(stop, { key: 'Enter' }),
    ]).toEqual([true, true, false]);
  });

  it("leaves a press off the host editor's controls its default, keeping the popover open", () => {
    const onCommit = vi.fn();
    render(
      <Host
        initial={at('m3', 'score')}
        valueField={() => EXPRESSION_600}
        renderEditor={hostEditor}
        onCommit={onCommit}
      />
    );
    fireEvent.click(popover().getByRole('button', { name: 'Edit expression' }));
    expect(fireEvent.mouseDown(screen.getByTestId('caption'))).toBe(true);
    fireEvent.click(screen.getByTestId('caption'));
    expect(screen.getByTestId('nl-value-editor')).toBeInTheDocument();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('offers each allowed value once, checking the held one', () => {
    render(
      <Host
        initial={at('m3', 'score')}
        valueField={() => ({
          ...EXPRESSION_600,
          expression: '600',
          allowedValues: ['600', '600', '700'],
        })}
        onCommit={vi.fn()}
      />
    );
    const radios = popover().getAllByRole('radio');
    expect(radios.map((radio) => radio.getAttribute('aria-checked'))).toEqual(['true', 'false']);
  });

  it.each<[string, ValueFieldData<FixtureOperator>, boolean, SentenceValueId, boolean]>([
    ['an expression field', EXPRESSION_600, false, at('m3', 'score'), false],
    ['a single value opened as its expression', LESS_THAN_600, true, at('m3', 'score'), true],
    [
      'a range opened as its expression',
      condition(
        {
          shape: 'range',
          operator: 'between',
          low: '600',
          high: '700',
          ends: { lowInclusive: true, highInclusive: true },
        },
        '[600..700]'
      ),
      true,
      at('m3', 'score'),
      true,
    ],
    ["the host's expression editor", EXPRESSION_600, true, at('m3', 'score'), false],
    [
      'an outcome with allowed values',
      { kind: 'outcome', allowedValues: ['0', '5000'] },
      false,
      at('m3', 'limit'),
      false,
    ],
  ])('opens the popover of %s as a modal dialog, leaving Tab and Shift+Tab to the browser', (_, field, expression, cell, inline) => {
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
    const onCommit = vi.fn();
    render(
      <Host initial={cell} valueField={() => field} renderEditor={hostEditor} onCommit={onCommit} />
    );
    if (inline) openExpression();
    else if (expression)
      fireEvent.click(popover().getByRole('button', { name: 'Edit expression' }));
    const dialog = screen.getByTestId('nl-value-editor');
    expect(dialog.tagName).toBe('DIALOG');
    expect(showModal.mock.contexts).toEqual([dialog]);
    const apply = popover().getByRole('button', { name: 'Apply' });
    apply.focus();
    expect(fireEvent.keyDown(apply, { key: 'Tab' })).toBe(true);
    expect(fireEvent.keyDown(apply, { key: 'Tab', shiftKey: true })).toBe(true);
    expect(onCommit).not.toHaveBeenCalled();
    showModal.mockRestore();
  });
});

describe('DecisionText popover of a condition opened as its expression', () => {
  it('shows the expression and Cancel and Apply, with no operator list, fields or Edit expression', () => {
    render(
      <Host initial={at('m3', 'score')} valueField={() => LESS_THAN_600} onCommit={vi.fn()} />
    );
    openExpression();
    expect(screen.getByTestId('nl-editor-expression-editor')).toHaveValue('< 600');
    expect(popover().queryByRole('combobox')).toBeNull();
    expect(popover().queryByRole('button', { name: 'Edit expression' })).toBeNull();
    expect(popover().getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(popover().getByRole('button', { name: 'Apply' })).toBeInTheDocument();
  });

  it('commits the condition as it opened when Apply finds the expression unedited', () => {
    const onCommit = vi.fn();
    render(
      <Host initial={at('m3', 'score')} valueField={() => LESS_THAN_600} onCommit={onCommit} />
    );
    openExpression();
    fireEvent.click(popover().getByRole('button', { name: 'Apply' }));
    expect(onCommit.mock.calls).toEqual([
      [at('m3', 'score'), { kind: 'single', operator: '<', value: '600' }, 'none'],
    ]);
  });

  it('commits the edited expression on Apply', () => {
    const onCommit = vi.fn();
    render(
      <Host initial={at('m3', 'score')} valueField={() => LESS_THAN_600} onCommit={onCommit} />
    );
    openExpression();
    fireEvent.change(screen.getByTestId('nl-editor-expression-editor'), {
      target: { value: '> 700' },
    });
    fireEvent.click(popover().getByRole('button', { name: 'Apply' }));
    expect(onCommit.mock.calls).toEqual([
      [at('m3', 'score'), { kind: 'expression', text: '> 700' }, 'none'],
    ]);
  });
});

describe('DecisionText expression editor contract', () => {
  const field = () => EXPRESSION_600;
  const open = (editor: FixtureEdit['renderEditor'], onCommit = vi.fn()) => {
    render(
      <Host
        initial={at('m3', 'score')}
        valueField={field}
        renderEditor={editor}
        onCommit={onCommit}
      />
    );
    fireEvent.click(popover().getByRole('button', { name: 'Edit expression' }));
    return onCommit;
  };
  const activeIn = (input: HTMLInputElement) =>
    (input.getRootNode() as Document | ShadowRoot).activeElement === input;

  it('focuses an editor in its own shadow root on open', () => {
    open((props) => <ContractEditor props={props} shadow />);
    expect(activeIn(domInput())).toBe(true);
  });

  it('focuses the editor on open and applies its text on Enter, keeping the key from it', () => {
    const keys: string[] = [];
    const onCommit = open((props) => <ContractEditor props={props} keys={keys} />);
    expect(activeIn(domInput())).toBe(true);
    expect(domInput().value).toBe('< 600');
    typeInto(domInput(), '> 1');
    expect(fireEvent.keyDown(domInput(), { key: 'Enter' })).toBe(false);
    expect(onCommit.mock.calls).toEqual([
      [at('m3', 'score'), { kind: 'expression', text: '> 1' }, 'down'],
    ]);
    expect(keys).toEqual([]);
  });

  it('cancels on Escape from the editor, writing nothing', () => {
    const keys: string[] = [];
    const onCommit = open((props) => <ContractEditor props={props} keys={keys} />);
    typeInto(domInput(), '> 1');
    expect(fireEvent.keyDown(domInput(), { key: 'Escape' })).toBe(false);
    expect(screen.queryByTestId('nl-value-editor')).toBeNull();
    expect(onCommit).not.toHaveBeenCalled();
    expect(keys).toEqual([]);
  });

  it('leaves Tab and Shift+Tab from the editor to the browser, keeping them from the editor and applying nothing', () => {
    const keys: string[] = [];
    const onCommit = open((props) => <ContractEditor props={props} keys={keys} />);
    expect([
      fireEvent.keyDown(domInput(), { key: 'Tab' }),
      fireEvent.keyDown(domInput(), { key: 'Tab', shiftKey: true }),
    ]).toEqual([true, true]);
    expect(keys).toEqual([]);
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('leaves Enter, Escape and Tab to an editor that owns them, but not Shift+Tab', () => {
    const keys: string[] = [];
    const onCommit = open((props) => (
      <ContractEditor props={props} keys={keys} ownsKeys={() => true} />
    ));
    for (const key of ['Enter', 'Escape', 'Tab']) fireEvent.keyDown(domInput(), { key });
    fireEvent.keyDown(domInput(), { key: 'Tab', shiftKey: true });
    expect(keys).toEqual(['Enter', 'Escape', 'Tab']);
    expect(screen.getByTestId('nl-value-editor')).toBeInTheDocument();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it.each([
    { isComposing: true },
    { keyCode: 229 },
  ])('applies nothing on an Enter while text composes (%o)', (composing) => {
    const onCommit = open((props) => <ContractEditor props={props} />);
    fireEvent.keyDown(domInput(), { key: 'Enter', ...composing });
    fireEvent.keyDown(domInput(), { key: 'Escape', ...composing });
    expect(screen.getByTestId('nl-value-editor')).toBeInTheDocument();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('holds focus on the frame while the editor is not ready, stays cancellable, and moves focus in once it is', () => {
    open((props) => <ContractEditor props={props} late />);
    const frame = document.activeElement;
    expect(frame).toBe(screen.getByTestId('dom-host').parentElement);
    expect(frame).toHaveAttribute('tabindex', '0');
    readyLater();
    expect(activeIn(domInput())).toBe(true);
    expect(frame).toHaveAttribute('tabindex', '-1');
  });

  it('cancels from Escape on the frame of an editor that is not ready', () => {
    const onCommit = open((props) => <ContractEditor props={props} late />);
    const frame = document.activeElement;
    if (!(frame instanceof HTMLElement)) throw new Error('no frame');
    fireEvent.keyDown(frame, { key: 'Escape' });
    expect(screen.queryByTestId('nl-value-editor')).toBeNull();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('leaves focus where it moved while the editor was not ready', () => {
    open((props) => <ContractEditor props={props} late />);
    const cancel = popover().getByRole('button', { name: 'Cancel' });
    cancel.focus();
    readyLater();
    expect(document.activeElement).toBe(cancel);
  });

  it('moves focus into an editor that replaced its focused input, and applies its text on Enter', () => {
    let remount = () => {};
    const Remounting = ({ props }: { props: ExpressionEditorProps }) => {
      const ref = useRef<HTMLDivElement | null>(null);
      const latest = useRef(props);
      latest.current = props;
      useEffect(() => {
        const host = ref.current;
        if (!host) return;
        const make = () => {
          const input = host.appendChild(document.createElement('input'));
          input.setAttribute('data-testid', 'dom-editor');
          input.value = latest.current.value;
          input.addEventListener('input', () => latest.current.onChange(input.value));
          latest.current.onReady({ focus: () => input.focus() });
          return input;
        };
        let input = make();
        remount = () =>
          act(() => {
            input.remove();
            latest.current.onReady(null);
            input = make();
          });
      }, []);
      return <div ref={ref} data-testid="dom-host" />;
    };
    const onCommit = open((props) => <Remounting props={props} />);
    typeInto(domInput(), '> 1');
    remount();
    expect(document.activeElement).toBe(domInput());
    fireEvent.keyDown(domInput(), { key: 'Enter' });
    expect(onCommit.mock.calls).toEqual([
      [at('m3', 'score'), { kind: 'expression', text: '> 1' }, 'down'],
    ]);
  });

  it('hands focus to the editor from a press around it', () => {
    open(hostEditor);
    popover().getByRole('button', { name: 'Cancel' }).focus();
    act(() => screen.getByTestId('dom-host').closest<HTMLElement>('[tabindex]')?.focus());
    expect(document.activeElement).toBe(domInput());
  });

  it('opens its own text field on the expression without a host editor, and applies what is typed', () => {
    const onCommit = vi.fn();
    render(<Host initial={at('m3', 'score')} valueField={field} onCommit={onCommit} />);
    const name = popover().getByRole('textbox').getAttribute('aria-label');
    fireEvent.click(popover().getByRole('button', { name: 'Edit expression' }));
    const text = screen.getByTestId('nl-editor-expression-editor');
    expect(document.activeElement).toBe(text);
    expect(text).toHaveValue('< 600');
    expect(text).toHaveAttribute('aria-label', name);
    fireEvent.change(text, { target: { value: '> 1' } });
    fireEvent.keyDown(text, { key: 'Enter' });
    expect(onCommit.mock.calls).toEqual([
      [at('m3', 'score'), { kind: 'expression', text: '> 1' }, 'down'],
    ]);
  });
});

describe('DecisionText value popover whose view stops rendering', () => {
  const observers = new Set<ResizeObserverCallback>();
  class FiringResizeObserver {
    readonly #callback: ResizeObserverCallback;
    constructor(callback: ResizeObserverCallback) {
      this.#callback = callback;
    }
    observe() {
      observers.add(this.#callback);
    }
    unobserve() {}
    disconnect() {
      observers.delete(this.#callback);
    }
  }
  const resizeAll = () =>
    act(() => {
      for (const callback of [...observers]) callback([], {} as ResizeObserver);
    });
  const field = () => EXPRESSION_600;
  const dialog = () => document.querySelector('dialog');

  beforeEach(() => {
    observers.clear();
    vi.stubGlobal('ResizeObserver', FiringResizeObserver);
    const focusedBefore = new WeakMap<HTMLDialogElement, Element | null>();
    const showModal = HTMLDialogElement.prototype.showModal;
    vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(function (
      this: HTMLDialogElement
    ) {
      focusedBefore.set(this, document.activeElement);
      showModal.call(this);
      this.querySelector<HTMLElement>(
        ':is(button, input, select, textarea, [tabindex]):not(:disabled)'
      )?.focus();
    });
    vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function (
      this: HTMLDialogElement
    ) {
      if (!this.open) return;
      this.removeAttribute('open');
      const before = focusedBefore.get(this);
      if (before instanceof HTMLElement && this.contains(document.activeElement)) before.focus();
      setTimeout(() => this.dispatchEvent(new Event('close')));
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const closeEvents = () => act(() => new Promise((resolve) => setTimeout(resolve)));

  it.each<[string, (frame: HTMLElement) => void]>([
    ['is display: none', (frame) => frame.style.setProperty('display', 'none')],
    ['is taken out of the document', (frame) => frame.remove()],
  ])('cancels the popover, writing nothing, once its frame %s', (_, hide) => {
    const onCommit = vi.fn();
    const { container } = render(
      <Host initial={at('m3', 'score')} valueField={field} onCommit={onCommit} />
    );
    expect(dialog()?.open).toBe(true);
    hide(container);
    resizeAll();
    expect(within(container).queryByTestId('nl-value-editor')).toBeNull();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('moves focus to the next rule once Enter applies the popover', async () => {
    const onCommit = vi.fn();
    const { container } = render(
      <Host initial={at('m3', 'score')} valueField={field} onCommit={onCommit} />
    );
    fireEvent.keyDown(popover().getByRole('textbox'), { key: 'Escape' });
    await closeEvents();
    const chip = container.querySelector<HTMLElement>(
      'li[data-row-id="m3"] [data-kind="value"][data-column-id="score"]'
    );
    if (!chip) throw new Error('no score value in m3');
    chip.focus();
    fireEvent.click(chip);
    const text = popover().getByRole('textbox');
    text.focus();
    fireEvent.keyDown(text, { key: 'Enter' });
    await closeEvents();
    expect(onCommit).toHaveBeenCalledWith(at('m3', 'score'), expect.anything(), 'down');
    expect(document.activeElement?.closest('li[data-row-id]')?.getAttribute('data-row-id')).toBe(
      'm4'
    );
  });

  it('closes the popover of a host that refuses the cancel while its frame is hidden, and opens it again on its first control once shown', async () => {
    const onCommit = vi.fn();
    const { container } = render(
      <Host initial={at('m3', 'score')} valueField={field} onCommit={onCommit} refusesCancel />
    );
    container.style.setProperty('display', 'none');
    resizeAll();
    await closeEvents();
    expect(dialog()?.open).toBe(false);
    container.style.removeProperty('display');
    resizeAll();
    expect(dialog()?.open).toBe(true);
    expect(document.activeElement).toBe(popover().getByRole('textbox'));
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("keeps the popover open and focused through StrictMode's second run of its effects", async () => {
    render(
      <StrictMode>
        <Host initial={at('m3', 'score')} valueField={field} onCommit={vi.fn()} />
      </StrictMode>
    );
    await closeEvents();
    expect(dialog()?.open).toBe(true);
    expect(document.activeElement).toBe(popover().getByRole('textbox'));
  });

  it('opens and applies the popover in a browser without checkVisibility', async () => {
    const checkVisibility = Element.prototype.checkVisibility;
    Reflect.deleteProperty(Element.prototype, 'checkVisibility');
    try {
      const onCommit = vi.fn();
      render(<Host initial={at('m3', 'score')} valueField={field} onCommit={onCommit} />);
      resizeAll();
      expect(dialog()?.open).toBe(true);
      fireEvent.click(popover().getByRole('button', { name: 'Apply' }));
      await closeEvents();
      expect(onCommit).toHaveBeenCalledWith(at('m3', 'score'), expect.anything(), 'none');
    } finally {
      Element.prototype.checkVisibility = checkVisibility;
    }
  });

  it('closes the popover while an Activity hides its view, and opens it again on its first control once shown', async () => {
    const onCommit = vi.fn();
    const view = (mode: 'visible' | 'hidden') => (
      <Activity mode={mode}>
        <Host initial={at('m3', 'score')} valueField={field} onCommit={onCommit} />
      </Activity>
    );
    const { rerender } = render(view('visible'));
    expect(dialog()?.open).toBe(true);
    rerender(view('hidden'));
    await closeEvents();
    expect(dialog()?.open).toBe(false);
    rerender(view('visible'));
    expect(dialog()?.open).toBe(true);
    expect(document.activeElement).toBe(popover().getByRole('textbox'));
    expect(onCommit).not.toHaveBeenCalled();
  });
});

describe('DecisionText popover Shift+Tab at its start', () => {
  const field = EXPRESSION_600;

  it.each<[string, ValueFieldData<FixtureOperator>, SentenceValueId]>([
    ['Apply', field, at('m3', 'score')],
    ['Cancel', NO_EXPRESSION, at('m3', 'country')],
  ])('sends Shift+Tab from the first control to the last action, %s', async (name, valueField, value) => {
    const user = userEvent.setup();
    const onCommit = vi.fn();
    render(<Host initial={value} valueField={() => valueField} onCommit={onCommit} />);
    expect(popover().getByRole('button', { name: 'Apply' }).hasAttribute('disabled')).toBe(
      name === 'Cancel'
    );
    popover().getByRole('textbox').focus();
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(popover().getByRole('button', { name }));
    expect(onCommit).not.toHaveBeenCalled();
  });
});

describe('DecisionText popover Tab at its end', () => {
  const field = EXPRESSION_600;

  it.each<[string, ValueFieldData<FixtureOperator>, SentenceValueId]>([
    ['Apply', field, at('m3', 'score')],
    ['Cancel', NO_EXPRESSION, at('m3', 'country')],
  ])('sends Tab from the last action, %s, to the first control', async (name, valueField, value) => {
    const user = userEvent.setup({ delay: null });
    const onCommit = vi.fn();
    render(<Host initial={value} valueField={() => valueField} onCommit={onCommit} />);
    const action = popover().getByRole('button', { name });
    action.focus();
    expect(fireEvent.keyDown(action, { key: 'Tab' })).toBe(true);
    await user.tab();
    expect(document.activeElement).toBe(popover().getByRole('textbox'));
    expect(onCommit).not.toHaveBeenCalled();
  });

  it.each([
    'altKey',
    'ctrlKey',
    'metaKey',
  ])('leaves Tab with %s on the last action to the browser', (modifier) => {
    render(<Host initial={at('m3', 'score')} valueField={() => field} onCommit={vi.fn()} />);
    const apply = popover().getByRole('button', { name: 'Apply' });
    apply.focus();
    fireEvent.keyDown(apply, { key: 'Tab', [modifier]: true });
    expect(document.activeElement).toBe(apply);
  });

  it('sends focus that reaches past the last control to the last action', () => {
    render(<Host initial={at('m3', 'score')} valueField={() => field} onCommit={vi.fn()} />);
    const end = screen.getByTestId('nl-value-editor').lastElementChild;
    if (!(end instanceof HTMLElement)) throw new Error('no end of the popover');
    end.focus();
    expect(document.activeElement).toBe(popover().getByRole('button', { name: 'Apply' }));
  });
});

describe('DecisionText popover Escape during composition', () => {
  it.each([
    { isComposing: true },
    { keyCode: 229 },
  ])('keeps the popover open on an Escape while text composes (%o), and cancels on the next', (composing) => {
    const onCommit = vi.fn();
    render(
      <Host initial={at('m3', 'score')} valueField={() => EXPRESSION_600} onCommit={onCommit} />
    );
    const text = popover().getByRole('textbox');
    fireEvent.keyDown(text, { key: 'Escape', ...composing });
    expect(screen.getByTestId('nl-value-editor')).toBeInTheDocument();
    fireEvent.keyDown(text, { key: 'Escape' });
    expect(screen.queryByTestId('nl-value-editor')).not.toBeInTheDocument();
    expect(onCommit).not.toHaveBeenCalled();
  });
});

describe('DecisionText popover Escape for a host that cancels later or refuses', () => {
  const field = () => EXPRESSION_600;
  const closeEvents = () => act(() => new Promise((resolve) => setTimeout(resolve)));
  const editors: [string, FixtureEdit['renderEditor'], boolean, () => HTMLElement, number][] = [
    ['the value field', undefined, false, () => popover().getByRole('textbox'), 1],
    [
      'the default expression editor',
      undefined,
      true,
      () => screen.getByTestId('nl-editor-expression-editor'),
      1,
    ],
    [
      'a host editor that leaves Escape to the popover',
      (props) => <ContractEditor props={props} prevents />,
      true,
      domInput,
      1,
    ],
    [
      'a host editor that owns Escape and prevents it',
      (props) => <ContractEditor props={props} ownsKeys={() => true} />,
      true,
      domInput,
      0,
    ],
    [
      'a host editor that owns Escape without preventing it',
      (props) => <ContractEditor props={props} ownsKeys={() => true} prevents={false} />,
      true,
      domInput,
      1,
    ],
  ];
  it.each(
    (['cancels later', 'refuses'] as const).flatMap((host) =>
      editors.map((editor) => [host, ...editor] as const)
    )
  )('calls the cancel of a host that %s once per Escape from %s', async (host, _, renderEditor, expression, target, count) => {
    const onCancel = vi.fn();
    render(
      <Host
        initial={at('m3', 'score')}
        valueField={field}
        renderEditor={renderEditor}
        onCommit={vi.fn()}
        onCancel={onCancel}
        cancelsLater={host === 'cancels later'}
        refusesCancel={host === 'refuses'}
      />
    );
    if (expression) fireEvent.click(popover().getByRole('button', { name: 'Edit expression' }));
    fireEvent.keyDown(target(), { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(count);
    if (host === 'refuses') {
      fireEvent.keyDown(target(), { key: 'Escape' });
      expect(onCancel).toHaveBeenCalledTimes(2 * count);
    }
    await closeEvents();
    expect(onCancel).toHaveBeenCalledTimes(host === 'refuses' ? 2 * count : count);
  });
});

describe('DecisionText expression editor during composition', () => {
  const field = () => EXPRESSION_600;
  const keys: string[] = [];
  const editors: [string, FixtureEdit['renderEditor'], () => HTMLElement, string[]][] = [
    ['the default editor', undefined, () => screen.getByTestId('nl-editor-expression-editor'), []],
    [
      'a host editor',
      (props) => <ContractEditor props={props} keys={keys} />,
      domInput,
      ['Enter', 'Escape'],
    ],
    [
      'a host editor that stops the keys it gets',
      (props) => <ContractEditor props={props} ownsKeys={() => false} stops keys={keys} />,
      domInput,
      ['Enter', 'Escape'],
    ],
  ];
  it.each(
    [{ isComposing: true }, { keyCode: 229 }].flatMap((composing) =>
      editors.map((editor) => [composing, ...editor] as const)
    )
  )('leaves an Enter and an Escape while text composes (%o) to the IME of %s, cancelling and applying nothing', (composing, _, renderEditor, target, reached) => {
    keys.length = 0;
    const onCommit = vi.fn();
    const onCancel = vi.fn();
    render(
      <Host
        initial={at('m3', 'score')}
        valueField={field}
        renderEditor={renderEditor}
        onCommit={onCommit}
        onCancel={onCancel}
      />
    );
    fireEvent.click(popover().getByRole('button', { name: 'Edit expression' }));
    expect(fireEvent.keyDown(target(), { key: 'Enter', ...composing })).toBe(true);
    fireEvent.keyDown(target(), { key: 'Escape', ...composing });
    expect(screen.getByTestId('nl-value-editor')).toBeInTheDocument();
    expect(onCancel).not.toHaveBeenCalled();
    expect(onCommit).not.toHaveBeenCalled();
    expect(keys).toEqual(reached);
    fireEvent.keyDown(target(), { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe('DecisionText popover field kinds', () => {
  const apply = () => fireEvent.click(popover().getByRole('button', { name: 'Apply' }));

  it.each<[string, ValueFieldData<FixtureOperator>, () => void, () => void]>([
    [
      'picked',
      condition(
        { shape: 'single', operator: '<', value: '600' },
        '< 600',
        [],
        [...OPS, offerOf('isEmpty', 'valueless')]
      ),
      () => pickOperator('is empty'),
      () => {},
    ],
    [
      'held',
      condition(
        { shape: 'valueless', operator: 'isEmpty' },
        '',
        [],
        [...OPS, offerOf('isEmpty', 'valueless')]
      ),
      () => {},
      pressAway,
    ],
  ])('shows no value field for a valueless operator %s, and commits it without a value', (_, field, before, settle) => {
    const onCommit = vi.fn();
    render(
      <Host initial={at('m3', 'score')} valueField={() => field} onCommit={onCommit} keepsOpen />
    );
    before();
    expect(operatorButton()).toHaveTextContent('is empty');
    expect(conditionGroup().queryByRole('textbox')).toBeNull();
    expect(conditionGroup().queryByRole('radio')).toBeNull();
    expect(conditionGroup().queryByRole('checkbox')).toBeNull();
    expect(screen.queryByTestId('nl-editor-value')).toBeNull();
    settle();
    expect(onCommit.mock.calls).toEqual([
      [at('m3', 'score'), { kind: 'valueless', operator: 'isEmpty' }, 'none'],
    ]);
  });

  it("opens an expression field's text field on the field's expression, without operators, and commits the text", () => {
    const onCommit = vi.fn();
    render(
      <Host
        initial={at('m3', 'score')}
        valueField={() => ({ kind: 'expression', allowedValues: [], expression: '< 600' })}
        onCommit={onCommit}
      />
    );
    const text = screen.getByTestId('nl-editor');
    expect(text).toHaveValue('< 600');
    expect(popover().queryByRole('combobox', { name: 'Operator' })).toBeNull();
    fireEvent.change(text, { target: { value: '> limitFloor' } });
    apply();
    expect(onCommit.mock.calls).toEqual([
      [at('m3', 'score'), { kind: 'expression', text: '> limitFloor' }, 'none'],
    ]);
  });

  it('opens a held operator the host leaves out of its operators as its expression', () => {
    const onCommit = vi.fn();
    render(
      <Host
        initial={at('m3', 'score')}
        valueField={() => condition({ shape: 'single', operator: '!=', value: '600' }, '!= 600')}
        onCommit={onCommit}
      />
    );
    expect(popover().queryByRole('combobox', { name: 'Operator' })).toBeNull();
    const field = popover().getByRole('textbox');
    expect(field).toHaveValue('!= 600');
    fireEvent.change(field, { target: { value: '!= 650' } });
    apply();
    expect(onCommit.mock.calls).toEqual([
      [at('m3', 'score'), { kind: 'expression', text: '!= 650' }, 'none'],
    ]);
  });
});

describe('DecisionText popover keeps what the text field holds', () => {
  it('opens Edit expression of an expression field on what was typed, and applies it', async () => {
    const user = userEvent.setup();
    const onCommit = vi.fn();
    render(
      <Host
        initial={at('m3', 'score')}
        valueField={() => ({ kind: 'expression', allowedValues: [], expression: '< 600' })}
        onCommit={onCommit}
      />
    );
    await user.clear(popover().getByRole('textbox'));
    await user.type(popover().getByRole('textbox'), '> 700');
    await user.click(popover().getByRole('button', { name: 'Edit expression' }));
    expect(screen.getByTestId('nl-editor-expression-editor')).toHaveValue('> 700');
    await user.click(popover().getByRole('button', { name: 'Apply' }));
    expect(onCommit.mock.calls).toEqual([
      [at('m3', 'score'), { kind: 'expression', text: '> 700' }, 'none'],
    ]);
  });

  it('opens Edit expression of an outcome on what was typed, and applies it', async () => {
    const user = userEvent.setup();
    const onCommit = vi.fn();
    render(
      <Host
        initial={at('m3', 'limit')}
        valueField={() => ({ kind: 'outcome', allowedValues: [] })}
        onCommit={onCommit}
      />
    );
    await user.clear(popover().getByRole('textbox'));
    await user.type(popover().getByRole('textbox'), '250');
    await user.click(popover().getByRole('button', { name: 'Edit expression' }));
    expect(screen.getByTestId('nl-editor-expression-editor')).toHaveValue('250');
    await user.keyboard('{Enter}');
    expect(onCommit.mock.calls).toEqual([
      [at('m3', 'limit'), { kind: 'outcome', value: '250' }, 'down'],
    ]);
  });
});

describe('DecisionText popover offers the held value as the host holds it, not as the sentence words it', () => {
  const radioNames = () =>
    popover()
      .getAllByRole('radio')
      .map((radio) => [radio.getAttribute('value'), radio.hasAttribute('aria-describedby')]);

  it('offers a held single value once, by its raw text', async () => {
    const user = userEvent.setup();
    const onCommit = vi.fn();
    render(
      <Host
        initial={at('m3', 'score')}
        valueField={() =>
          condition({ shape: 'single', operator: '<', value: '1000' }, '< 1000', ['1000', '2000'])
        }
        onCommit={onCommit}
      />
    );
    openMenu(screen.getByTestId('nl-editor-value'));
    expect(
      screen
        .getAllByRole('menuitemradio')
        .map((item) => [item.textContent, item.hasAttribute('aria-describedby')])
    ).toEqual([
      ['1000', false],
      ['2000', false],
    ]);
    await user.click(screen.getByRole('menuitemradio', { name: '2000' }));
    expect(onCommit.mock.calls).toEqual([
      [at('m3', 'score'), { kind: 'single', operator: '<', value: '2000' }, 'none'],
    ]);
  });

  const menuValues = () =>
    screen
      .getAllByRole('menuitemradio')
      .map((item) => [item.textContent, item.hasAttribute('aria-describedby')]);

  it('offers the addressed raw list value, not its sentence token, once a single-value operator is picked', () => {
    const onCommit = vi.fn();
    render(
      <Host
        initial={at('m1', 'country', 2)}
        valueField={() =>
          condition(
            { shape: 'list', operator: 'noneOf', values: ['us', 'ca', 'mx'] },
            'not("us", "ca", "mx")',
            ['us', 'ca']
          )
        }
        onCommit={onCommit}
        keepsOpen
      />
    );
    pickOperator('is less than');
    openMenu(screen.getByTestId('nl-editor-value'));
    expect(menuValues()).toEqual([
      ['us', false],
      ['ca', false],
      ['mx', true],
    ]);
    expect(onCommit.mock.calls).toEqual([
      [at('m1', 'country', 2), { kind: 'single', operator: '<', value: 'mx' }, 'none'],
    ]);
  });

  it.each<[string, SentenceValueId, HeldValues<FixtureOperator>, string]>([
    [
      'a blank single value',
      at('m3', 'score'),
      { shape: 'single', operator: '<', value: '' },
      'us',
    ],
    [
      'a range at its blank end',
      at('m1', 'score', 1),
      {
        shape: 'range',
        operator: 'between',
        low: 'ca',
        high: '',
        ends: { lowInclusive: true, highInclusive: true },
      },
      'ca',
    ],
  ])('focuses a listed value once a list operator is picked on %s', (_, cell, held, focused) => {
    render(
      <Host
        initial={cell}
        valueField={() => condition(held, '', ['us', 'ca'])}
        onCommit={vi.fn()}
      />
    );
    pickOperator('is none of');
    expect(screen.getByRole('checkbox', { name: focused })).toHaveFocus();
  });

  it('focuses the typed value, not the held one, once a list operator is picked after typing', async () => {
    const user = userEvent.setup();
    render(
      <Host initial={at('m3', 'score')} valueField={() => LESS_THAN_600} onCommit={vi.fn()} />
    );
    await user.clear(screen.getByTestId('nl-editor'));
    await user.type(screen.getByTestId('nl-editor'), '650');
    pickOperator('is none of');
    expect(screen.getByRole('checkbox', { name: '650' })).toHaveFocus();
  });

  it('a list operator picked on a list with a complete draft commits once and leaves the cell', () => {
    const onCommit = vi.fn();
    render(
      <Host
        initial={at('m1', 'country', 2)}
        valueField={() =>
          condition(
            { shape: 'list', operator: 'noneOf', values: ['us', 'ca', 'mx'] },
            '',
            [],
            [...OPS, offerOf('oneOf', 'list')]
          )
        }
        onCommit={onCommit}
      />
    );
    pickOperator('is one of');
    expect(onCommit.mock.calls).toEqual([
      [
        at('m1', 'country', 2),
        { kind: 'list', operator: 'oneOf', values: ['us', 'ca', 'mx'] },
        'none',
      ],
    ]);
    expect(document.querySelector('[data-condition-editor]')).toBeNull();
  });

  it.each([
    0, 2,
  ])('keeps the held expression of a condition opened as its expression at index %i among the radios after an arrow key', async (index) => {
    const user = userEvent.setup();
    render(
      <Host
        initial={at('m1', 'country', index)}
        valueField={() =>
          condition(
            { shape: 'list', operator: 'noneOf', values: ['us', 'ca', 'mx'] },
            'not("us", "ca", "mx")',
            ['us', 'ca'],
            [offerOf('<', 'single')]
          )
        }
        onCommit={vi.fn()}
      />
    );
    await user.keyboard('{ArrowDown}');
    expect(radioNames()).toContainEqual(['not("us", "ca", "mx")', true]);
  });

  it('offers the addressed raw range end, not its sentence token, once a single-value operator is picked', () => {
    const onCommit = vi.fn();
    render(
      <Host
        initial={at('m1', 'score', 1)}
        valueField={() =>
          condition(
            {
              shape: 'range',
              operator: 'between',
              low: '701',
              high: '851',
              ends: { lowInclusive: true, highInclusive: true },
            },
            '[701..851]',
            ['600']
          )
        }
        onCommit={onCommit}
        keepsOpen
      />
    );
    pickOperator('is less than');
    openMenu(screen.getByTestId('nl-editor-value'));
    expect(menuValues()).toEqual([
      ['600', false],
      ['851', true],
    ]);
    expect(onCommit.mock.calls).toEqual([
      [at('m1', 'score', 1), { kind: 'single', operator: '<', value: '851' }, 'none'],
    ]);
  });
});

describe('DecisionText popover offers the host changes while it is open', () => {
  it.each<[string, readonly FixtureOffer[]]>([
    ['reorders', [offerOf('>', 'single'), offerOf('<', 'single'), offerOf('between', 'range')]],
    ['drops the picked one from', [offerOf('<', 'single')]],
  ])('commits the operator picked from the offers it opened with when the host %s its offers', (_, changed) => {
    let operators: readonly FixtureOffer[] = [...OPS];
    const onCommit = vi.fn();
    render(
      <Host
        initial={at('m3', 'country')}
        valueField={() =>
          condition({ shape: 'single', operator: '<', value: '' }, '', [], operators)
        }
        onCommit={onCommit}
      />
    );
    pickOperator('is greater than');
    operators = changed;
    fireEvent.change(screen.getByTestId('nl-editor'), { target: { value: '600' } });
    pressAway();
    expect(onCommit.mock.calls).toEqual([
      [at('m3', 'country'), { kind: 'single', operator: '>', value: '600' }, 'none'],
    ]);
  });
});

describe('DecisionText popover field the host updates while it is open', () => {
  const lessThan = (allowedValues: readonly string[] = []) =>
    condition({ shape: 'single', operator: '<', value: '600' }, '< 600', allowedValues);
  let changeField: (field: ValueFieldData<FixtureOperator>) => void = () => {};
  let openNext: (value: SentenceValueId) => void = () => {};
  const BLANK = condition({ shape: 'single', operator: '<', value: '' }, '');
  const LiveHost = ({
    initial,
    onCommit,
    start = lessThan(),
  }: {
    initial: SentenceValueId;
    onCommit: FixtureEdit['onCommit'];
    start?: ValueFieldData<FixtureOperator>;
  }) => {
    const [editing, setEditing] = useState<SentenceValueId | null>(initial);
    const [field, setField] = useState(start);
    changeField = setField;
    openNext = setEditing;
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
            editing,
            onStartEdit: setEditing,
            onCommit,
            onCancel: () => setEditing(null),
            onClearCell: () => {},
            onDeleteRule: () => {},
            valueField: () => field,
            wordRefusal,
          },
        }}
      />
    );
  };

  it('shows allowed values the host loads while the condition is open', () => {
    render(<LiveHost initial={at('m3', 'score')} onCommit={vi.fn()} />);
    expect(screen.queryByTestId('nl-editor-value')).toBeNull();
    act(() => changeField(lessThan(['600', '700'])));
    openMenu(screen.getByTestId('nl-editor-value'));
    expect(screen.getAllByRole('menuitemradio')).toHaveLength(2);
  });

  it.each<[string, ValueFieldData<FixtureOperator>]>([
    [
      'holds an operator it did not offer at open',
      condition(
        { shape: 'single', operator: '!=', value: '600' },
        '!= 600',
        [],
        [...OPS, offerOf('!=', 'single')]
      ),
    ],
    [
      'turns the condition into an expression',
      { kind: 'expression', allowedValues: [], expression: '< 600' },
    ],
  ])('commits the picked operator when the host %s while the condition is open', (_, changed) => {
    const onCommit = vi.fn();
    render(<LiveHost initial={at('m3', 'country')} onCommit={onCommit} start={BLANK} />);
    pickOperator('is greater than');
    act(() => changeField(changed));
    expect(operatorButton()).toHaveTextContent('is greater than');
    fireEvent.change(screen.getByTestId('nl-editor'), { target: { value: '600' } });
    pressAway();
    expect(onCommit.mock.calls).toEqual([
      [at('m3', 'country'), { kind: 'single', operator: '>', value: '600' }, 'none'],
    ]);
  });

  it("opens the next value of a cell on the host's field after a commit moves there", () => {
    const onCommit = vi.fn(() => {
      changeField(
        condition(
          { shape: 'single', operator: '>', value: '700' },
          '> 700',
          [],
          [offerOf('>', 'single'), offerOf('<', 'single')]
        )
      );
      openNext(at('m2', 'score', 1));
    });
    render(<LiveHost initial={at('m2', 'score')} onCommit={onCommit} />);
    pressAway();
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(operatorButton()).toHaveTextContent('is greater than');
  });
});

describe('DecisionText popover for a host whose operators are new objects on every call', () => {
  it("keeps the operator list and commits the host's operator", () => {
    const onCommit = vi.fn();
    const Host = () => {
      const [, setTick] = useState(0);
      const less = { name: '<' };
      const more = { name: '>' };
      return (
        <>
          <button
            type="button"
            data-testid="rerender"
            onClick={() => setTick((tick) => tick + 1)}
          />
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
                editing: at('m3', 'score'),
                onCommit,
                onClearCell: () => {},
                onDeleteRule: () => {},
                valueField: () => ({
                  kind: 'condition',
                  allowedValues: [],
                  expression: '< 600',
                  operators: [
                    { operator: less, label: 'is less than', shape: 'single' },
                    { operator: more, label: 'is greater than', shape: 'single' },
                  ],
                  held: { shape: 'single', operator: less, value: '600' },
                }),
                wordRefusal: () => '',
              },
            }}
          />
        </>
      );
    };
    render(<Host />);
    fireEvent.click(screen.getByTestId('rerender'));
    pickOperator('is greater than');
    expect(onCommit.mock.calls).toEqual([
      [at('m3', 'score'), { kind: 'single', operator: { name: '>' }, value: '600' }, 'none'],
    ]);
  });
});
