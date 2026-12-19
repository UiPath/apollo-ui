import { ReactFlowProvider } from '@uipath/apollo-react/canvas/xyflow/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '../../../../utils/testing';
import { BaseCanvasModeProvider } from '../../../BaseCanvas/BaseCanvasModeProvider';
import { StageNode } from '../../StageNode';
import type { StageNodeProps } from '../../StageNode.types';
import { getStageTaskHandleId } from './StageTaskHandles';

const { mockState } = vi.hoisted(() => ({
  mockState: {
    isConnecting: false,
    connectedHandleIds: new Set<string>(),
    nodesConnectable: true,
    nodeConnectable: undefined as boolean | undefined,
    updateNodeInternals: vi.fn(),
  },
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
  useUpdateNodeInternals: () => mockState.updateNodeInternals,
  useStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      transform: [0, 0, 1],
      nodesConnectable: mockState.nodesConnectable,
      nodeLookup: new Map([['stage-1', { connectable: mockState.nodeConnectable }]]),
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

const taskHandle = (taskId: string) =>
  screen.queryByTestId(`stage-task-handle-${getStageTaskHandleId(taskId)}`);

describe('StageNode task handles', () => {
  beforeEach(() => {
    mockState.isConnecting = false;
    mockState.connectedHandleIds = new Set();
    mockState.nodesConnectable = true;
    mockState.nodeConnectable = undefined;
    mockState.updateNodeInternals.mockClear();
  });

  it('draws no task handles by default', () => {
    renderStage();
    expect(taskHandle('task-a')).not.toBeInTheDocument();
  });

  it('draws only a source on the right of every task, never a target', () => {
    const { container } = renderStage({ taskSourceHandles: true });
    for (const taskId of ['task-a', 'task-b']) {
      expect(taskHandle(taskId)).toHaveClass('source', 'react-flow__handle-right');
      expect(taskHandle(taskId)).toHaveAttribute('data-handleid', `${taskId}:output`);
    }
    expect(container.querySelector('[data-handleid$=":input"]')).toBeNull();
  });

  it('shows a handle only on hover until it is connected', () => {
    mockState.connectedHandleIds = new Set(['task-a:output']);
    renderStage({ taskSourceHandles: true });
    expect(taskHandle('task-a')).toHaveClass('opacity-100');
    expect(taskHandle('task-a')).not.toHaveClass('pointer-events-none!');
    expect(taskHandle('task-b')).toHaveClass('opacity-0', 'pointer-events-none!');
  });

  it('shows every task handle while a connection is drawn', () => {
    mockState.isConnecting = true;
    renderStage({ taskSourceHandles: true });
    expect(taskHandle('task-b')).toHaveClass('opacity-100');
  });

  it('keeps task handles on a read-only stage but makes them unconnectable', () => {
    mockState.connectedHandleIds = new Set(['task-a:output']);
    renderStage({
      taskSourceHandles: true,
      stageDetails: { ...props.stageDetails, isReadOnly: true },
    });
    expect(taskHandle('task-a')).toHaveAttribute('data-connectable', 'false');
    expect(taskHandle('task-a')).toHaveClass('opacity-0', 'pointer-events-none!');
  });

  it.each([
    'canvas',
    'node',
  ] as const)('keeps task handles unconnectable when the %s disables connections', (scope) => {
    if (scope === 'canvas') mockState.nodesConnectable = false;
    else mockState.nodeConnectable = false;
    renderStage({ taskSourceHandles: true });
    expect(taskHandle('task-a')).toHaveAttribute('data-connectable', 'false');
  });

  it('draws no task handles on an exception stage', () => {
    renderStage({
      taskSourceHandles: true,
      stageDetails: { ...props.stageDetails, isException: true },
    });
    expect(taskHandle('task-a')).not.toBeInTheDocument();
  });

  it('keeps unconnectable anchors on the stage when the Tasks section is collapsed', () => {
    renderStage({
      taskSourceHandles: true,
      stageDetails: {
        ...props.stageDetails,
        sectionStates: { tasks: { isCollapsed: true, onCollapsedToggle: vi.fn() } },
      },
    });
    expect(screen.queryByTestId('stage-task-card-task-a')).not.toBeInTheDocument();
    expect(taskHandle('task-a')).toHaveAttribute('data-connectable', 'false');
    expect(taskHandle('task-b')).toHaveAttribute('data-connectable', 'false');
  });

  it('keeps clicks and pointer-downs on the handle from reaching the task row', () => {
    const onTaskClick = vi.fn();
    const onPointerDown = vi.fn();
    render(
      <div onPointerDown={onPointerDown}>
        <ReactFlowProvider>
          <StageNode {...props} taskSourceHandles onTaskClick={onTaskClick} />
        </ReactFlowProvider>
      </div>
    );
    const handle = taskHandle('task-a')!;
    fireEvent.click(handle);
    fireEvent.pointerDown(handle);
    expect(onTaskClick).not.toHaveBeenCalled();
    expect(onPointerDown).not.toHaveBeenCalled();
  });

  it.each([
    'view',
    'readonly',
  ] as const)('keeps task handles mounted but unconnectable in %s canvas mode', (mode) => {
    render(
      <ReactFlowProvider>
        <BaseCanvasModeProvider mode={mode}>
          <StageNode {...props} taskSourceHandles />
        </BaseCanvasModeProvider>
      </ReactFlowProvider>
    );
    expect(taskHandle('task-a')).toHaveAttribute('data-connectable', 'false');
  });

  it.each([
    ['taskGroupType', { taskGroupType: 'event-driven' as const }],
    ['isAdhoc', { isAdhoc: true }],
  ])('re-measures task handles when a task changes %s', (_field, change) => {
    const stage = (tasks: typeof props.stageDetails.tasks) => (
      <ReactFlowProvider>
        <StageNode {...props} taskSourceHandles stageDetails={{ ...props.stageDetails, tasks }} />
      </ReactFlowProvider>
    );
    const { rerender } = render(stage(props.stageDetails.tasks));
    mockState.updateNodeInternals.mockClear();
    rerender(
      stage(
        props.stageDetails.tasks.map((group) =>
          group.map((t) => (t.id === 'task-a' ? { ...t, ...change } : t))
        )
      )
    );
    expect(mockState.updateNodeInternals).toHaveBeenCalledWith('stage-1');
  });
});
