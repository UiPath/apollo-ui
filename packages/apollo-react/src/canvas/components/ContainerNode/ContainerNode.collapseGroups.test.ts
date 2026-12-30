import type { Node } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it, vi } from 'vitest';
import { GroupModificationType as T } from '../../utils/GroupModificationUtils';
import type { ToolbarActionItem } from '../Toolbar';
import { collapseContainer, relayoutCollapsedContainer } from './ContainerNode.collapse';
import {
  getCollapsedRowGroupActions,
  modifyCollapsedRowGroup,
} from './ContainerNode.collapseGroups';

const options = {
  sections: [
    { id: 'seq', label: 'Sequential tasks' },
    { id: 'adhoc', label: 'Manually triggered tasks' },
  ],
  sectionOf: (node: Node) => (node.data as { section?: string }).section,
  groupOf: (node: Node) => (node.data as { group?: string }).group,
};

const child = (id: string, y: number, data: Record<string, unknown>): Node => ({
  id,
  parentId: 'stage',
  position: { x: 0, y },
  data,
});

// Sequential: a, [b c] in group g, d. Manually triggered: x.
const collapsed = () =>
  collapseContainer(
    {
      nodes: [
        { id: 'stage', position: { x: 0, y: 0 }, width: 400, height: 400, data: {} },
        child('a', 0, { section: 'seq' }),
        child('b', 50, { section: 'seq', group: 'g' }),
        child('c', 100, { section: 'seq', group: 'g' }),
        child('d', 150, { section: 'seq' }),
        child('x', 200, { section: 'adhoc' }),
      ],
      edges: [],
    },
    'stage',
    options
  );

describe('modifyCollapsedRowGroup', () => {
  it('moves a row past the group below, keeping its section', () => {
    expect(modifyCollapsedRowGroup(collapsed(), 'stage', 'a', T.TASK_GROUP_DOWN, options)).toEqual({
      section: 'seq',
      order: ['b', 'c', 'a', 'd'],
      groups: { a: undefined, b: 'g', c: 'g', d: undefined },
      removed: [],
    });
  });

  it('moves a whole group up', () => {
    expect(
      modifyCollapsedRowGroup(collapsed(), 'stage', 'c', T.TASK_GROUP_UP, options)?.order
    ).toEqual(['b', 'c', 'a', 'd']);
  });

  it('ungroups and splits', () => {
    expect(
      modifyCollapsedRowGroup(collapsed(), 'stage', 'b', T.UNGROUP_ALL_TASKS, options)?.groups
    ).toEqual({ a: undefined, b: undefined, c: undefined, d: undefined });
    const split = modifyCollapsedRowGroup(collapsed(), 'stage', 'b', T.SPLIT_GROUP, options);
    expect(split?.order).toEqual(['a', 'c', 'b', 'd']);
    expect(split?.groups.b).toBeUndefined();
    expect(split?.groups.c).toBeUndefined();
  });

  it('joins the group above, keeping its key, or makes a new one with a free key', () => {
    expect(
      modifyCollapsedRowGroup(collapsed(), 'stage', 'd', T.MERGE_GROUP_UP, options)?.groups
    ).toEqual({ a: undefined, b: 'g', c: 'g', d: 'g' });
    const fresh = modifyCollapsedRowGroup(collapsed(), 'stage', 'a', T.MERGE_GROUP_DOWN, options);
    // `a` joins b and c's group, which keeps `g`.
    expect(fresh?.groups).toEqual({ a: 'g', b: 'g', c: 'g', d: undefined });
  });

  it('gives a new group a key no row holds', () => {
    const graph = collapsed();
    const ungrouped = modifyCollapsedRowGroup(graph, 'stage', 'b', T.UNGROUP_ALL_TASKS, options);
    expect(ungrouped).toBeDefined();
    const applied = relayoutCollapsedContainer(
      {
        ...graph,
        nodes: graph.nodes.map((node) =>
          node.id in (ungrouped?.groups ?? {})
            ? { ...node, data: { ...node.data, group: ungrouped?.groups[node.id] } }
            : node
        ),
      },
      'stage',
      options,
      ungrouped?.order
    );
    const merged = modifyCollapsedRowGroup(applied, 'stage', 'a', T.MERGE_GROUP_DOWN, options);
    expect(merged?.groups.a).toBe(JSON.stringify(['row', 'a']));
    expect(merged?.groups.b).toBe(merged?.groups.a);
  });

  it('gives a new group a key no hidden child holds', () => {
    const graph = collapseContainer(
      {
        nodes: [
          { id: 'stage', position: { x: 0, y: 0 }, width: 400, height: 400, data: {} },
          child('a', 0, { section: 'seq' }),
          child('b', 50, { section: 'seq' }),
          {
            ...child('hidden', 100, { section: 'seq', group: JSON.stringify(['row', 'a']) }),
            hidden: true,
          },
        ],
        edges: [],
      },
      'stage',
      options
    );
    const change = modifyCollapsedRowGroup(graph, 'stage', 'a', T.MERGE_GROUP_DOWN, options);
    expect(change?.groups.a).toBe(JSON.stringify(['row', 'a', 1]));
    expect(change?.groups.b).toBe(change?.groups.a);
  });

  it('lists removed rows', () => {
    expect(
      modifyCollapsedRowGroup(collapsed(), 'stage', 'b', T.REMOVE_GROUP, options)?.removed
    ).toEqual(['b', 'c']);
    expect(
      modifyCollapsedRowGroup(collapsed(), 'stage', 'a', T.REMOVE_TASK, options)?.removed
    ).toEqual(['a']);
  });

  it('returns undefined for no change or a node that is not a row there', () => {
    expect(
      modifyCollapsedRowGroup(collapsed(), 'stage', 'a', T.TASK_GROUP_UP, options)
    ).toBeUndefined();
    expect(
      modifyCollapsedRowGroup(collapsed(), 'stage', 'nope', T.TASK_GROUP_UP, options)
    ).toBeUndefined();
  });
});

