import { act, cleanup, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { type Mock, vi } from 'vitest';
import {
  COLUMN_TYPES,
  GRID_SENTENCE_COLUMNS,
  GRID_SENTENCE_POLICY,
  GRID_SENTENCE_RULES,
  HIT_POLICIES,
} from './__fixtures__/sentences.fixtures';
import { DecisionGraphText } from './DecisionGraphText';
import type {
  DecisionGraphNode,
  DecisionGraphRevealRequest,
  DecisionGraphTarget,
} from './decisionGraphTypes';
import type { SentenceSelection } from './sentenceTypes';

const table = (id: string): DecisionGraphNode => ({
  kind: 'decision',
  id,
  label: id,
  logic: { kind: 'table', hitPolicy: 'Unique', ruleCount: GRID_SENTENCE_RULES.length },
  children: [],
});

interface HostProps {
  reveal: DecisionGraphRevealRequest | undefined;
  selected: SentenceSelection | null;
  initial: ReadonlySet<string>;
  onReveal: (target: DecisionGraphTarget) => void;
}

const Host = ({ reveal, selected, initial, onReveal }: HostProps) => {
  const [expanded, setExpanded] = useState(initial);
  return (
    <DecisionGraphText
      nodes={[table('a'), table('b')]}
      expansion={{ expanded, onChange: setExpanded }}
      mode={{ kind: 'select', selected: reveal?.decisionId ?? null, onReveal }}
      reveal={reveal}
      renderBody={(decisionId) => ({
        kind: 'table',
        text: {
          table: {
            rules: GRID_SENTENCE_RULES,
            ...GRID_SENTENCE_COLUMNS,
            hitPolicy: GRID_SENTENCE_POLICY,
          },
          hitPolicies: HIT_POLICIES,
          columnTypes: COLUMN_TYPES,
          ariaLabel: `Rules of ${decisionId}`,
          dataTestId: `text-${decisionId}`,
          mode: {
            kind: 'select',
            selected: decisionId === reveal?.decisionId ? selected : null,
            onSelect: () => {},
          },
        },
      })}
      dataTestId="graph"
    />
  );
};

let nearCard: (decisionId: string) => boolean = () => true;

/** Reports each card it observes as near the scrollport when `nearCard` says so. */
class CardObserver {
  readonly root = null;
  readonly rootMargin = '0px';
  readonly scrollMargin = '0px';
  readonly thresholds = [0];
  readonly #callback: IntersectionObserverCallback;
  constructor(callback: IntersectionObserverCallback) {
    this.#callback = callback;
  }
  observe(target: Element) {
    const decisionId = target instanceof HTMLElement ? target.dataset.decisionId : undefined;
    if (decisionId === undefined) return;
    const rect = target.getBoundingClientRect();
    const isIntersecting = nearCard(decisionId);
    this.#callback(
      [
        {
          target,
          isIntersecting,
          intersectionRatio: isIntersecting ? 1 : 0,
          boundingClientRect: rect,
          intersectionRect: rect,
          rootBounds: null,
          time: 0,
        },
      ],
      this
    );
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

let scrollToSpy: Mock<(options?: ScrollToOptions) => void>;
beforeEach(() => {
  scrollToSpy = vi.fn<(options?: ScrollToOptions) => void>();
  HTMLElement.prototype.scrollTo = scrollToSpy as unknown as HTMLElement['scrollTo'];
  Element.prototype.scrollIntoView = vi.fn<Element['scrollIntoView']>();
  nearCard = () => true;
  vi.stubGlobal('IntersectionObserver', CardObserver);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const scrollerScrolls = () =>
  scrollToSpy.mock.contexts.filter((element) => element === screen.getByTestId('graph-scroller'))
    .length;
const ruleOf = (decisionId: string, rowId: string) =>
  screen
    .getByTestId(`graph-body-${decisionId}`)
    .querySelector<HTMLElement>(`li[data-row-id="${rowId}"]`);
const R2: SentenceSelection = { kind: 'rule', rowId: 'r2' };
const OPEN_A: ReadonlySet<string> = new Set(['a']);

describe('DecisionGraphText host reveal', () => {
  it('scrolls to and focuses the rule already selected on each new seq, not on a repeat', () => {
    const onReveal = vi.fn();
    const props = { selected: R2, initial: OPEN_A, onReveal };
    const { rerender } = render(<Host {...props} reveal={undefined} />);
    const before = scrollerScrolls();

    rerender(<Host {...props} reveal={{ seq: 1, decisionId: 'a', selection: R2 }} />);
    const first = scrollerScrolls();
    expect(first).toBeGreaterThan(before);
    expect(document.activeElement).toBe(ruleOf('a', 'r2'));

    act(() => (document.activeElement as HTMLElement).blur());
    rerender(<Host {...props} reveal={{ seq: 1, decisionId: 'a', selection: R2 }} />);
    expect(scrollerScrolls()).toBe(first);
    expect(document.activeElement).toBe(document.body);

    rerender(<Host {...props} reveal={{ seq: 2, decisionId: 'a', selection: R2 }} />);
    expect(scrollerScrolls()).toBeGreaterThan(first);
    expect(document.activeElement).toBe(ruleOf('a', 'r2'));
    expect(onReveal).not.toHaveBeenCalled();
  });

  it('focuses the cell of a cell request', () => {
    const cell: SentenceSelection = { kind: 'cell', rowId: 'r2', columnId: 'income' };
    render(
      <Host
        selected={cell}
        initial={OPEN_A}
        onReveal={vi.fn()}
        reveal={{ seq: 1, decisionId: 'a', selection: cell }}
      />
    );
    const focused = document.activeElement as HTMLElement;
    expect(focused.closest('li[data-row-id]')).toBe(ruleOf('a', 'r2'));
    expect(focused.dataset.columnId).toBe('income');
  });

  it('opens a folded decision away from the scrollport and scrolls once its body mounts', () => {
    nearCard = (decisionId) => decisionId !== 'b';
    const props = { selected: R2, initial: OPEN_A, onReveal: vi.fn() };
    const { rerender } = render(<Host {...props} reveal={undefined} />);
    expect(screen.getByTestId('graph-toggle-b')).toHaveAttribute('aria-expanded', 'false');
    const before = scrollerScrolls();

    rerender(<Host {...props} reveal={{ seq: 1, decisionId: 'b', selection: R2 }} />);
    expect(screen.getByTestId('graph-toggle-b')).toHaveAttribute('aria-expanded', 'true');
    expect(scrollerScrolls()).toBeGreaterThan(before);
    expect(document.activeElement).toBe(ruleOf('b', 'r2'));
  });
});
