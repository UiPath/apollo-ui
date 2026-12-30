import { useMemo } from 'react';
import { useSafeLingui } from '../../../i18n';
import type { CollapsedRowGroupLabels } from './ContainerNode.collapseGroups';

/**
 * The menu text for `getCollapsedRowGroupActions` in the current locale. It shares StageNode's
 * messages, so both menus read and translate the same.
 */
export function useCollapsedRowGroupLabels(): CollapsedRowGroupLabels {
  const { _ } = useSafeLingui();
  return useMemo(
    () => ({
      moveUp: _({ id: 'stage-node.move-up', message: 'Move up' }),
      moveDown: _({ id: 'stage-node.move-down', message: 'Move down' }),
      ungroupParallelTasks: _({
        id: 'stage-node.ungroup-parallel-tasks',
        message: 'Ungroup parallel tasks',
      }),
      removeFromParallelGroup: _({
        id: 'stage-node.remove-from-parallel-group',
        message: 'Remove from parallel group',
      }),
      createParallelGroupWithTaskAbove: _({
        id: 'stage-node.create-parallel-group-with-task-above',
        message: 'Create parallel group with task above',
      }),
      createParallelGroupWithTaskBelow: _({
        id: 'stage-node.create-parallel-group-with-task-below',
        message: 'Create parallel group with task below',
      }),
      addTaskToParallelGroupAbove: _({
        id: 'stage-node.add-task-to-parallel-group-above',
        message: 'Add task to parallel group above',
      }),
      addTaskToParallelGroupBelow: _({
        id: 'stage-node.add-task-to-parallel-group-below',
        message: 'Add task to parallel group below',
      }),
    }),
    [_]
  );
}