describe('modifyCollapsedRowGroup with prototype ids', () => {
  it('records a group for a row whose id is __proto__', () => {
    const graph = collapseContainer(
      {
        nodes: [
          { id: 'stage', position: { x: 0, y: 0 }, width: 400, height: 400, data: {} },
          child('a', 0, { section: 'seq' }),
          child('__proto__', 50, { section: 'seq' }),
        ],
        edges: [],
      },
      'stage',
      options
    );
    const change = modifyCollapsedRowGroup(graph, 'stage', '__proto__', T.MERGE_GROUP_UP, options);
    expect(Object.hasOwn(change?.groups ?? {}, '__proto__')).toBe(true);
    expect(change?.groups.__proto__).toBe(change?.groups.a);
    expect(change?.groups.a).toBeDefined();
  });
});

describe('getCollapsedRowGroupActions', () => {
  const ids = (actions: { id: string }[]) => actions.map((action) => action.id);

  it('offers StageNode menu for a row alone and for a grouped row', () => {
    const onChange = vi.fn();
    const graph = collapsed();
    expect(ids(getCollapsedRowGroupActions(graph, 'stage', 'a', options, { onChange }))).toEqual([
      'move-up',
      'move-down',
      'separator',
      'add-to-group-with-down',
    ]);
    expect(ids(getCollapsedRowGroupActions(graph, 'stage', 'b', options, { onChange }))).toEqual([
      'move-up',
      'move-down',
      'separator',
      'ungroup',
      'split',
    ]);
    // The only row of its section: both moves, disabled, and nothing to group with.
    const x = getCollapsedRowGroupActions(graph, 'stage', 'x', options, {
      onChange,
    }) as ToolbarActionItem[];
    expect(ids(x)).toEqual(['move-up', 'move-down']);
    expect(x.every((action) => action.disabled)).toBe(true);
  });

  it('leaves out the parallel actions when asked, and uses the host labels', () => {
    const actions = getCollapsedRowGroupActions(collapsed(), 'stage', 'b', options, {
      onChange: vi.fn(),
      hideParallelOptions: true,
      labels: { moveUp: 'Up' },
    }) as ToolbarActionItem[];
    expect(ids(actions)).toEqual(['move-up', 'move-down']);
    expect(actions[0]?.label).toBe('Up');
  });

  it('offers only the moves when the host cannot read groups back', () => {
    const { groupOf: _groupOf, ...noGroups } = options;
    const actions = getCollapsedRowGroupActions(collapsed(), 'stage', 'a', noGroups, {
      onChange: vi.fn(),
    });
    expect(ids(actions as ToolbarActionItem[])).toEqual(['move-up', 'move-down']);
  });

  it('reports the change an action makes', () => {
    const onChange = vi.fn();
    const actions = getCollapsedRowGroupActions(collapsed(), 'stage', 'd', options, {
      onChange,
    }) as ToolbarActionItem[];
    actions.find((action) => action.id === 'add-to-group-with-up')?.onAction('d');
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ groups: { a: undefined, b: 'g', c: 'g', d: 'g' } }),
      T.MERGE_GROUP_UP
    );
  });
});
