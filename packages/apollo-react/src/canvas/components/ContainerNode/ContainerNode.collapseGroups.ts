import type { Node } from '@uipath/apollo-react/canvas/xyflow/react';
import {
  createGroupModificationHandlers,
  GroupModificationType,
  getHandlerForModificationType,
} from '../../utils/GroupModificationUtils';
import type { ToolbarAction } from '../Toolbar';
import type { CollapseContainerOptions, ContainerGraph } from './ContainerNode.collapse';

/** What a row's group menu action changes, for the host to apply to its own data. */
export interface CollapsedRowGroupChange {
  /** The row's section; a group change never moves a row to another section. */
  section?: string;
  /** Every row id left in that section, in their new order. */
  order: string[];
  /** The group key of each row in `order`: undefined for a row that stands alone. */
  groups: Record<string, string | undefined>;
  /** Rows the change removed (`REMOVE_TASK`, `REMOVE_GROUP`), for the host to delete. */
  removed: string[];
}

/** One step of the list: a row alone, or the rows of a group, top to bottom. */
type Unit = { key?: string; ids: string[] };

/** The section's rows as StageNode's task groups, top to bottom. */
function sectionUnits(
  graph: ContainerGraph,
  containerId: string,
  rowId: string,
  options: CollapseContainerOptions
) {
  const container = graph.nodes.find((node) => node.id === containerId);
  if ((container?.data as { collapsed?: unknown } | undefined)?.collapsed !== true) return;
  const isRow = (node: Node) =>
    node.parentId === containerId &&
    !node.hidden &&
    (node.data as { layout?: unknown }).layout === 'row';
  const row = graph.nodes.find((node) => node.id === rowId);
  if (!row || !isRow(row)) return;
  const section = options.sectionOf?.(row);
  const rows = graph.nodes
    .filter((node) => isRow(node) && options.sectionOf?.(node) === section)
    .sort((a, b) => a.position.y - b.position.y || a.position.x - b.position.x);
  const units: Unit[] = [];
  for (const node of rows) {
    const key = options.groupOf?.(node);
    const last = units[units.length - 1];
    if (key !== undefined && last?.key === key) last.ids.push(node.id);
    else units.push({ key, ids: [node.id] });
  }
  const groupIndex = units.findIndex((unit) => unit.ids.includes(rowId));
  const taskIndex = units[groupIndex]?.ids.indexOf(rowId) ?? -1;
  return { section, units, groupIndex, taskIndex };
}

/**
 * What one of StageNode's task menu actions does to a collapsed container's row: move its group
 * up or down, ungroup it, split the row out of its group, join the group above or below, or
 * remove the row or its group. Pure: apply `groups` and `removed` to the host's data, then call
 * `relayoutCollapsedContainer` with `order`. Returns undefined when `rowId` is not a row of that
 * collapsed container, or the action changes nothing there.
 */
export function modifyCollapsedRowGroup(
  graph: ContainerGraph,
  containerId: string,
  rowId: string,
  type: GroupModificationType,
  options: CollapseContainerOptions = {}
): CollapsedRowGroupChange | undefined {
  const found = sectionUnits(graph, containerId, rowId, options);
  if (!found) return undefined;
  const { section, units, groupIndex, taskIndex } = found;
  const before = units.map((unit) => unit.ids);
  const after = getHandlerForModificationType(createGroupModificationHandlers<string>(), type)(
    before,
    groupIndex,
    taskIndex
  );
  if (after === before) return undefined;

  // A group keeps the key most of its rows had; a new group gets one no row holds.
  const keyOf = new Map(units.flatMap((unit) => unit.ids.map((id) => [id, unit.key] as const)));
  const used = new Set<string>();
  // No prototype, so ids like `__proto__` are plain keys.
  const groups: Record<string, string | undefined> = Object.create(null);
  for (const ids of after) {
    let key: string | undefined;
    if (ids.length > 1) {
      const counts = new Map<string, number>();
      for (const id of ids) {
        const old = keyOf.get(id);
        if (old !== undefined && !used.has(old)) counts.set(old, (counts.get(old) ?? 0) + 1);
      }
      key = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
      if (key === undefined) {
        // Hidden children keep their keys too; a new group must not take one.
        const taken = new Set<string | undefined>([
          ...graph.nodes
            .filter((node) => node.parentId === containerId)
            .map((node) => options.groupOf?.(node)),
          ...used,
        ]);
        key = JSON.stringify(['row', ids[0]]);
        for (let n = 1; taken.has(key); n++) key = JSON.stringify(['row', ids[0], n]);
      }
      used.add(key);
    }
    for (const id of ids) groups[id] = key;
  }
  const order = after.flat();
  const kept = new Set(order);
  return {
    ...(section !== undefined && { section }),
    order,
    groups,
    removed: before.flat().filter((id) => !kept.has(id)),
  };
}

