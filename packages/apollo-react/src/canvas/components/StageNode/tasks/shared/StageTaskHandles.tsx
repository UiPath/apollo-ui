import { Handle, Position, useNodeId, useStore } from '@uipath/apollo-react/canvas/xyflow/react';
import { createContext, memo, useContext } from 'react';
import { selectIsConnecting } from '../../../../utils/NodeUtils';
import { useConnectedHandles } from '../../../BaseCanvas/ConnectedHandlesContext';

/** Id of a task's own source handle on its stage: `<taskId>:output`. */
export function getStageTaskHandleId(taskId: string): string {
  return `${taskId}:output`;
}

/** `enabled`: the stage draws a source handle on every task. `connectable`: off on read-only stages. */
export const StageTaskHandlesContext = createContext({ enabled: false, connectable: true });

const HANDLE_CLASS =
  'size-2! min-w-0! min-h-0! rounded-full! border! border-border! bg-surface! transition-opacity';

/**
 * A source handle on the task's right wall, so edges can start at the task itself. Edges never end
 * at a task on a collapsed stage. Shown while the task is hovered, while a connection is being
 * drawn, or once the handle has an edge. Renders nothing unless the stage turns task handles on.
 */
function StageTaskHandlesComponent({ taskId }: { taskId: string }) {
  // Checked first so a task drawn outside a canvas never reaches the canvas store.
  const { enabled, connectable } = useContext(StageTaskHandlesContext);
  return enabled ? <TaskSourceHandle taskId={taskId} connectable={connectable} /> : null;
}

function TaskSourceHandle({ taskId, connectable }: { taskId: string; connectable: boolean }) {
  const nodeId = useNodeId() ?? '';
  const isConnecting = useStore(selectIsConnecting);
  const connected = useConnectedHandles(nodeId);

  const handleId = getStageTaskHandleId(taskId);
  let visibility = 'opacity-0 pointer-events-none!';
  if (connectable) {
    visibility =
      isConnecting || connected.has(handleId)
        ? 'opacity-100'
        : 'opacity-0 pointer-events-none! group-hover/task:opacity-100 group-hover/task:pointer-events-auto!';
  }

  return (
    <Handle
      type="source"
      position={Position.Right}
      id={handleId}
      isConnectable={connectable}
      data-testid={`stage-task-handle-${handleId}`}
      className={`${HANDLE_CLASS} ${visibility}`}
    />
  );
}

export const StageTaskHandles = memo(StageTaskHandlesComponent);
