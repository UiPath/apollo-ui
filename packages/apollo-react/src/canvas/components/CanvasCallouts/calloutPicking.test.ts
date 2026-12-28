import type { InternalNode, Node, Transform } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it, vi } from 'vitest';
import { getDragArea, getTargetAt, getTargetIn } from './calloutPicking';

// Real React Flow (the shared setup mocks it), for its node bounds.
vi.mock('@uipath/apollo-react/canvas/xyflow/react', async (importOriginal) => importOriginal());

const node = (id: string, x: number, size: number, z = 0, rest: Partial<Node> = {}) =>
  ({
    id,
    position: { x, y: 0 },
    data: {},
    measured: { width: size, height: size },
    internals: { positionAbsolute: { x, y: 0 }, z },
    ...rest,
  }) as InternalNode;

const stateOf = (nodes: InternalNode[]) => ({
  nodes: nodes as Node[],
  nodeLookup: new Map(nodes.map((internal) => [internal.id, internal])),
  nodeOrigin: [0, 0] as [number, number],
  domNode: null,
  transform: [0, 0, 0.5] as Transform,
  width: 1600,
  height: 900,
});

describe('getTargetAt', () => {
  it('takes the topmost node', () => {
    const state = stateOf([node('container', 0, 200), node('child', 20, 50, 1)]);
    expect(getTargetAt(state, { x: 30, y: 30 })?.nodeIds).toEqual(['child']);
    expect(getTargetAt(state, { x: 150, y: 30 })?.nodeIds).toEqual(['container']);
    expect(getTargetAt(state, { x: 900, y: 30 })).toBeNull();
  });

  it('skips hidden nodes and nodes that a callout cannot enlarge', () => {
    const state = stateOf([
      node('hidden', 0, 100, 2, { hidden: true }),
      node('pool', 0, 5000, 1),
      node('task', 0, 100),
    ]);
    expect(getTargetAt(state, { x: 30, y: 30 })?.nodeIds).toEqual(['task']);
    expect(getTargetAt(state, { x: 300, y: 300 })).toBeNull();
  });
});

describe('getTargetIn', () => {
  const STATE = stateOf([node('a', 0, 100), node('b', 200, 100), node('cut', 400, 100)]);

  it('takes the nodes that lie completely in the area, and fits the box to them', () => {
    expect(getTargetIn(STATE, { x: -50, y: -50, width: 500, height: 300 })).toEqual({
      nodeIds: ['a', 'b'],
      box: { x: 0, y: 0, width: 300, height: 100 },
      canOpen: true,
    });
  });

  it('takes nothing from an area without a whole node', () => {
    expect(getTargetIn(STATE, { x: 50, y: 0, width: 100, height: 100 })).toBeNull();
  });

  it('refuses nodes that are too far apart to enlarge', () => {
    const state = stateOf([node('a', 0, 100), node('b', 2000, 100)]);
    const area = { x: -10, y: -10, width: 2200, height: 200 };
    expect(getTargetIn(state, area)?.canOpen).toBe(false);
  });
});

describe('getDragArea', () => {
  it('works in any direction', () => {
    expect(getDragArea({ x: 210, y: 120 }, { x: 10, y: 20 }, 0.5)).toEqual({
      x: 10,
      y: 20,
      width: 200,
      height: 100,
    });
  });

  it('counts a drag with a short side as a click', () => {
    expect(getDragArea({ x: 0, y: 0 }, { x: 300, y: 10 }, 0.5)).toBeNull();
  });
});
