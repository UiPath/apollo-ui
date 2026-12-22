import type { DragMoveEvent } from '@dnd-kit/core';
import { describe, expect, it } from 'vitest';
import {
  createDropStore,
  type DropPlace,
  dropMoveOf,
  pathOf,
  pointerYOf,
  refusesDrop,
  requirementsOf,
  zoneOf,
} from './decisionGraphDrop';
import {
  childPositionsOf,
  type DecisionGraphPosition,
  topPositionsOf,
} from './decisionGraphPositions';
import type { DecisionGraphDecisionNode, DecisionGraphNode } from './decisionGraphTypes';

const decision = (
  id: string,
  children: readonly DecisionGraphNode[] = []
): DecisionGraphDecisionNode => ({
  kind: 'decision',
  id,
  label: id,
  logic: { kind: 'other' },
  children,
});

const reference = (targetId: string): DecisionGraphNode => ({
  kind: 'reference',
  id: `ref-${targetId}`,
  label: targetId,
  targetId,
});

const placesOf = (nodes: readonly DecisionGraphNode[]): Map<string, DropPlace> => {
  const places = new Map<string, DropPlace>();
  const visit = (node: DecisionGraphNode, position: DecisionGraphPosition) => {
    places.set(node.id, { node, position });
    if (node.kind !== 'decision') return;
    for (const childPosition of childPositionsOf(node, position)) {
      const child = node.children[childPosition.index];
      if (child) visit(child, childPosition);
    }
  };
  for (const position of topPositionsOf(nodes)) {
    const node = nodes[position.index];
    if (node) visit(node, position);
  }
  return places;
};

const placeOfId = (places: Map<string, DropPlace>, id: string): DropPlace => {
  const place = places.get(id);
  if (!place) throw new Error(`No place ${id}`);
  return place;
};

describe('zoneOf', () => {
  it('moves the card within 8 px of a heading edge and nests it everywhere between', () => {
    expect(zoneOf(-3, 46, false)).toBe('before');
    expect(zoneOf(7, 46, false)).toBe('before');
    expect(zoneOf(8, 46, false)).toBe('nest');
    expect(zoneOf(38, 46, false)).toBe('nest');
    expect(zoneOf(39, 46, false)).toBe('after');
  });

  it('nests over an open card down to its heading bottom, and moves after it below that', () => {
    expect(zoneOf(44, 46, true)).toBe('nest');
    expect(zoneOf(47, 46, true)).toBe('after');
  });
});

describe('pathOf', () => {
  it('counts siblings from 1 at each level, references included', () => {
    const nodes = [decision('a'), decision('b', [reference('a'), decision('c', [decision('d')])])];
    const places = placesOf(nodes);
    expect(pathOf(placeOfId(places, 'a').position)).toBe('1');
    expect(pathOf(placeOfId(places, 'ref-a').position)).toBe('2.1');
    expect(pathOf(placeOfId(places, 'c').position)).toBe('2.2');
    expect(pathOf(placeOfId(places, 'd').position)).toBe('2.2.1');
  });
});

