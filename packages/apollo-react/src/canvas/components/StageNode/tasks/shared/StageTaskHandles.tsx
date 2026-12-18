import { Handle, Position, useNodeId, useStore } from '@uipath/apollo-react/canvas/xyflow/react';
import { createContext, memo, useContext } from 'react';
import { selectIsConnecting } from '../../../../utils/NodeUtils';
import { useConnectedHandles } from '../../../BaseCanvas/ConnectedHandlesContext';

/** Id of a task's own handle on its stage: `<taskId>:input` (left, target) or `<taskId>:output` (right, source). */
export function getStageTaskHandleId(taskId: string, side: 'input' | 'output'): string {
  return `${taskId}:${side}`;
}

/** `enabled`: the stage draws a handle on each side of every task. `connectable`: off on read-only stages. */
export const StageTaskHandlesContext = createContext({ enabled: false, connectable: true });

const HANDLE_CLASS =
  '!size-2 !min-w-0 !min-h-0 !rounded-full !border !border-border !bg-surface transition-opacity';

/**
 * A target handle on the task's left wall and a source handle on its right wall, so edges can
 * start or end at the task itself. Shown while the task is hovered, while a connection is being
 * drawn, or once the handle has an edge. Renders nothing unless the stage turns task handles on.
 */
function StageTaskHandlesComponent({ taskId }: { taskId: string }) {
  // Checked first so a task drawn outside a canvas never reaches the canvas store.
  const { enabled, connectable } = useContext(StageTaskHandlesContext);
  return enabled ? <TaskHandlePair taskId={taskId} connectable={connectable} /> : null;
}

function TaskHandlePair({ taskId, connectable }: { taskId: string; connectable: boolean }) {
  const nodeId = useNodeId() ?? '';
  const isConnecting = useStore(selectIsConnecting);
  const connected = useConnectedHandles(nodeId);

  const inputId = getStageTaskHandleId(taskId, 'input');
  const outputId = getStageTaskHandleId(taskId, 'output');
  const visibility = (handleId: string) => {
    if (!connectable) return 'opacity-0 !pointer-events-none';
    return isConnecting || connected.has(handleId)
      ? 'opacity-100'
      : 'opacity-0 !pointer-events-none group-hover/task:opacity-100 group-hover/task:!pointer-events-auto';
  };

  return (
    <>
      <Handle
        type="target"
        position={Position.Left}
        id={inputId}
        isConnectable={connectable}
        data-testid={`stage-task-handle-${inputId}`}
        className={`${HANDLE_CLASS} ${visibility(inputId)}`}
      />
      <Handle
        type="source"
        position={Position.Right}
        id={outputId}
        isConnectable={connectable}
        data-testid={`stage-task-handle-${outputId}`}
        className={`${HANDLE_CLASS} ${visibility(outputId)}`}
      />
    </>
  );
}

export const StageTaskHandles = memo(StageTaskHandlesComponent);