/**
 * Menu text for `getCollapsedRowGroupActions`; English when unset. Pass
 * `useCollapsedRowGroupLabels()` for the current locale.
 */
export interface CollapsedRowGroupLabels {
  moveUp: string;
  moveDown: string;
  ungroupParallelTasks: string;
  removeFromParallelGroup: string;
  createParallelGroupWithTaskAbove: string;
  createParallelGroupWithTaskBelow: string;
  addTaskToParallelGroupAbove: string;
  addTaskToParallelGroupBelow: string;
}

const DEFAULT_LABELS: CollapsedRowGroupLabels = {
  moveUp: 'Move up',
  moveDown: 'Move down',
  ungroupParallelTasks: 'Ungroup parallel tasks',
  removeFromParallelGroup: 'Remove from parallel group',
  createParallelGroupWithTaskAbove: 'Create parallel group with task above',
  createParallelGroupWithTaskBelow: 'Create parallel group with task below',
  addTaskToParallelGroupAbove: 'Add task to parallel group above',
  addTaskToParallelGroupBelow: 'Add task to parallel group below',
};

export interface CollapsedRowGroupActionsConfig {
  /** Called with the change an action makes, for the host to apply. */
  onChange: (change: CollapsedRowGroupChange, type: GroupModificationType) => void;
  labels?: Partial<CollapsedRowGroupLabels>;
  /** Leaves out the parallel group actions, as StageNode's `hideParallelOptions`. */
  hideParallelOptions?: boolean;
}

/**
 * StageNode's task menu, as toolbar actions for a collapsed container's row: put them in the
 * row's `toolbarConfig` and its "more" menu lists them. Move up and down are always there,
 * disabled at the ends; then the parallel group actions that apply. Removing stays the host's
 * own delete action. Empty when `rowId` is not a row of that collapsed container.
 */
export function getCollapsedRowGroupActions(
  graph: ContainerGraph,
  containerId: string,
  rowId: string,
  options: CollapseContainerOptions,
  config: CollapsedRowGroupActionsConfig
): ToolbarAction[] {
  const found = sectionUnits(graph, containerId, rowId, options);
  if (!found) return [];
  const { units, groupIndex } = found;
  const labels = { ...DEFAULT_LABELS, ...config.labels };
  const action = (
    id: string,
    label: string,
    icon: string,
    type: GroupModificationType,
    disabled = false
  ): ToolbarAction => ({
    id,
    label,
    icon,
    disabled,
    onAction: () => {
      const change = modifyCollapsedRowGroup(graph, containerId, rowId, type, options);
      if (change) config.onChange(change, type);
    },
  });

  const actions: ToolbarAction[] = [
    action(
      'move-up',
      labels.moveUp,
      'arrow-up',
      GroupModificationType.TASK_GROUP_UP,
      groupIndex === 0
    ),
    action(
      'move-down',
      labels.moveDown,
      'arrow-down',
      GroupModificationType.TASK_GROUP_DOWN,
      groupIndex === units.length - 1
    ),
  ];
  // Without `groupOf`, a group made here could not be read back, so only moves are offered.
  if (config.hideParallelOptions || !options.groupOf) return actions;

  const parallel: ToolbarAction[] = [];
  if ((units[groupIndex]?.ids.length ?? 0) > 1) {
    parallel.push(
      action(
        'ungroup',
        labels.ungroupParallelTasks,
        'ungroup',
        GroupModificationType.UNGROUP_ALL_TASKS
      ),
      action('split', labels.removeFromParallelGroup, 'split', GroupModificationType.SPLIT_GROUP)
    );
  } else {
    const above = units[groupIndex - 1];
    const below = units[groupIndex + 1];
    if (above) {
      parallel.push(
        above.ids.length > 1
          ? action(
              'add-to-group-with-up',
              labels.addTaskToParallelGroupAbove,
              'merge',
              GroupModificationType.MERGE_GROUP_UP
            )
          : action(
              'group-with-up',
              labels.createParallelGroupWithTaskAbove,
              'merge',
              GroupModificationType.MERGE_GROUP_UP
            )
      );
    }
    if (below) {
      parallel.push(
        below.ids.length > 1
          ? action(
              'add-to-group-with-down',
              labels.addTaskToParallelGroupBelow,
              'merge',
              GroupModificationType.MERGE_GROUP_DOWN
            )
          : action(
              'group-with-down',
              labels.createParallelGroupWithTaskBelow,
              'merge',
              GroupModificationType.MERGE_GROUP_DOWN
            )
      );
    }
  }
  return parallel.length > 0 ? [...actions, { id: 'separator' }, ...parallel] : actions;
}
