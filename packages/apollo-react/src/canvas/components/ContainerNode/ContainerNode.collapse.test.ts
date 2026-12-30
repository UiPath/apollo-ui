import type { Edge, Node } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it } from 'vitest';
import { PREVIEW_NODE_ID } from '../../constants';
import {
  collapseContainer,
  expandContainer,
  getCollapsedContainerHeight,
  COLLAPSED_CONTAINER_LAYOUT as L,
  layoutCollapsedRows,
  relayoutCollapsedContainer,
  resolveCollapsedRowDrop,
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

  it('starts the rows below the header details line and saves it for the card', () => {
    const layout = layoutCollapsedRows([{ id: 'a' }, { id: 'b' }], { headerDetails: true });
    expect(layout.rows.a.position.y).toBe(top + L.headerDetailsHeight);
    expect(layout.height).toBe(getCollapsedContainerHeight(2, true));
    expect(layout.height).toBe(getCollapsedContainerHeight(2) + L.headerDetailsHeight);
    expect(layout.decorations.headerDetails).toBe(true);
    const collapsed = collapseContainer(graph(), 'stage', { headerDetails: true }).nodes;
    expect(byId(collapsed, 'stage').data.collapsedDecorations).toEqual(
      expect.objectContaining({ headerDetails: true })
    );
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

describe('dragging collapsed rows', () => {
  const sectionOf = (node: Node) => (node.data as { section?: string }).section;
  const groupOf = (node: Node) => (node.data as { group?: string }).group;
  const options = {
    sections: [
      { id: 'seq', label: 'Sequential tasks' },
      { id: 'adhoc', label: 'Manually triggered tasks' },
    ],
    sectionOf,
    groupOf,
    rowsDraggable: true,
  };
  const collapsed = () =>
    collapseContainer(
      {
        nodes: [
          { id: 'stage', position: { x: 0, y: 0 }, width: 400, height: 400, data: {} },
          { id: 'a', parentId: 'stage', position: { x: 0, y: 0 }, data: { section: 'seq' } },
          { id: 'b', parentId: 'stage', position: { x: 0, y: 50 }, data: { section: 'seq' } },
          { id: 'c', parentId: 'stage', position: { x: 0, y: 100 }, data: { section: 'seq' } },
          { id: 'x', parentId: 'stage', position: { x: 0, y: 150 }, data: { section: 'adhoc' } },
        ],
        edges: [],
      },
      'stage',
      options
    );
  const find = (graph: { nodes: Node[] }, id: string) =>
    graph.nodes.find((node) => node.id === id) as Node;
  const moveTo = (graph: ReturnType<typeof collapsed>, id: string, x: number, y: number) => ({
    ...graph,
    nodes: graph.nodes.map((node) => (node.id === id ? { ...node, position: { x, y } } : node)),
  });

  it('makes rows draggable only when asked, kept on the card', () => {
    expect(find(collapsed(), 'a').draggable).toBe(true);
    expect(find(collapsed(), 'a').extent).toBe('parent');
    expect(find(expandContainer(collapsed(), 'stage'), 'a')).not.toHaveProperty('extent');
    const plain = collapseContainer(
      {
        nodes: [
          { id: 'stage', position: { x: 0, y: 0 }, data: {} },
          { id: 'a', parentId: 'stage', position: { x: 0, y: 0 }, data: {} },
        ],
        edges: [],
      },
      'stage'
    );
    expect(find(plain, 'a').draggable).toBe(false);
  });

  it('reads the new order within the section from where the row was dropped', () => {
    const graph = collapsed();
    const left = find(graph, 'a').position.x;
    const cTop = find(graph, 'c').position.y;
    const dropped = moveTo(graph, 'a', left, cTop + 10);
    expect(resolveCollapsedRowDrop(dropped, 'stage', 'a', options)).toEqual({
      section: 'seq',
      order: ['b', 'c', 'a'],
    });
  });

  it('keeps the row in its own section even when dropped among another', () => {
    const graph = collapsed();
    const dropped = moveTo(
      graph,
      'a',
      find(graph, 'a').position.x,
      find(graph, 'x').position.y + 30
    );
    expect(resolveCollapsedRowDrop(dropped, 'stage', 'a', options)?.order).toEqual(['b', 'c', 'a']);
  });

  it('joins the group of the row above when dropped indented', () => {
    const graph = collapsed();
    const bTop = find(graph, 'b').position.y;
    const dropped = moveTo(graph, 'c', L.border + L.paddingX + L.groupIndent, bTop + 20);
    expect(resolveCollapsedRowDrop(dropped, 'stage', 'c', options)).toEqual({
      section: 'seq',
      order: ['a', 'b', 'c'],
      groupWith: 'b',
    });
  });

  it('joins the row below when dropped indented at the top', () => {
    const graph = collapsed();
    const dropped = moveTo(graph, 'c', L.border + L.paddingX + L.groupIndent, 0);
    expect(resolveCollapsedRowDrop(dropped, 'stage', 'c', options)?.groupWith).toBe('a');
  });

  it('keeps a row in its own group when dropped at the top of that group', () => {
    const grouped = collapseContainer(
      {
        nodes: [
          { id: 'stage', position: { x: 0, y: 0 }, width: 400, height: 400, data: {} },
          { id: 'a', parentId: 'stage', position: { x: 0, y: 0 }, data: { section: 'seq' } },
          {
            id: 'b',
            parentId: 'stage',
            position: { x: 0, y: 50 },
            data: { section: 'seq', group: 'g' },
          },
          {
            id: 'c',
            parentId: 'stage',
            position: { x: 0, y: 100 },
            data: { section: 'seq', group: 'g' },
          },
        ],
        edges: [],
      },
      'stage',
      options
    );
    const bTop = find(grouped, 'b').position.y;
    const dropped = moveTo(grouped, 'c', L.border + L.paddingX + L.groupIndent, bTop - 10);
    expect(resolveCollapsedRowDrop(dropped, 'stage', 'c', options)).toEqual({
      section: 'seq',
      order: ['a', 'c', 'b'],
      groupWith: 'b',
    });
  });

  it('keeps a row among rows of its own unlisted section', () => {
    const graph = collapseContainer(
      {
        nodes: [
          { id: 'stage', position: { x: 0, y: 0 }, width: 400, height: 400, data: {} },
          { id: 'a', parentId: 'stage', position: { x: 0, y: 0 }, data: { section: 'u1' } },
          { id: 'b', parentId: 'stage', position: { x: 0, y: 50 }, data: { section: 'u2' } },
          { id: 'c', parentId: 'stage', position: { x: 0, y: 100 }, data: { section: 'u1' } },
        ],
        edges: [],
      },
      'stage',
      options
    );
    const bTop = find(graph, 'b').position.y;
    const dropped = moveTo(graph, 'c', L.border + L.paddingX + L.groupIndent, bTop + 5);
    expect(resolveCollapsedRowDrop(dropped, 'stage', 'c', options)).toEqual({
      section: 'u1',
      order: ['a', 'c'],
      groupWith: 'a',
    });
  });

  it('leaves its group when dropped flush', () => {
    const grouped = collapseContainer(
      {
        nodes: [
          { id: 'stage', position: { x: 0, y: 0 }, width: 400, height: 400, data: {} },
          { id: 'a', parentId: 'stage', position: { x: 0, y: 0 }, data: { section: 'seq' } },
          {
            id: 'b',
            parentId: 'stage',
            position: { x: 0, y: 50 },
            data: { section: 'seq', group: 'g' },
          },
          {
            id: 'c',
            parentId: 'stage',
            position: { x: 0, y: 100 },
            data: { section: 'seq', group: 'g' },
          },
        ],
        edges: [],
      },
      'stage',
      options
    );
    const left = L.border + L.paddingX;
    const dropped = moveTo(grouped, 'c', left, find(grouped, 'c').position.y);
    expect(resolveCollapsedRowDrop(dropped, 'stage', 'c', options)).toEqual({
      section: 'seq',
      order: ['a', 'b', 'c'],
    });
  });

  it('returns the order the list shows once the drop is applied', () => {
    const grouped = collapseContainer(
      {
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
          { id: 'c', parentId: 'stage', position: { x: 0, y: 100 }, data: { section: 'seq' } },
        ],
        edges: [],
      },
      'stage',
      options
    );
    // Dropped flush between the two rows of group g: the group stays together, so c goes after it.
    const dropped = moveTo(grouped, 'c', L.border + L.paddingX, find(grouped, 'a').position.y + 20);
    expect(resolveCollapsedRowDrop(dropped, 'stage', 'c', options)?.order).toEqual(['a', 'b', 'c']);
  });

  it('picks a group key no row holds when joining an ungrouped row', () => {
    const taken = JSON.stringify(['row', 'a']);
    const grouped = collapseContainer(
      {
        nodes: [
          { id: 'stage', position: { x: 0, y: 0 }, width: 400, height: 400, data: {} },
          {
            id: 'b',
            parentId: 'stage',
            position: { x: 0, y: 0 },
            data: { section: 'seq', group: taken },
          },
          {
            id: 'd',
            parentId: 'stage',
            position: { x: 0, y: 50 },
            data: { section: 'seq', group: taken },
          },
          { id: 'e', parentId: 'stage', position: { x: 0, y: 100 }, data: { section: 'seq' } },
          { id: 'a', parentId: 'stage', position: { x: 0, y: 150 }, data: { section: 'seq' } },
          { id: 'c', parentId: 'stage', position: { x: 0, y: 200 }, data: { section: 'seq' } },
        ],
        edges: [],
      },
      'stage',
      options
    );
    const dropped = moveTo(
      grouped,
      'c',
      L.border + L.paddingX + L.groupIndent,
      find(grouped, 'a').position.y + 20
    );
    expect(resolveCollapsedRowDrop(dropped, 'stage', 'c', options)).toEqual({
      section: 'seq',
      order: ['b', 'd', 'e', 'a', 'c'],
      groupWith: 'a',
    });
  });

  it('reads no drop while the container is expanded', () => {
    const expanded = expandContainer(collapsed(), 'stage');
    const rowLike = {
      ...expanded,
      nodes: expanded.nodes.map((node) =>
        node.id === 'a' ? { ...node, data: { ...node.data, layout: 'row' } } : node
      ),
    };
    expect(resolveCollapsedRowDrop(rowLike, 'stage', 'a', options)).toBeUndefined();
  });

  it('keeps rows of another unlisted section in place when one section is reordered', () => {
    const graph = collapseContainer(
      {
        nodes: [
          { id: 'stage', position: { x: 0, y: 0 }, width: 400, height: 400, data: {} },
          { id: 'a', parentId: 'stage', position: { x: 0, y: 0 }, data: { section: 'u1' } },
          { id: 'b', parentId: 'stage', position: { x: 0, y: 50 }, data: { section: 'u2' } },
          { id: 'c', parentId: 'stage', position: { x: 0, y: 100 }, data: { section: 'u1' } },
        ],
        edges: [],
      },
      'stage',
      options
    );
    const before = find(graph, 'b').position;
    const dropped = moveTo(graph, 'c', L.border + L.paddingX, 0);
    const drop = resolveCollapsedRowDrop(dropped, 'stage', 'c', options);
    expect(drop?.order).toEqual(['c', 'a']);
    const result = relayoutCollapsedContainer(dropped, 'stage', options, drop?.order);
    expect(find(result, 'b').position).toEqual(before);
    expect(find(result, 'c').position.y).toBeLessThan(find(result, 'a').position.y);
  });

  it('frees a draggable row from its drag handle and parent growth, and restores both', () => {
    const graph = collapseContainer(
      {
        nodes: [
          { id: 'stage', position: { x: 0, y: 0 }, width: 400, height: 400, data: {} },
          {
            id: 'a',
            parentId: 'stage',
            position: { x: 0, y: 0 },
            dragHandle: '.grip',
            expandParent: true,
            data: {},
          },
        ],
        edges: [],
      },
      'stage',
      options
    );
    expect(find(graph, 'a').dragHandle).toBeUndefined();
    expect(find(graph, 'a').expandParent).toBe(false);
    const expanded = expandContainer(JSON.parse(JSON.stringify(graph)), 'stage');
    expect(find(expanded, 'a').dragHandle).toBe('.grip');
    expect(find(expanded, 'a').expandParent).toBe(true);
    expect(find(expanded, 'a')).not.toHaveProperty('extent');
  });

  it('keeps a child extent when an older snapshot saved none', () => {
    const graph = collapseContainer(
      {
        nodes: [
          { id: 'stage', position: { x: 0, y: 0 }, width: 400, height: 400, data: {} },
          { id: 'a', parentId: 'stage', position: { x: 0, y: 0 }, extent: 'parent', data: {} },
        ],
        edges: [],
      },
      'stage'
    );
    expect(find(expandContainer(graph, 'stage'), 'a').extent).toBe('parent');
  });

  it('returns undefined for a node that is not a row there', () => {
    expect(resolveCollapsedRowDrop(collapsed(), 'stage', 'nope', options)).toBeUndefined();
    expect(resolveCollapsedRowDrop(collapsed(), 'stage', 'stage', options)).toBeUndefined();
  });

  it('snaps rows back into the list in the given order, keeping the other sections', () => {
    const graph = collapsed();
    const before = { a: find(graph, 'a').position, c: find(graph, 'c').position };
    const dropped = moveTo(graph, 'a', 99, 999);
    const result = relayoutCollapsedContainer(dropped, 'stage', options, ['b', 'c', 'a']);
    expect(find(result, 'b').position).toEqual(before.a);
    expect(find(result, 'a').position).toEqual(before.c);
    expect(find(result, 'x').position).toEqual(find(graph, 'x').position);
    expect(find(result, 'stage').data.expandedLayout).toEqual(
      find(graph, 'stage').data.expandedLayout
    );
  });

  it('picks up a new group and resizes the card', () => {
    const graph = collapsed();
    const grouped = {
      ...graph,
      nodes: graph.nodes.map((node) =>
        node.id === 'b' || node.id === 'c' ? { ...node, data: { ...node.data, group: 'g' } } : node
      ),
    };
    const result = relayoutCollapsedContainer(grouped, 'stage', options);
    expect(find(result, 'c').position.x).toBe(L.border + L.paddingX + L.groupIndent);
    expect(
      (find(result, 'stage').data.collapsedDecorations as { groups: unknown[] }).groups
    ).toHaveLength(1);
    expect(find(result, 'stage').height).toBe(find(graph, 'stage').height);
  });

  it('does nothing to a container that is not collapsed', () => {
    const graph = { nodes: [{ id: 'stage', position: { x: 0, y: 0 }, data: {} }], edges: [] };
    expect(relayoutCollapsedContainer(graph, 'stage', options)).toBe(graph);
  });
});
