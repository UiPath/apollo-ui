import type { InternalNode } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it, vi } from 'vitest';
import { renderNode } from './__fixtures__/node-label-dom';
import {
  getNodesBoundsWithLabels,
  getRecordedNodeLabelOverflow,
  type NodeLabelBoundsState,
  recordNodeLabelOverflow,
} from './node-label-bounds';

// The real getNodesBounds, not the global canvas mock.
vi.mock('@uipath/apollo-react/canvas/xyflow/react', async (importOriginal) => importOriginal());

function internalNode(
  id: string,
  position: { x: number; y: number },
  size: { width: number; height: number }
): InternalNode {
  return {
    id,
    position,
    data: {},
    measured: size,
    internals: { positionAbsolute: position, z: 0, userNode: { id, position, data: {} } },
  } as InternalNode;
}

function storeState(nodes: InternalNode[], domNode: Element | null = null): NodeLabelBoundsState {
  return {
    nodeLookup: new Map(nodes.map((node) => [node.id, node])) as NodeLabelBoundsState['nodeLookup'],
    nodeOrigin: [0, 0],
    domNode: domNode as HTMLDivElement | null,
  };
}

describe('recordNodeLabelOverflow', () => {
  it('records how far the label reaches past the node, in flow units at any zoom', () => {
    // Zoom 2: a 96-wide node is 192 screen px. The label hangs 24 px (12 flow) past each side and
    // ends 100 px (50 flow) below the node.
    const { root, label } = renderNode({
      id: 'a',
      nodeWidth: 96,
      nodeRect: { left: 100, top: 100, width: 192, height: 192 },
      labelRect: { left: 76, top: 308, width: 240, height: 84 },
    });

    recordNodeLabelOverflow(label);

    expect(getRecordedNodeLabelOverflow(root, 'a', 96)).toEqual({
      top: 0,
      right: 12,
      bottom: 50,
      left: 12,
    });
  });

  it('records zero overflow for a label inside the node box', () => {
    const { root, label } = renderNode({
      id: 'wide',
      nodeWidth: 240,
      nodeRect: { left: 0, top: 0, width: 240, height: 64 },
      labelRect: { left: 56, top: 12, width: 160, height: 40 },
    });

    recordNodeLabelOverflow(label);

    expect(getRecordedNodeLabelOverflow(root, 'wide', 240)).toEqual({
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    });
  });

  it('keeps canvases apart and ignores a node resized since it was measured', () => {
    const first = renderNode({
      id: 'a',
      nodeWidth: 96,
      nodeRect: { left: 0, top: 0, width: 96, height: 96 },
      labelRect: { left: 0, top: 104, width: 96, height: 18 },
    });
    const other = document.createElement('div');
    other.classList.add('react-flow');

    recordNodeLabelOverflow(first.label);

    expect(getRecordedNodeLabelOverflow(other, 'a', 96)).toBeUndefined();
    expect(getRecordedNodeLabelOverflow(first.root, 'a', 120)).toBeUndefined();
    expect(getRecordedNodeLabelOverflow(null, 'a', 96)).toBeUndefined();
  });

  it('does nothing outside a laid-out React Flow node', () => {
    const detached = document.createElement('div');
    expect(() => recordNodeLabelOverflow(detached)).not.toThrow();

    const { root, label } = renderNode({
      id: 'hidden',
      nodeWidth: 0,
      nodeRect: { left: 0, top: 0, width: 0, height: 0 },
      labelRect: { left: 0, top: 0, width: 0, height: 0 },
    });
    recordNodeLabelOverflow(label);
    expect(getRecordedNodeLabelOverflow(root, 'hidden', 0)).toBeUndefined();
  });

  it('records zero overflow for a label that is not drawn', () => {
    // A `display: none` label reports a zero rect at the viewport corner, far from its node.
    const { root, label } = renderNode({
      id: 'a',
      nodeWidth: 96,
      nodeRect: { left: 800, top: 600, width: 96, height: 96 },
      labelRect: { left: 0, top: 0, width: 0, height: 0 },
    });

    recordNodeLabelOverflow(label);

    expect(getRecordedNodeLabelOverflow(root, 'a', 96)).toEqual({
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    });
  });
});

describe('getNodesBoundsWithLabels', () => {
  it('grows each node box by its recorded label overflow', () => {
    const { root, label } = renderNode({
      id: 'a',
      nodeWidth: 100,
      nodeRect: { left: 0, top: 0, width: 100, height: 100 },
      labelRect: { left: -25, top: 108, width: 150, height: 36 },
    });
    recordNodeLabelOverflow(label);

    const bounds = getNodesBoundsWithLabels(
      storeState([internalNode('a', { x: 200, y: 300 }, { width: 100, height: 100 })], root),
      ['a']
    );

    expect(bounds).toEqual({ x: 175, y: 300, width: 150, height: 144 });
  });

  it('counts a node without a recorded label as its box alone', () => {
    const bounds = getNodesBoundsWithLabels(
      storeState([internalNode('unrecorded', { x: 0, y: 0 }, { width: 96, height: 96 })]),
      ['unrecorded']
    );

    expect(bounds).toEqual({ x: 0, y: 0, width: 96, height: 96 });
  });

  it('places nodes inside parents absolutely and accepts nodes or ids', () => {
    const { root, label } = renderNode({
      id: 'child',
      nodeWidth: 100,
      nodeRect: { left: 0, top: 0, width: 100, height: 100 },
      labelRect: { left: 0, top: 0, width: 100, height: 100 },
    });
    recordNodeLabelOverflow(label);
    const child = internalNode('child', { x: 10, y: 10 }, { width: 100, height: 100 });
    child.internals.positionAbsolute = { x: 510, y: 410 };

    expect(getNodesBoundsWithLabels(storeState([child], root), [child])).toEqual({
      x: 510,
      y: 410,
      width: 100,
      height: 100,
    });
  });

  it('drops the records of nodes no longer in the store', () => {
    const { root, label } = renderNode({
      id: 'removed',
      nodeWidth: 96,
      nodeRect: { left: 0, top: 0, width: 96, height: 96 },
      labelRect: { left: 0, top: 104, width: 96, height: 18 },
    });
    recordNodeLabelOverflow(label);
    const kept = renderNode({
      id: 'kept',
      root,
      nodeWidth: 96,
      nodeRect: { left: 0, top: 0, width: 96, height: 96 },
      labelRect: { left: 0, top: 104, width: 96, height: 18 },
    });
    recordNodeLabelOverflow(kept.label);

    getNodesBoundsWithLabels(
      storeState([internalNode('kept', { x: 0, y: 0 }, { width: 96, height: 96 })], root),
      ['kept']
    );

    expect(getRecordedNodeLabelOverflow(root, 'removed', 96)).toBeUndefined();
    expect(getRecordedNodeLabelOverflow(root, 'kept', 96)).toBeDefined();
  });

  it('skips ids missing from the store', () => {
    expect(getNodesBoundsWithLabels(storeState([]), ['gone'])).toEqual({
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    });
  });
});
