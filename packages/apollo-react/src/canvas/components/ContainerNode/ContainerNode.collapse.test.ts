import type { Edge, Node } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it } from 'vitest';
import { PREVIEW_NODE_ID } from '../../constants';
import {
  collapseContainer,
  expandContainer,
  getCollapsedContainerHeight,
  COLLAPSED_CONTAINER_LAYOUT as L,
} from './ContainerNode.collapse';

const nodes = (): Node[] => [
  {
    id: 'stage',
    type: 'container',
    position: { x: 100, y: 100 },
    width: 400,
    height: 500,
    style: { width: 400, height: 500 },
    data: { label: 'Stage' },
  },
  { id: 'b', parentId: 'stage', position: { x: 200, y: 80 }, width: 96, height: 96, data: {} },
  { id: 'a', parentId: 'stage', position: { x: 40, y: 80 }, width: 96, height: 96, data: {} },
  {
    id: 'c',
    parentId: 'stage',
    position: { x: 40, y: 300 },
    draggable: true,
    data: { layout: 'row' },
  },
  { id: 'inner', parentId: 'c', position: { x: 10, y: 10 }, data: {}, hidden: false },
  { id: 'gone', parentId: 'c', position: { x: 20, y: 10 }, hidden: true, data: {} },
  { id: 'hidden-child', parentId: 'stage', position: { x: 0, y: 0 }, hidden: true, data: {} },
  { id: 'other', position: { x: 0, y: 0 }, data: {} },
];

const edges = (): Edge[] => [
  { id: 'a-b', source: 'a', target: 'b' },
  { id: 'c-inner', source: 'c', target: 'inner', hidden: false },
  { id: 'start-a', source: 'stage', sourceHandle: 'start', target: 'a' },
  { id: 'b-complete', source: 'b', target: 'stage', targetHandle: 'complete' },
  { id: 'off', source: 'inner', target: 'other', hidden: true },
  { id: 'from-hidden-child', source: 'hidden-child', target: 'a' },
];

const graph = () => ({ nodes: nodes(), edges: edges() });

const byId = <T extends { id: string }>(list: T[], id: string) =>
  list.find((item) => item.id === id)!;

describe('getCollapsedContainerHeight', () => {
  it('fits the header alone, or the header and the rows', () => {
    expect(getCollapsedContainerHeight(0)).toBe(60);
    expect(getCollapsedContainerHeight(1)).toBe(60 + 15 + 36 + 12);
    expect(getCollapsedContainerHeight(3)).toBe(60 + 15 + 3 * 36 + 2 * 12 + 12);
  });
});

