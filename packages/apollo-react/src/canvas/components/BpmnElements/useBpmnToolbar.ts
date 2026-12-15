import { useMemo } from 'react';
import type { ToolbarAction } from '../Toolbar/shared/toolbar.types';
import { type BpmnNodeData, useBpmnActions } from './bpmn.model';

/**
 * Builds the node's toolbar with the host's `nodeToolbar`, when the shell asks: once the toolbar
 * can first show, so the nodes nobody touches never build one. None without `nodeToolbar`.
 */
export function useBpmnToolbar(
  id: string,
  type: string,
  data: BpmnNodeData
): (() => ToolbarAction[]) | undefined {
  const { nodeToolbar } = useBpmnActions();
  return useMemo(
    () => nodeToolbar && (() => nodeToolbar({ id, type, data })),
    [nodeToolbar, id, type, data]
  );
}
