import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  decision,
  editGraph,
  scrollerOf,
  stubIntersectionObserver,
  stubLayout,
} from './__fixtures__/graphDragHarness';
import { fixtureActions, graphOf, nodesOf } from './__fixtures__/graphActionsHost';
import type { DecisionGraphMove } from './decisionGraphActionTypes';
import type { DecisionGraphNode } from './decisionGraphTypes';

beforeEach(() => {
  HTMLElement.prototype.scrollTo = () => {};
  stubIntersectionObserver();
  stubLayout();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const FLAT = ['a', 'b', 'c', 'd'].map((id) => decision(id));

const handle = (id: string) => screen.getByTestId(`graph-drag-handle-${id}`);
const wrapper = (id: string) => screen.getByTestId(`graph-drag-${id}`);

const pickUp = async (id: string) => {
  handle(id).focus();
  await userEvent.keyboard(' ');
};
const arrow = async (key: 'ArrowUp' | 'ArrowDown', times: number) => {
  await userEvent.keyboard(`{${key}}`.repeat(times));
};

/** The handle of a card sits 23 px below its top, and one arrow step moves 25 px. */
const dragOnto = async (id: string, key: 'ArrowUp' | 'ArrowDown', steps: number) => {
  await pickUp(id);
  await arrow(key, steps);
};

const render4 = (onMove: (move: DecisionGraphMove) => string | undefined | void) =>
  render(editGraph(FLAT, [{ kind: 'move', onMove }]));

describe('DecisionGraphText card drop', () => {
  it.each([
    ['before', 9, { kind: 'top', index: 1 }],
    ['after', 7, { kind: 'top', index: 2 }],
  ] as const)('drops d %s b with one onMove call', async (zone, steps, to) => {
    const onMove = vi.fn();
    render4(onMove);
    await dragOnto('d', 'ArrowUp', steps);
    expect(wrapper('b')).toHaveAttribute('data-drop', zone);
    await userEvent.keyboard(' ');
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith({
      decisionId: 'd',
      from: { kind: 'top', index: 3 },
      to,
    });
  });

  it('drops d onto b as an input with one onMove call', async () => {
    const onMove = vi.fn();
    render4(onMove);
    await dragOnto('d', 'ArrowUp', 8);
    expect(wrapper('b')).toHaveAttribute('data-drop', 'nest');
    await userEvent.keyboard(' ');
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith({
      decisionId: 'd',
      from: { kind: 'top', index: 3 },
      to: { kind: 'under', parentId: 'b', index: 0 },
    });
  });

  it('proposes nothing when the drop would make a loop', async () => {
    const onMove = vi.fn();
    render(editGraph([decision('a', [decision('a1')]), decision('b')], [{ kind: 'move', onMove }]));
    await dragOnto('a', 'ArrowDown', 4);
    expect(wrapper('a1')).toHaveAttribute('data-drop', 'refused');
    await userEvent.keyboard(' ');
    expect(onMove).not.toHaveBeenCalled();
  });

  it('proposes nothing when the card would stay where it is', async () => {
    const onMove = vi.fn();
    render4(onMove);
    await dragOnto('b', 'ArrowDown', 3);
    expect(wrapper('c')).toHaveAttribute('data-drop', 'before');
    await userEvent.keyboard(' ');
    expect(onMove).not.toHaveBeenCalled();
  });

  it('proposes nothing when the card is dropped over no other card', async () => {
    const onMove = vi.fn();
    render4(onMove);
    await pickUp('a');
    await userEvent.keyboard(' ');
    expect(onMove).not.toHaveBeenCalled();
  });
});

describe('DecisionGraphText key drag of a tall card', () => {
  it('finds the target and zone at the handle, not at the centre of a preview as tall as an open card', async () => {
    vi.restoreAllMocks();
    stubLayout(400, 240);
    render4(vi.fn());
    await dragOnto('a', 'ArrowDown', 4);
    expect(wrapper('b')).toHaveAttribute('data-drop', 'nest');
    expect(wrapper('c')).not.toHaveAttribute('data-drop');
  });

  it('takes the card nearest the handle when the handle is in a gap between cards', async () => {
    vi.restoreAllMocks();
    stubLayout(400, 240);
    render4(vi.fn());
    // One step puts the handle centre in the gap just below `a`, nearer to `a` than to `b`; the centre of the tall preview is on `b`.
    await dragOnto('a', 'ArrowDown', 1);
    expect(wrapper('b')).not.toHaveAttribute('data-drop');
  });
});

const liveRegion = () => document.querySelector('[id^="DndLiveRegion"]') as HTMLElement;

/** Every text the live region showed, in order. */
const recordAnnouncements = () => {
  const said: string[] = [];
  const record = () => {
    const text = liveRegion().textContent ?? '';
    if (text && said[said.length - 1] !== text) said.push(text);
  };
  new MutationObserver(record).observe(liveRegion(), {
    childList: true,
    characterData: true,
    subtree: true,
  });
  return said;
};

describe('DecisionGraphText drag announcements', () => {
  it('announces each zone change over one card once', async () => {
    render4(vi.fn());
    await dragOnto('d', 'ArrowUp', 9);
    expect(liveRegion()).toHaveTextContent('Move d before b');
    const said = recordAnnouncements();
    await arrow('ArrowDown', 1);
    await arrow('ArrowDown', 1);
    expect(said).toEqual(['b will use d', 'Move d after b']);
  });

  it('says "Moved nothing" for a drop that leaves the card where it is', async () => {
    render4(vi.fn());
    const said = recordAnnouncements();
    await dragOnto('b', 'ArrowDown', 3);
    await userEvent.keyboard(' ');
    expect(said[said.length - 1]).toBe('Moved nothing');
  });

  it('says "Moved nothing" for a drop the host refuses', async () => {
    const onMove = vi.fn(() => 'refused');
    render4(onMove);
    const said = recordAnnouncements();
    await dragOnto('d', 'ArrowUp', 8);
    await userEvent.keyboard(' ');
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(said[said.length - 1]).toBe('Moved nothing');
  });

  it('says "Dropped" for a drop the host accepts', async () => {
    render4(vi.fn());
    const said = recordAnnouncements();
    await dragOnto('d', 'ArrowUp', 8);
    await userEvent.keyboard(' ');
    expect(said[said.length - 1]).toBe('Dropped d');
  });
});

const FOLDABLE: DecisionGraphNode[] = [
  decision('a'),
  decision('b', [decision('b1')]),
  decision('c'),
];

const StatefulHost = ({
  open,
  onMove,
}: {
  open: boolean;
  onMove: (move: DecisionGraphMove) => void;
}) => {
  const [graph, setGraph] = useState(() => graphOf(FOLDABLE));
  const actions = fixtureActions(graph, setGraph).map((action) =>
    action.kind === 'move'
      ? {
          ...action,
          onMove: (move: DecisionGraphMove) => {
            onMove(move);
            return action.onMove(move);
          },
        }
      : action
  );
  return editGraph(
    nodesOf(graph),
    actions,
    open ? { expanded: new Set(['b']), onChange: () => {} } : undefined
  );
};

const nestOf = (id: string) => {
  const nest = document.querySelector(`[data-graph-nest-of="${id}"]`);
  return nest ? [...nest.querySelectorAll(':scope > div > [data-graph-drag]')] : [];
};

describe('DecisionGraphText nest drop in a host that applies the move', () => {
  it('leaves a folded target folded and shows the card as its last input, with focus inside it', async () => {
    const onMove = vi.fn();
    render(<StatefulHost open={false} onMove={onMove} />);
    expect(screen.getByTestId('graph-toggle-b')).toHaveAttribute('aria-expanded', 'false');
    await dragOnto('a', 'ArrowDown', 4);
    expect(wrapper('b')).toHaveAttribute('data-drop', 'nest');
    await userEvent.keyboard(' ');
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('graph-toggle-b')).toHaveAttribute('aria-expanded', 'false');
    const inputs = nestOf('b');
    expect(inputs.map((element) => element.getAttribute('data-testid'))).toEqual([
      'graph-drag-b1',
      'graph-drag-a',
    ]);
    expect(wrapper('a')).toContainElement(document.activeElement as HTMLElement);
  });

  it('shows the card at the end of an open target', async () => {
    render(<StatefulHost open onMove={vi.fn()} />);
    expect(screen.getByTestId('graph-toggle-b')).toHaveAttribute('aria-expanded', 'true');
    await dragOnto('a', 'ArrowDown', 4);
    expect(wrapper('b')).toHaveAttribute('data-drop', 'nest');
    await userEvent.keyboard(' ');
    expect(screen.getByTestId('graph-toggle-b')).toHaveAttribute('aria-expanded', 'true');
    expect(nestOf('b').map((element) => element.getAttribute('data-testid'))).toEqual([
      'graph-drag-b1',
      'graph-drag-a',
    ]);
  });
});

describe('DecisionGraphText drag after a scroll', () => {
  const scrollBy = (offset: number) => {
    const scroller = scrollerOf();
    scroller.scrollTop = offset;
    fireEvent.scroll(scroller);
  };

  it('lands a keyboard drag in the zone under the scrolled card', async () => {
    const onMove = vi.fn();
    render4(onMove);
    scrollBy(100);
    await dragOnto('d', 'ArrowUp', 4);
    expect(wrapper('c')).toHaveAttribute('data-drop', 'nest');
    await userEvent.keyboard(' ');
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith({
      decisionId: 'd',
      from: { kind: 'top', index: 3 },
      to: { kind: 'under', parentId: 'c', index: 0 },
    });
  });

  const press = async (target: Element, clientY: number) =>
    act(async () => {
      fireEvent.pointerDown(target, {
        button: 0,
        isPrimary: true,
        pointerId: 1,
        clientX: 10,
        clientY,
      });
    });
  const movePointer = async (clientY: number) =>
    act(async () => {
      fireEvent.pointerMove(document, { isPrimary: true, pointerId: 1, clientX: 10, clientY });
    });

  it('finds the zone from the real pointer, not from the press point plus a delta that includes the scroll', async () => {
    render4(vi.fn());
    scrollerOf().style.overflow = 'auto';
    await press(handle('a'), 20);
    await movePointer(60);
    await movePointer(123);
    expect(wrapper('b')).toHaveAttribute('data-drop', 'nest');
    await act(async () => {
      scrollBy(100);
    });
    await movePointer(124);
    expect(wrapper('b')).not.toHaveAttribute('data-drop');
    expect(wrapper('c')).toHaveAttribute('data-drop', 'nest');
  });
});
