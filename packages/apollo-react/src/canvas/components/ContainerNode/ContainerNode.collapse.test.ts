import type { Edge, Node } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it } from 'vitest';
import { PREVIEW_NODE_ID } from '../../constants';
import {
  collapseContainer,
  expandContainer,
  getCollapsedContainerHeight,
  COLLAPSED_CONTAINER_LAYOUT as L,
  layoutCollapsedRows,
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

describe('layoutCollapsedRows', () => {
  it('keeps the same group key in different unlisted sections apart', () => {
    const layout = layoutCollapsedRows([
      { id: 'a', section: 'unlisted-a', group: 'g' },
      { id: 'b', group: 'g' },
      { id: 'c', section: 'unlisted-b', group: 'g' },
    ]);
    expect(layout.decorations.groups).toEqual([]);
    expect(['a', 'b', 'c'].map((id) => layout.rows[id]?.position.x)).toEqual([
      layout.rows.a?.position.x,
      layout.rows.a?.position.x,
      layout.rows.a?.position.x,
    ]);
    expect(layout.rows.b?.position.y).toBeLessThan(layout.rows.c?.position.y ?? 0);
  });

  it('lays out rows whose ids match Object.prototype keys', () => {
    const { rows } = layoutCollapsedRows([{ id: '__proto__' }, { id: 'constructor' }]);
    expect(Object.keys(rows)).toEqual(['__proto__', 'constructor']);
    expect(rows.constructor?.position.y).toBeGreaterThan(rows.__proto__?.position.y ?? Infinity);
  });

  const top = L.border + L.headerHeight + L.paddingTop;
  const left = L.border + L.paddingX;
  const rowWidth = L.width - left * 2;
  const step = L.rowHeight + L.rowGap;
  const sections = [
    { id: 'seq', label: 'Sequential tasks' },
    { id: 'adhoc', label: 'Manually triggered tasks' },
  ];

  it('matches the plain list when there are no sections or groups', () => {
    const layout = layoutCollapsedRows([{ id: 'a' }, { id: 'b' }]);
    expect(layout.rows.a).toEqual({ position: { x: left, y: top }, width: rowWidth });
    expect(layout.rows.b.position.y).toBe(top + step);
    expect(layout.height).toBe(getCollapsedContainerHeight(2));
    expect(layout.decorations).toEqual({ sections: [], groups: [] });
  });

  it('puts untitled rows first, then each section under its title, in section order', () => {
    const layout = layoutCollapsedRows(
      [
        { id: 'x', section: 'adhoc' },
        { id: 'a', section: 'seq' },
        { id: 'loose' },
        { id: 'unknown', section: 'nope' },
      ],
      { sections }
    );
    expect(layout.rows.loose.position.y).toBe(top);
    expect(layout.rows.unknown.position.y).toBe(top + step);
    const seqTop = top + 2 * step;
    expect(layout.decorations.sections).toEqual([
      { id: 'seq', label: 'Sequential tasks', top: seqTop },
      {
        id: 'adhoc',
        label: 'Manually triggered tasks',
        top: seqTop + L.sectionHeaderHeight + L.rowGap + step,
      },
    ]);
    expect(layout.rows.a.position.y).toBe(seqTop + L.sectionHeaderHeight + L.rowGap);
    const lastRowTop = layout.rows.x.position.y;
    expect(lastRowTop).toBe(seqTop + 2 * (L.sectionHeaderHeight + L.rowGap) + step);
    expect(layout.height).toBe(lastRowTop + L.rowHeight + L.paddingBottom + L.border);
  });

  it('skips sections with no rows', () => {
    const layout = layoutCollapsedRows([{ id: 'a', section: 'adhoc' }], { sections });
    expect(layout.decorations.sections.map((section) => section.id)).toEqual(['adhoc']);
  });

  it('indents a group beside a bracket and pulls its members together', () => {
    const layout = layoutCollapsedRows(
      [{ id: 'a', group: 'g' }, { id: 'b' }, { id: 'c', group: 'g' }, { id: 'd', group: 'solo' }],
      { groupLabel: 'Parallel' }
    );
    const indented = { x: left + L.groupIndent, width: rowWidth - L.groupIndent };
    expect(layout.rows.a).toEqual({ position: { x: indented.x, y: top }, width: indented.width });
    expect(layout.rows.c).toEqual({
      position: { x: indented.x, y: top + step },
      width: indented.width,
    });
    expect(layout.rows.b).toEqual({ position: { x: left, y: top + 2 * step }, width: rowWidth });
    // A group of one is a plain row.
    expect(layout.rows.d).toEqual({ position: { x: left, y: top + 3 * step }, width: rowWidth });
    expect(layout.decorations.groups).toEqual([
      { top, height: step + L.rowHeight, label: 'Parallel' },
    ]);
  });

  it('keeps the same group key in different sections apart', () => {
    const layout = layoutCollapsedRows(
      [
        { id: 'a', section: 'seq', group: 'g' },
        { id: 'b', section: 'adhoc', group: 'g' },
      ],
      { sections }
    );
    expect(layout.decorations.groups).toEqual([]);
    expect(layout.rows.a.width).toBe(rowWidth);
  });
});

describe('collapseContainer with sections and groups', () => {
  const sectionOf = (node: Node) => (node.data as { section?: string }).section;
  const groupOf = (node: Node) => (node.data as { group?: string }).group;
  const sectioned = (): ContainerGraphInput => ({
    nodes: [
      { id: 'stage', position: { x: 0, y: 0 }, width: 400, height: 400, data: {} },
      {
        id: 'a',
        parentId: 'stage',
        position: { x: 0, y: 0 },
        data: { section: 'seq', group: 'g' },
      },
      {
        id: 'b',
        parentId: 'stage',
        position: { x: 0, y: 50 },
        data: { section: 'seq', group: 'g' },
      },
      { id: 'c', parentId: 'stage', position: { x: 0, y: 100 }, data: { section: 'adhoc' } },
    ],
    edges: [],
  });
  const options = {
    sections: [
      { id: 'seq', label: 'Sequential tasks' },
      { id: 'adhoc', label: 'Manually triggered tasks' },
    ],
    sectionOf,
    groupOf,
    groupLabel: 'Parallel',
  };

  it('places rows by the layout and saves its decorations on the container', () => {
    const input = sectioned();
    const result = collapseContainer(input, 'stage', options);
    const expected = layoutCollapsedRows(
      [
        { id: 'a', section: 'seq', group: 'g' },
        { id: 'b', section: 'seq', group: 'g' },
        { id: 'c', section: 'adhoc' },
      ],
      options
    );
    const stage = result.nodes.find((node) => node.id === 'stage') as Node;
    expect(stage.height).toBe(expected.height);
    expect(stage.data.collapsedDecorations).toEqual(expected.decorations);
    for (const id of ['a', 'b', 'c']) {
      const row = result.nodes.find((node) => node.id === id) as Node;
      expect(row.position).toEqual(expected.rows[id].position);
      expect(row.width).toBe(expected.rows[id].width);
    }
  });

  it('drops the decorations on expand', () => {
    const input = sectioned();
    const collapsed = collapseContainer(input, 'stage', options);
    expect(expandContainer(collapsed, 'stage')).toEqual(input);
  });

  it('saves no decorations when there is nothing to draw', () => {
    const result = collapseContainer(sectioned(), 'stage');
    const stage = result.nodes.find((node) => node.id === 'stage') as Node;
    expect(stage.data).not.toHaveProperty('collapsedDecorations');
  });

  it('drops stale decorations when collapsed again without any', () => {
    const input = sectioned();
    const stale = input.nodes.map((node) =>
      node.id === 'stage'
        ? { ...node, data: { ...node.data, collapsedDecorations: { sections: [], groups: [] } } }
        : node
    );
    const result = collapseContainer({ ...input, nodes: stale }, 'stage');
    const stage = result.nodes.find((node) => node.id === 'stage') as Node;
    expect(stage.data).not.toHaveProperty('collapsedDecorations');
  });
});

type ContainerGraphInput = { nodes: Node[]; edges: Edge[] };
