import { useMemo } from 'react';
import { type BpmnNodeData, useBpmnActions } from './bpmn.model';

/** The node's toolbar, as the host's `nodeToolbar` builds it; none without one. */
export function useBpmnToolbar(id: string, type: string, data: BpmnNodeData) {
  const { nodeToolbar } = useBpmnActions();
  return useMemo(() => nodeToolbar?.({ id, type, data }), [nodeToolbar, id, type, data]);
}
