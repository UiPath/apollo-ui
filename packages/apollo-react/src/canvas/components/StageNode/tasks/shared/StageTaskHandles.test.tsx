import { ReactFlowProvider } from '@uipath/apollo-react/canvas/xyflow/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '../../../../utils/testing';
import { StageNode } from '../../StageNode';
import type { StageNodeProps } from '../../StageNode.types';
import { getStageTaskHandleId } from './StageTaskHandles';

const { mockState } = vi.hoisted(() => ({
  mockState: { isConnecting: false, connectedHandleIds: new Set<string>() },
}));

vi.mock('../../../BaseCanvas/ConnectedHandlesContext', () => ({
  useConnectedHandles: () => mockState.connectedHandleIds,
}));

vi.mock('@uipath/apollo-react/canvas/xyflow/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@uipath/apollo-react/canvas/xyflow/react')>()),
  // A real Handle needs a node rendered by React Flow; this one shows what the stage passes it.
  Handle: ({ id, type, position, className, isConnectable, ...rest }: Record<string, string>) => (
    <div
      data-testid={rest['data-testid']}
      data-handleid={id}
      data-connectable={String(isConnectable)}
      className={`${type} react-flow__handle-${position} ${className}`}
    />
  ),
  useNodeId: () => 'stage-1',
  useStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      transform: [0, 0, 1],
      connection: { inProgress: mockState.isConnecting },
      connectionClickStartHandle: null,
    }),
}));

const props = {
  dragging: false,
  selected: false,
  id: 'stage-1',
  width: 300,
  stageDetails: {
    label: 'Review',
    tasks: [
      [{ id: 'task-a', label: 'Check coverage' }],
      [{ id: 'task-b', label: 'Approve claim' }],
    ],
  },
} as StageNodeProps;

const renderStage = (extra: Partial<StageNodeProps> = {}) =>
  render(
    <ReactFlowProvider>
      <StageNode {...props} {...extra} />
    </ReactFlowProvider>
  );

const taskHandle = (taskId: string, side: 'input' | 'output') =>
  screen.queryByTestId(`stage-task-handle-${getStageTaskHandleId(taskId, side)}`);

describe('StageNode task handles', () => {
  beforeEach(() => {
    mockState.isConnecting = false;
    mockState.connectedHandleIds = new Set();
  });

  it('draws no task handles by default', () => {
    renderStage();
    expect(taskHandle('task-a', 'input')).not.toBeInTheDocument();
  });

  it('draws a target on the left and a source on the right of every task', () => {
    renderStage({ taskHandles: true });
    for (const taskId of ['task-a', 'task-b']) {
      expect(taskHandle(taskId, 'input')).toHaveClass('target', 'react-flow__handle-left');
      expect(taskHandle(taskId, 'output')).toHaveClass('source', 'react-flow__handle-right');
      expect(taskHandle(taskId, 'input')).toHaveAttribute('data-handleid', `${taskId}:input`);
    }
  });

  it('shows a handle only on hover until it is connected or a connection is drawn', () => {
    mockState.connectedHandleIds = new Set(['task-a:input']);
    renderStage({ taskHandles: true });
    expect(taskHandle('task-a', 'input')).toHaveClass('opacity-100');
    expect(taskHandle('task-a', 'output')).toHaveClass('opacity-0', '!pointer-events-none');
    expect(taskHandle('task-a', 'input')).not.toHaveClass('!pointer-events-none');
  });

  it('shows every task handle while a connection is drawn', () => {
    mockState.isConnecting = true;
    renderStage({ taskHandles: true });
    expect(taskHandle('task-b', 'output')).toHaveClass('opacity-100');
  });

  it('keeps task handles on a read-only stage but makes them unconnectable', () => {
    mockState.connectedHandleIds = new Set(['task-a:input']);
    renderStage({ taskHandles: true, stageDetails: { ...props.stageDetails, isReadOnly: true } });
    expect(taskHandle('task-a', 'input')).toHaveAttribute('data-connectable', 'false');
    expect(taskHandle('task-a', 'input')).toHaveClass('opacity-0', '!pointer-events-none');
  });
});
