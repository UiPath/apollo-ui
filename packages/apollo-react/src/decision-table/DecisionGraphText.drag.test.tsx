import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  decision,
  editGraph,
  type ObserverStub,
  stubIntersectionObserver,
  stubLayout,
} from './__fixtures__/graphDragHarness';
import type { DecisionGraphMove } from './decisionGraphActionTypes';

const NODES = ['a', 'b', 'c'].map((id) => decision(id));
const OPEN_C = { expanded: new Set(['c']), onChange: () => {} };

let observer: ObserverStub;

beforeEach(() => {
  HTMLElement.prototype.scrollTo = () => {};
  observer = stubIntersectionObserver();
  stubLayout();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const graph = (onMove: (move: DecisionGraphMove) => void, expansion?: typeof OPEN_C) =>
  editGraph(NODES, [{ kind: 'move', onMove }], expansion);

const handle = (id: string) => screen.getByTestId(`graph-drag-handle-${id}`);
const preview = () => document.querySelector('[data-graph-drag-preview]');

const pickUp = async (id: string) => {
  handle(id).focus();
  await userEvent.keyboard(' ');
};

/** One arrow step moves the dragged card 25 px, a quarter of a row. */
const moveOver = async (steps: number) => {
  await userEvent.keyboard('{ArrowDown}'.repeat(steps));
};

describe('DecisionGraphText card drag', () => {
  it('shows a copy of the card without ids or test ids during a drag, and none after a drop or cancel', async () => {
    render(graph(vi.fn()));
    expect(preview()).toBeNull();
    await pickUp('a');
    const copy = preview();
    expect(copy).not.toBeNull();
    expect(copy?.querySelector('[data-graph-card]')).not.toBeNull();
    expect(copy?.querySelectorAll('[id], [data-testid], [tabindex]')).toHaveLength(0);
    expect(copy).toHaveAttribute('aria-hidden', 'true');
    expect(copy).toHaveAttribute('inert');
    expect(screen.getAllByTestId('graph-decision-a')).toHaveLength(1);
    await userEvent.keyboard('{Escape}');
    expect(preview()).toBeNull();
    await pickUp('a');
    expect(preview()).not.toBeNull();
    await userEvent.keyboard(' ');
    expect(preview()).toBeNull();
  });

  it('sizes the preview to the dragged card wrapper', async () => {
    vi.restoreAllMocks();
    stubLayout(523);
    render(graph(vi.fn()));
    await pickUp('a');
    const overlay = preview()?.parentElement;
    expect(overlay).toHaveStyle({ width: '523px' });
  });

  it('nests on a folded target once, leaves it folded and focuses the moved card', async () => {
    const onMove = vi.fn();
    render(graph(onMove));
    await pickUp('a');
    await moveOver(4);
    await userEvent.keyboard(' ');
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith({
      decisionId: 'a',
      from: { kind: 'top', index: 0 },
      to: { kind: 'under', parentId: 'b', index: 0 },
    });
    expect(screen.getByTestId('graph-toggle-b')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('graph-drag-a')).toContainElement(
      document.activeElement as HTMLElement
    );
  });

  it('holds near updates during a drag and applies them at the drop', async () => {
    render(graph(vi.fn(), OPEN_C));
    const { callback } = observer;
    expect(callback).not.toBeNull();
    const nearC = [
      { target: screen.getByTestId('graph-decision-c'), isIntersecting: true },
    ] as unknown as IntersectionObserverEntry[];
    const placeholders = () => document.querySelectorAll('[data-graph-placeholder]').length;
    await pickUp('a');
    expect(placeholders()).toBe(1);
    act(() => callback?.(nearC, {} as IntersectionObserver));
    expect(placeholders()).toBe(1);
    await moveOver(1);
    await userEvent.keyboard(' ');
    expect(placeholders()).toBe(0);
  });

  it('applies held near updates after a cancel', async () => {
    render(graph(vi.fn(), OPEN_C));
    const nearC = [
      { target: screen.getByTestId('graph-decision-c'), isIntersecting: true },
    ] as unknown as IntersectionObserverEntry[];
    await pickUp('a');
    expect(document.querySelectorAll('[data-graph-placeholder]')).toHaveLength(1);
    act(() => observer.callback?.(nearC, {} as IntersectionObserver));
    expect(document.querySelectorAll('[data-graph-placeholder]')).toHaveLength(1);
    await userEvent.keyboard('{Escape}');
    expect(document.querySelectorAll('[data-graph-placeholder]')).toHaveLength(0);
  });
});
