import type { Edge, InternalNode, Node } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it, vi } from 'vitest';
import { addMeasurements, getCalloutElements, getSourceRect } from './calloutNodes';

// Real React Flow (the shared setup mocks it), for its node bounds.
vi.mock('@uipath/apollo-react/canvas/xyflow/react', async (importOriginal) => importOriginal());

/** Every node is 100 x 100. `x` is the place on the canvas, also for a node in a parent. */
const node = (id: string, x: number, rest: Partial<Node> = {}): Node => ({
  id,
  position: { x, y: 0 },
  data: {},
  ...rest,
});
const edge = (source: string, target: string): Edge => ({
  id: `${source}-${target}`,
  source,
  target,
});

const stateOf = (nodes: Node[], edges: Edge[] = []) => ({
  nodes,
  edges,
  nodeOrigin: [0, 0] as [number, number],
  domNode: null,
  nodeLookup: new Map(
    nodes.map((user) => [
      user.id,
      {
        ...user,
        measured: { width: 100, height: 100 },
        internals: { positionAbsolute: user.position, z: 0, userNode: user },
      } as InternalNode,
    ])
  ),
});

const LANE = node('lane', 0);
const TASK = node('task', 300, { parentId: 'lane', extent: 'parent' });
const TIMER = node('timer', 350, { parentId: 'task' });
const NEXT = node('next', 600);
const STATE = stateOf(
  [LANE, TASK, TIMER, NEXT],
  [edge('task', 'next'), edge('timer', 'next'), edge('task', 'timer')]
);
const ids = (elements: { id: string }[]) => elements.map(({ id }) => id);
const shownIds = (nodeIds: string[], state = STATE) =>
  ids(getCalloutElements(state, nodeIds).nodes.filter(({ hidden }) => !hidden));

describe('getCalloutElements', () => {
  it('shows the chosen nodes with everything in them, and nothing else', () => {
    expect(shownIds(['task'])).toEqual(['task', 'timer']);
    expect(shownIds(['lane'])).toEqual(['lane', 'task', 'timer']);
    expect(shownIds(['next', 'missing'])).toEqual(['next']);
  });

  it('draws the edges that start or end there, with the other end hidden', () => {
    const { nodes, edges } = getCalloutElements(STATE, ['next']);
    expect(ids(edges)).toEqual(['task-next', 'timer-next']);
    expect(nodes.filter(({ hidden }) => hidden)).toMatchObject([
      { id: 'task', position: { x: 300, y: 0 } },
      { id: 'timer', position: { x: 350, y: 0 } },
    ]);
  });

  it('takes a node out of a parent that is not in the callout, and leaves the others in', () => {
    const { nodes } = getCalloutElements(STATE, ['task']);
    const [task, timer] = addMeasurements(
      nodes,
      nodes.map(({ id }) => STATE.nodeLookup.get(id))
    );
    expect(task).toMatchObject({ position: { x: 300, y: 0 }, parentId: undefined });
    expect(task?.extent).toBeUndefined();
    expect(timer?.parentId).toBe('task');
  });

  it('leaves out hidden nodes, such as the steps of a collapsed loop', () => {
    const state = stateOf([LANE, { ...TASK, hidden: true }]);
    expect(shownIds(['lane'], state)).toEqual(['lane']);
  });

  it('does not show what the user selects or drags on the canvas', () => {
    const state = stateOf(
      [{ ...TASK, selected: true, dragging: true }, NEXT],
      [{ ...edge('task', 'next'), selected: true }]
    );
    const { nodes, edges } = getCalloutElements(state, ['task']);
    expect(nodes[0]).toMatchObject({ selected: false, dragging: false });
    expect(edges[0]).toMatchObject({ selected: false });
  });
});

describe('getSourceRect', () => {
  it('goes around the chosen nodes and everything in them', () => {
    expect(getSourceRect(STATE, ['task'])).toEqual({ x: 300, y: 0, width: 150, height: 100 });
  });
});
