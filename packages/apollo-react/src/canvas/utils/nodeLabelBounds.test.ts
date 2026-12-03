import type { InternalNode } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { renderNode, stubRect } from './__fixtures__/nodeLabelDom';
import {
  forgetNodeLabelOverflow,
  getNodesBoundsWithLabels,
  getRecordedNodeLabelOverflow,
  type NodeLabelBoundsState,
  recordNodeLabelOverflow,
} from './nodeLabelBounds';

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

  it('measures the text in the label, not the wider label box', () => {
    // The label box is 150% of the 100px node (25px past each side); its two lines of text are
    // 60px and 80px wide, centred, so they stay within the node's width.
    const { root, label } = renderNode({
      id: 'a',
      nodeWidth: 100,
      nodeRect: { left: 0, top: 0, width: 100, height: 100 },
      labelRect: { left: -25, top: 108, width: 150, height: 36 },
      textRects: [
        { left: 20, top: 108, width: 60, height: 18 },
        { left: 10, top: 126, width: 80, height: 18 },
      ],
    });

    recordNodeLabelOverflow(label);

    expect(getRecordedNodeLabelOverflow(root, 'a', 100)).toEqual({
      top: 0,
      right: 0,
      bottom: 44,
      left: 0,
    });
  });

  it('stops at the label box on an axis where the label clips its text', () => {
    // A 120px lane header whose one-line name is 200px wide, cut off at the header's edges.
    const { root, label } = renderNode({
      id: 'lane',
      nodeWidth: 120,
      nodeRect: { left: 0, top: 0, width: 120, height: 400 },
      labelRect: { left: 0, top: 0, width: 120, height: 40 },
      textRects: [{ left: -40, top: 10, width: 200, height: 18 }],
    });
    // Computed styles need the element in the document.
    document.body.append(root);
    onTestFinished(() => root.remove());
    label.style.overflowX = 'hidden';

    recordNodeLabelOverflow(label);

    expect(getRecordedNodeLabelOverflow(root, 'lane', 120)).toEqual({
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    });

    // Not clipped: the same text reaches 40px past each side.
    label.style.overflowX = 'visible';
    recordNodeLabelOverflow(label);
    expect(getRecordedNodeLabelOverflow(root, 'lane', 120)).toMatchObject({ left: 40, right: 40 });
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

  it('keeps every record when given a filtered nodeLookup', () => {
    const { root, label } = renderNode({
      id: 'other',
      nodeWidth: 96,
      nodeRect: { left: 0, top: 0, width: 96, height: 96 },
      labelRect: { left: 0, top: 104, width: 96, height: 18 },
    });
    recordNodeLabelOverflow(label);

    getNodesBoundsWithLabels(
      storeState([internalNode('a', { x: 0, y: 0 }, { width: 96, height: 96 })], root),
      ['a']
    );

    expect(getRecordedNodeLabelOverflow(root, 'other', 96)).toEqual({
      top: 0,
      right: 0,
      bottom: 26,
      left: 0,
    });
  });

  it('keeps a record for each selection state and drops them for another node type', () => {
    // Selection shows bottom handles, which move the label down; another type draws another label.
    const { root, label } = renderNode({
      id: 'a',
      nodeWidth: 96,
      nodeRect: { left: 0, top: 0, width: 96, height: 96 },
      labelRect: { left: 0, top: 104, width: 96, height: 18 },
    });
    recordNodeLabelOverflow(label, { selected: false, type: 'uipath.task' });
    stubRect(label, { left: 0, top: 120, width: 96, height: 18 });
    recordNodeLabelOverflow(label, { selected: true, type: 'uipath.task' });
    const node = internalNode('a', { x: 0, y: 0 }, { width: 96, height: 96 });
    node.type = 'uipath.task';
    const box = { x: 0, y: 0, width: 96, height: 96 };

    expect(getNodesBoundsWithLabels(storeState([node], root), ['a'])).toEqual({
      ...box,
      height: 122,
    });
    node.selected = true;
    expect(getNodesBoundsWithLabels(storeState([node], root), ['a'])).toEqual({
      ...box,
      height: 138,
    });

    node.selected = false;
    node.type = 'uipath.other';
    expect(getNodesBoundsWithLabels(storeState([node], root), ['a'])).toEqual(box);
  });

  it("falls back to the other selection state's size for a node never drawn in this one", () => {
    // Selected, panned off screen, then deselected by selecting another node.
    const { root, label } = renderNode({
      id: 'a',
      nodeWidth: 96,
      nodeRect: { left: 0, top: 0, width: 96, height: 96 },
      labelRect: { left: 0, top: 120, width: 96, height: 18 },
    });
    recordNodeLabelOverflow(label, { selected: true });
    const node = internalNode('a', { x: 0, y: 0 }, { width: 96, height: 96 });

    expect(getNodesBoundsWithLabels(storeState([node], root), ['a'])).toEqual({
      x: 0,
      y: 0,
      width: 96,
      height: 138,
    });
  });

  it('drops records of nodes no longer in the store when another label records', () => {
    // `b` was deleted after scrolling off screen, so its label had already unmounted.
    const rect = { left: 0, top: 0, width: 96, height: 96 };
    const labelRect = { left: 0, top: 104, width: 96, height: 18 };
    const { root, label } = renderNode({ id: 'a', nodeWidth: 96, nodeRect: rect, labelRect });
    const b = renderNode({ id: 'b', root, nodeWidth: 96, nodeRect: rect, labelRect });
    recordNodeLabelOverflow(label);
    recordNodeLabelOverflow(b.label);

    recordNodeLabelOverflow(label, {}, new Map([['a', {}]]));

    expect(getRecordedNodeLabelOverflow(root, 'a', 96)).toBeDefined();
    expect(getRecordedNodeLabelOverflow(root, 'b', 96)).toBeUndefined();
  });

  it('keeps the record of the label being drawn even if the store does not list it yet', () => {
    const { root, label } = renderNode({
      id: 'a',
      nodeWidth: 96,
      nodeRect: { left: 0, top: 0, width: 96, height: 96 },
      labelRect: { left: 0, top: 104, width: 96, height: 18 },
    });

    recordNodeLabelOverflow(label, {}, new Map());

    expect(getRecordedNodeLabelOverflow(root, 'a', 96)).toBeDefined();
  });

  it('forgets a record on request', () => {
    const { root, label } = renderNode({
      id: 'a',
      nodeWidth: 96,
      nodeRect: { left: 0, top: 0, width: 96, height: 96 },
      labelRect: { left: 0, top: 104, width: 96, height: 18 },
    });
    recordNodeLabelOverflow(label);

    forgetNodeLabelOverflow(root, 'a');

    expect(getRecordedNodeLabelOverflow(root, 'a', 96)).toBeUndefined();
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