describe('dropMoveOf', () => {
  const nodes = [
    decision('a'),
    decision('b'),
    decision('c', [decision('x'), decision('y')]),
    decision('d'),
  ];
  const places = placesOf(nodes);
  const at = (id: string) => placeOfId(places, id);

  it('moves down in the same list to the index after taking the dragged one out', () => {
    expect(dropMoveOf(at('a'), at('c'), 'after')).toEqual({
      decisionId: 'a',
      from: { kind: 'top', index: 0 },
      to: { kind: 'top', index: 2 },
    });
    expect(dropMoveOf(at('a'), at('c'), 'before')?.to).toEqual({ kind: 'top', index: 1 });
  });

  it('moves up in the same list without shifting the index', () => {
    expect(dropMoveOf(at('d'), at('b'), 'before')?.to).toEqual({ kind: 'top', index: 1 });
    expect(dropMoveOf(at('d'), at('b'), 'after')?.to).toEqual({ kind: 'top', index: 2 });
  });

  it('moves into another list at the target index or after it', () => {
    expect(dropMoveOf(at('a'), at('y'), 'before')).toEqual({
      decisionId: 'a',
      from: { kind: 'top', index: 0 },
      to: { kind: 'under', parentId: 'c', index: 1 },
    });
    expect(dropMoveOf(at('x'), at('d'), 'after')).toEqual({
      decisionId: 'x',
      from: { kind: 'under', parentId: 'c', index: 0 },
      to: { kind: 'top', index: 4 },
    });
  });

  it('nests as the last input of the target', () => {
    expect(dropMoveOf(at('a'), at('c'), 'nest')?.to).toEqual({
      kind: 'under',
      parentId: 'c',
      index: 2,
    });
  });

  it('nests an existing child as the last input without counting itself', () => {
    expect(dropMoveOf(at('x'), at('c'), 'nest')).toEqual({
      decisionId: 'x',
      from: { kind: 'under', parentId: 'c', index: 0 },
      to: { kind: 'under', parentId: 'c', index: 1 },
    });
    expect(dropMoveOf(at('y'), at('c'), 'nest')).toBeNull();
  });

  it('returns null when the move changes nothing', () => {
    expect(dropMoveOf(at('b'), at('a'), 'after')).toBeNull();
    expect(dropMoveOf(at('b'), at('c'), 'before')).toBeNull();
  });
});

describe('refusesDrop', () => {
  const nodes = [
    decision('a', [decision('b', [decision('c')])]),
    decision('d', [reference('a')]),
    decision('e'),
  ];
  const requirements = requirementsOf(nodes);

  it('refuses the dragged decision as its own parent', () => {
    expect(refusesDrop(requirements, 'a', 'a')).toBe(true);
  });

  it('refuses a parent the dragged decision requires directly or further down', () => {
    expect(refusesDrop(requirements, 'a', 'b')).toBe(true);
    expect(refusesDrop(requirements, 'a', 'c')).toBe(true);
  });

  it('follows a reference to the decision it repeats', () => {
    expect(refusesDrop(requirements, 'd', 'c')).toBe(true);
  });

  it('allows an unrelated parent and the top level', () => {
    expect(refusesDrop(requirements, 'a', 'e')).toBe(false);
    expect(refusesDrop(requirements, 'e', 'a')).toBe(false);
    expect(refusesDrop(requirements, 'a', null)).toBe(false);
  });
});

describe('createDropStore', () => {
  it('notifies only when a target changes and reads the final drag after it ends', () => {
    const store = createDropStore();
    let notified = 0;
    store.subscribe(() => {
      notified += 1;
    });
    store.begin({ decisionId: 'a', name: 'A', path: '1' });
    store.setTarget({ decisionId: 'b', zone: 'nest', refused: false });
    store.setTarget({ decisionId: 'b', zone: 'nest', refused: false });
    expect(notified).toBe(2);
    expect(store.visualOf('a')).toBe('dragged');
    expect(store.visualOf('b')).toBe('nest');
    expect(store.chipNameOf('b')).toBe('A');
    store.end();
    expect(store.visualOf('b')).toBe('none');
    expect(store.settled().target?.decisionId).toBe('b');
  });
});

describe('pointerYOf', () => {
  const eventOf = (translated: { top: number; height: number } | null) =>
    ({ active: { rect: { current: { translated } } } }) as unknown as DragMoveEvent;

  it('reads the pointer when there is one', () => {
    expect(pointerYOf(eventOf({ top: 500, height: 900 }), { x: 0, y: 42 }, 23)).toBe(42);
  });

  it('puts a key drag at the handle, not at the middle of an open card', () => {
    expect(pointerYOf(eventOf({ top: 500, height: 900 }), null, 23)).toBe(523);
  });

  it('has no place before the card has a rect', () => {
    expect(pointerYOf(eventOf(null), null, 23)).toBeNull();
  });
});