describe('collapseContainer', () => {
  it('lists the children as rows, top to bottom then left to right', () => {
    const result = collapseContainer(graph(), 'stage').nodes;
    const rowTop = L.border + L.headerHeight + L.paddingTop;
    const rowWidth = L.width - (L.border + L.paddingX) * 2;

    expect(['a', 'b', 'c'].map((id) => byId(result, id).position)).toEqual([
      { x: 16, y: rowTop },
      { x: 16, y: rowTop + 48 },
      { x: 16, y: rowTop + 96 },
    ]);
    for (const id of ['a', 'b', 'c']) {
      const row = byId(result, id);
      expect(row).toMatchObject({ width: rowWidth, height: 36, draggable: false });
      expect(row.data.layout).toBe('row');
    }
  });

  it('sizes the container to its rows and marks it collapsed', () => {
    const stage = byId(collapseContainer(graph(), 'stage').nodes, 'stage');
    expect(stage.height).toBe(getCollapsedContainerHeight(3));
    expect(stage.style).toMatchObject({ width: 304, height: getCollapsedContainerHeight(3) });
    expect(stage.data.collapsed).toBe(true);
  });

  it('uses a fixed width, whatever the expanded width', () => {
    const narrow = nodes().map((node) =>
      node.id === 'stage' ? { ...node, width: 200, style: { width: 200 } } : node
    );
    const result = collapseContainer({ nodes: narrow, edges: [] }, 'stage').nodes;
    expect(byId(result, 'stage').width).toBe(304);
    expect(byId(result, 'a').width).toBe(304 - 32);
  });

  it('hides deeper descendants and leaves other nodes alone', () => {
    const input = graph();
    const result = collapseContainer(input, 'stage');
    expect(byId(result.nodes, 'inner').hidden).toBe(true);
    expect(byId(result.nodes, 'other')).toBe(byId(input.nodes, 'other'));
  });

  it('gives no row to a child that is already hidden', () => {
    const result = collapseContainer(graph(), 'stage').nodes;
    const hiddenChild = byId(result, 'hidden-child');
    expect(hiddenChild.hidden).toBe(true);
    expect(hiddenChild.position).toEqual({ x: 0, y: 0 });
    expect(hiddenChild.data.layout).toBeUndefined();
    expect(byId(result, 'stage').height).toBe(getCollapsedContainerHeight(3));
  });

  it('hides the edges of hidden descendants and keeps the rows edges', () => {
    const result = collapseContainer(graph(), 'stage').edges;
    expect(byId(result, 'c-inner').hidden).toBe(true);
    expect(byId(result, 'start-a').hidden).toBe(true);
    expect(byId(result, 'b-complete').hidden).toBe(true);
    expect(byId(result, 'from-hidden-child').hidden).toBe(true);
    expect(byId(result, 'a-b').hidden).toBeUndefined();
  });

  it('does nothing when the container is missing or already collapsed', () => {
    const input = graph();
    expect(collapseContainer(input, 'missing')).toBe(input);
    const once = collapseContainer(input, 'stage');
    expect(collapseContainer(once, 'stage')).toBe(once);
  });

  it.each([
    ['a child', 'stage'],
    ['a deeper descendant', 'c'],
  ])('stays expanded while an add-node preview is open as %s', (_, parentId) => {
    const input = graph();
    input.nodes.push({ id: PREVIEW_NODE_ID, parentId, position: { x: 0, y: 0 }, data: {} });
    expect(collapseContainer(input, 'stage')).toBe(input);
  });
});

describe('expandContainer', () => {
  it('restores what collapsing changed', () => {
    const input = graph();
    expect(expandContainer(collapseContainer(input, 'stage'), 'stage')).toEqual(input);
  });

  it('keeps an explicit collapsed: false', () => {
    const input = graph();
    input.nodes = input.nodes.map((node) =>
      node.id === 'stage' ? { ...node, data: { ...node.data, collapsed: false } } : node
    );
    expect(expandContainer(collapseContainer(input, 'stage'), 'stage')).toEqual(input);
  });

  it('keeps nodes that were already hidden hidden and restores hidden: false', () => {
    const result = expandContainer(collapseContainer(graph(), 'stage'), 'stage');
    expect(byId(result.nodes, 'gone').hidden).toBe(true);
    expect(byId(result.nodes, 'inner').hidden).toBe(false);
    expect(byId(result.edges, 'off').hidden).toBe(true);
    expect(byId(result.edges, 'c-inner').hidden).toBe(false);
  });

  it('restores hidden children whose ids match Object.prototype keys', () => {
    const input = graph();
    input.nodes.push(
      { id: 'constructor', parentId: 'stage', position: { x: 5, y: 6 }, hidden: true, data: {} },
      { id: '__proto__', parentId: 'stage', position: { x: 7, y: 8 }, hidden: true, data: {} }
    );
    expect(expandContainer(collapseContainer(input, 'stage'), 'stage')).toEqual(input);
  });

  it('does nothing when the container is not collapsed', () => {
    const input = graph();
    expect(expandContainer(input, 'stage')).toBe(input);
  });

  it('restores a size that was only set through style', () => {
    const input = graph();
    input.nodes[0] = { ...input.nodes[0]!, width: undefined, height: undefined };
    const stage = byId(expandContainer(collapseContainer(input, 'stage'), 'stage').nodes, 'stage');
    expect(stage).toMatchObject({ width: 400, height: 500, style: { width: 400, height: 500 } });
  });

  it('only drops the flag when there is no saved layout', () => {
    const input = graph();
    input.nodes[0] = { ...input.nodes[0]!, data: { label: 'Stage', collapsed: true } };
    const result = expandContainer(input, 'stage');
    expect(byId(result.nodes, 'stage')).toMatchObject({
      width: 400,
      height: 500,
      data: { label: 'Stage' },
    });
    expect(byId(result.nodes, 'stage').data.collapsed).toBeUndefined();
    expect(result.edges).toBe(input.edges);
  });
});
