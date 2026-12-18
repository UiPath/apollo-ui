import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SHARED_DEPENDENCY } from './__fixtures__/decisionGraph.fixtures';
import {
  decision,
  editGraph,
  stubIntersectionObserver,
  stubLayout,
} from './__fixtures__/graphDragHarness';
import { DecisionGraphText } from './DecisionGraphText';
import type { DecisionGraphMove } from './decisionGraphActionTypes';
import { GRAPH_BRANCH_CLASS } from './decisionGraphStyles';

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

const NODES = SHARED_DEPENDENCY.nodes;
const renderBody = () => ({ kind: 'other' as const, content: null });

const dragParts = () => ({
  wrappers: document.querySelectorAll('[data-graph-drag]'),
  handles: document.querySelectorAll('[data-graph-drag-handle]'),
  dndNodes: document.querySelectorAll('[id^="DndDescribedBy"], [id^="DndLiveRegion"]'),
});

describe('DecisionGraphText without a drag', () => {
  it.each([
    ['read mode', { kind: 'read', selected: null }],
    ['select mode', { kind: 'select', selected: null, onReveal: () => {} }],
    [
      'edit mode with no move action',
      {
        kind: 'edit',
        selected: null,
        onReveal: () => {},
        edit: { actions: [{ kind: 'delete', onDelete: () => {} }], wordRefusal: String },
      },
    ],
  ] as const)('renders no wrapper, handle or dnd-kit node in %s', (_name, mode) => {
    render(
      <DecisionGraphText nodes={NODES} mode={mode} renderBody={renderBody} dataTestId="graph" />
    );
    expect(screen.getByTestId('graph-decision-risk')).toBeInTheDocument();
    const { wrappers, handles, dndNodes } = dragParts();
    expect(wrappers).toHaveLength(0);
    expect(handles).toHaveLength(0);
    expect(dndNodes).toHaveLength(0);
  });

  it('renders them when the host offers a move', () => {
    render(editGraph(NODES, [{ kind: 'move', onMove: vi.fn() }]));
    const { wrappers, handles, dndNodes } = dragParts();
    expect(wrappers.length).toBeGreaterThan(0);
    expect(handles).toHaveLength(wrappers.length);
    expect(dndNodes.length).toBeGreaterThan(0);
  });

  it('keeps a touch press on the handle from scrolling, and shows the handle on devices without hover', () => {
    render(editGraph(NODES, [{ kind: 'move', onMove: vi.fn() }]));
    for (const handle of dragParts().handles) {
      expect(handle).toHaveClass('touch-none', '[@media(hover:none)]:opacity-100');
    }
  });
});

const toggle = (id: string) => screen.getByTestId(`graph-toggle-${id}`);
const press = async (id: string, keys: string) => {
  toggle(id).focus();
  await userEvent.keyboard(keys);
};
const pick = async (menuTestId: string, name: RegExp) => {
  await userEvent.click(screen.getByTestId(menuTestId));
  await userEvent.click(await screen.findByRole('menuitem', { name }));
};

const MOVES = {
  up: {
    decisionId: 'net-income',
    from: { kind: 'under', parentId: 'eligibility', index: 1 },
    to: { kind: 'under', parentId: 'eligibility', index: 0 },
  },
  down: {
    decisionId: 'eligibility',
    from: { kind: 'top', index: 0 },
    to: { kind: 'top', index: 1 },
  },
  under: {
    decisionId: 'net-income',
    from: { kind: 'under', parentId: 'eligibility', index: 1 },
    to: { kind: 'under', parentId: 'risk', index: 0 },
  },
  topLevel: {
    decisionId: 'risk',
    from: { kind: 'under', parentId: 'eligibility', index: 0 },
    to: { kind: 'top', index: 1 },
  },
} satisfies Record<string, DecisionGraphMove>;

describe('DecisionGraphText moves with the drag wrapper in place', () => {
  const renderWithMove = () => {
    const onMove = vi.fn();
    render(editGraph(NODES, [{ kind: 'move', onMove }]));
    expect(screen.getByTestId('graph-drag-risk')).toBeInTheDocument();
    return onMove;
  };

  it.each([
    ['net-income', 'ArrowUp', MOVES.up],
    ['eligibility', 'ArrowDown', MOVES.down],
    ['net-income', 'ArrowRight', MOVES.under],
    ['risk', 'ArrowLeft', MOVES.topLevel],
  ] as const)('moves %s on Alt+Shift+%s', async (id, key, move) => {
    const onMove = renderWithMove();
    await press(id, `{Alt>}{Shift>}{${key}}{/Shift}{/Alt}`);
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith(move);
    expect(toggle(id)).toHaveFocus();
  });

  it.each([
    ['net-income', /Move up/, MOVES.up],
    ['eligibility', /Move down/, MOVES.down],
    ['net-income', /Move under/, MOVES.under],
    ['risk', /Make top-level/, MOVES.topLevel],
  ] as const)('moves %s from the menu item %s', async (id, item, move) => {
    const onMove = renderWithMove();
    await pick(`graph-menu-${id}`, item);
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith(move);
  });
});

describe('DecisionGraphText card layout with the drag wrapper', () => {
  const NESTED = [decision('a', [decision('a1')]), decision('b')];
  const classTokens = (element: Element) => [...element.classList];
  const BOX_CLASS =
    /^-?(?:p[xytblrse]?|m[xytblrse]?|border(?:-[xytblrse])?|h|min-h|max-h|size|gap|space-[xy])(?:-|$)/;

  // happy-dom has no layout, so this checks the markup that decides a card's height, not a measured height.
  it('adds one wrapper with no unconditional padding, margin, border or height class between a card and its branch', () => {
    render(editGraph(NESTED, [{ kind: 'move', onMove: vi.fn() }]));
    const cases = [
      ['a', ''],
      ['b', ''],
      ['a1', GRAPH_BRANCH_CLASS],
    ] as const;
    for (const [id, parentClass] of cases) {
      const card = screen.getByTestId(`graph-decision-${id}`);
      const wrapper = screen.getByTestId(`graph-drag-${id}`);
      expect(card.parentElement).toBe(wrapper);
      expect(wrapper.parentElement?.className).toBe(parentClass);
      expect(classTokens(wrapper).filter((token) => BOX_CLASS.test(token))).toEqual([]);
    }
  });

  it('adds nothing in the wrapper but the card, besides absolutely positioned handle, lines and chips', () => {
    render(editGraph(NESTED, [{ kind: 'move', onMove: vi.fn() }]));
    const wrapper = screen.getByTestId('graph-drag-a');
    const card = screen.getByTestId('graph-decision-a');
    const extras = [...wrapper.children].filter((child) => child !== card);
    expect(extras).toEqual([screen.getByTestId('graph-drag-handle-a')]);
    for (const extra of extras) expect(classTokens(extra)).toContain('absolute');
  });

  it('draws a drop line and a chip as absolutely positioned elements', async () => {
    render(editGraph(NESTED, [{ kind: 'move', onMove: vi.fn() }]));
    screen.getByTestId('graph-drag-handle-a').focus();
    await userEvent.keyboard(' ');
    await userEvent.keyboard('{ArrowDown}'.repeat(4));
    const wrapper = screen.getByTestId('graph-drag-a1');
    expect(wrapper).toHaveAttribute('data-drop', 'refused');
    const card = screen.getByTestId('graph-decision-a1');
    const extras = [...wrapper.children].filter(
      (child) => child !== card && child.tagName !== 'BUTTON'
    );
    expect(extras).toHaveLength(1);
    expect(classTokens(extras[0] as Element)).toContain('absolute');
    await userEvent.keyboard('{Escape}');
  });
});
