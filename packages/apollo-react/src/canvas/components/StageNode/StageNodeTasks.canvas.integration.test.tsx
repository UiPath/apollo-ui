import userEvent from '@testing-library/user-event';
import type { Node, NodeChange, NodeProps } from '@uipath/apollo-react/canvas/xyflow/react';
import { ReactFlowProvider, useNodesState } from '@uipath/apollo-react/canvas/xyflow/react';
import { useCallback, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '../../utils/testing';
import { BaseCanvas } from '../BaseCanvas';
import { StageNode } from './StageNode';
import type { StageNodeBaseProps, StageTaskItem } from './StageNode.types';

// The shared setup mocks XYFlow; whether a key reaches the stage depends on the real node wrapper.
vi.unmock('@uipath/apollo-react/canvas/xyflow/react');

// Without layout in happy-dom a keyboard drag never travels, so a test supplies the groups a drop commits.
const dropMock = vi.hoisted(() => ({
  commit: undefined as ((groups: StageTaskItem[][]) => StageTaskItem[][]) | undefined,
  delayMs: 0,
  initial: undefined as StageTaskItem[][] | undefined,
}));
vi.mock('./hooks/useStageTaskDragHandler', async (importOriginal) => {
  const original = await importOriginal<typeof import('./hooks/useStageTaskDragHandler')>();
  return {
    ...original,
    useStageTaskDragHandler: (args: Parameters<typeof original.useStageTaskDragHandler>[0]) => {
      const handler = original.useStageTaskDragHandler(args);
      const { commit, delayMs } = dropMock;
      if (!commit) {
        return handler;
      }
      return {
        ...handler,
        handleDragEnd: () => {
          const committed = commit(args.taskGroups);
          if (delayMs) {
            setTimeout(() => args.onTaskReorder(committed), delayMs);
          } else {
            args.onTaskReorder(committed);
          }
        },
      };
    },
  };
});

type StageFlowNode = Node<StageNodeBaseProps & Record<string, unknown>>;

const onNodesChangeSpy = vi.fn<(changes: NodeChange<StageFlowNode>[]) => void>();

const tasks = [[{ id: 'task-1', label: 'Task 1' }], [{ id: 'task-2', label: 'Task 2' }]];

const parallelTasks = [
  [
    { id: 'task-1', label: 'Task 1' },
    { id: 'task-2', label: 'Task 2' },
    { id: 'task-3', label: 'Task 3' },
  ],
];

const stageWithTasks = (data: Partial<StageNodeBaseProps> = {}): StageFlowNode => ({
  id: 'stage-1',
  type: 'stage',
  position: { x: 0, y: 0 },
  // Without layout in happy-dom the node is never measured, so fixed dimensions make it visible.
  width: 300,
  height: 200,
  data: { stageDetails: { label: 'Stage 1', tasks }, ...data },
});

function TestStageNode({ id, selected, dragging, width, data }: NodeProps<StageFlowNode>) {
  return <StageNode id={id} selected={selected} dragging={dragging} width={width} {...data} />;
}

function ReorderableStageNode(props: NodeProps<StageFlowNode>) {
  const [groups, setGroups] = useState<StageTaskItem[][]>(dropMock.initial ?? parallelTasks);
  return (
    <TestStageNode
      {...props}
      data={{
        ...props.data,
        stageDetails: { label: 'Stage 1', tasks: groups },
        onTaskReorder: setGroups,
        onTaskClick: vi.fn(),
      }}
    />
  );
}

const nodeTypes = { stage: TestStageNode, reorderable: ReorderableStageNode };

function StageCanvas({ node }: { node: StageFlowNode }) {
  const [nodes, , onNodesChange] = useNodesState([node]);
  const handleNodesChange = useCallback(
    (changes: NodeChange<StageFlowNode>[]) => {
      onNodesChangeSpy(changes);
      onNodesChange(changes);
    },
    [onNodesChange]
  );

  return (
    <div style={{ width: 800, height: 600 }}>
      <BaseCanvas
        nodes={nodes}
        edges={[]}
        nodeTypes={nodeTypes}
        mode="design"
        deleteKeyCode="Delete"
        onlyRenderVisibleElements={false}
        onNodesChange={handleNodesChange}
      />
    </div>
  );
}

// The sortable wrapper around a task card: the task's tab stop while the section is reorderable.
const taskRow = (taskId: string) =>
  screen.getByTestId(`stage-task-card-${taskId}`).closest<HTMLElement>('[role="button"]');

// dnd-kit's live region, which announces every keyboard pick-up, move and drop.
const dragAnnouncement = () => document.querySelector('[id^="DndLiveRegion"]')?.textContent ?? '';

const changesOfType = (type: NodeChange['type']) =>
  onNodesChangeSpy.mock.calls.flatMap(([changes]) => changes).filter((c) => c.type === type);

// XYFlow's node key handler selects through `select` changes. Opening a task also selects the
// stage, as a click does, but through a `replace`, so this tells the two apart.
const canvasHandledKey = () => changesOfType('select').length > 0;

const renderStage = (node: StageFlowNode) =>
  render(
    <ReactFlowProvider>
      <StageCanvas node={node} />
    </ReactFlowProvider>
  );

beforeEach(() => {
  onNodesChangeSpy.mockReset();
  dropMock.commit = undefined;
  dropMock.delayMs = 0;
  dropMock.initial = undefined;
});

describe('StageNode task activation in a real canvas', () => {
  it('opens a task on click and hands the click to onTaskClick', async () => {
    const user = userEvent.setup();
    const onTaskClick = vi.fn();
    renderStage(stageWithTasks({ onTaskClick, onTaskReorder: vi.fn() }));

    await user.click(screen.getByTestId('stage-task-card-task-1'));

    expect(onTaskClick).toHaveBeenCalledTimes(1);
    expect(onTaskClick).toHaveBeenCalledWith('task-1', expect.objectContaining({ type: 'click' }));
  });

  it('opens a reorderable task with Enter and keeps focus on it, without the canvas handling the key', async () => {
    const user = userEvent.setup();
    const onTaskClick = vi.fn();
    renderStage(stageWithTasks({ onTaskClick, onTaskReorder: vi.fn() }));
    const row = taskRow('task-1');
    row?.focus();

    await user.keyboard('{Enter}');
    // A held key repeats its keydown, which must not open the task again.
    if (row) fireEvent.keyDown(row, { key: 'Enter', code: 'Enter', repeat: true });

    expect(onTaskClick).toHaveBeenCalledTimes(1);
    expect(onTaskClick).toHaveBeenCalledWith(
      'task-1',
      expect.objectContaining({ type: 'keydown' })
    );
    expect(canvasHandledKey()).toBe(false);
    expect(row).toHaveFocus();
    expect(dragAnnouncement()).toBe('');
    // The row is the tab stop, so the card inside it must not be a second one.
    expect(screen.getByTestId('stage-task-card-task-1')).not.toHaveAttribute('tabindex');
  });

  it('tells screen reader users that Enter opens a task and Space reorders it', () => {
    renderStage(stageWithTasks({ onTaskClick: vi.fn(), onTaskReorder: vi.fn() }));

    expect(taskRow('task-1')).toHaveAccessibleDescription(
      /^Press Enter to open the task\. To reorder it, press Space to pick it up/
    );
  });

  it('picks a task up with Space to reorder it, without opening it or the canvas handling the key', async () => {
    const user = userEvent.setup();
    const onTaskClick = vi.fn();
    renderStage(stageWithTasks({ onTaskClick, onTaskReorder: vi.fn() }));
    const row = taskRow('task-1');
    row?.focus();

    await user.keyboard(' ');
    await waitFor(() => expect(dragAnnouncement()).toMatch(/item task-1/));
    // The same row stays mounted, focused and named while the task is picked up.
    expect(row).toHaveFocus();
    expect(row).toHaveAccessibleName('Task 1');

    await user.keyboard('{Escape}');
    await waitFor(() => expect(dragAnnouncement()).toMatch(/Dragging was cancelled/));
    await waitFor(() => expect(taskRow('task-1')).toHaveFocus());
    expect(onTaskClick).not.toHaveBeenCalled();
    expect(canvasHandledKey()).toBe(false);
  });

  const pickUpAndDrop = async (user: ReturnType<typeof userEvent.setup>, taskId: string) => {
    taskRow(taskId)?.focus();
    await user.keyboard(' ');
    await waitFor(() => expect(dragAnnouncement()).toMatch(new RegExp(`item ${taskId}`)));
    await user.keyboard('{Enter}');
  };

  const rotate = (groups: StageTaskItem[][]) => {
    const [group = [], ...rest] = groups;
    return [[...group.slice(1), ...group.slice(0, 1)], ...rest];
  };

  it('keeps the same focused row when a task is reordered inside a parallel group', async () => {
    const user = userEvent.setup();
    dropMock.commit = rotate;
    renderStage({ ...stageWithTasks(), type: 'reorderable' });
    const row = taskRow('task-1');

    await pickUpAndDrop(user, 'task-1');

    await waitFor(() =>
      expect(screen.getAllByTestId(/^stage-task-card-/)[0]).toHaveAttribute(
        'data-testid',
        'stage-task-card-task-2'
      )
    );
    expect(taskRow('task-1')).toBe(row);
    expect(row).toHaveFocus();
  });

  it('keeps the focused row mounted when the host adds a task to its group', async () => {
    const user = userEvent.setup();
    dropMock.commit = ([group = []]) => [[...group, { id: 'task-4', label: 'Task 4' }]];
    renderStage({ ...stageWithTasks(), type: 'reorderable' });
    const row = taskRow('task-1');

    await pickUpAndDrop(user, 'task-1');

    await waitFor(() => expect(screen.getByTestId('stage-task-card-task-4')).toBeInTheDocument());
    expect(taskRow('task-1')).toBe(row);
    expect(row).toHaveFocus();
  });

  it('keeps focus on a task moved into a parallel group', async () => {
    const user = userEvent.setup();
    dropMock.initial = [[{ id: 'task-1', label: 'Task 1' }], parallelTasks[0]!.slice(1)];
    dropMock.commit = ([, group = []]) => [[...group, { id: 'task-1', label: 'Task 1' }]];
    renderStage({ ...stageWithTasks(), type: 'reorderable' });

    await pickUpAndDrop(user, 'task-1');

    await waitFor(() =>
      expect(screen.getAllByTestId(/^stage-task-card-/)[0]).toHaveAttribute(
        'data-testid',
        'stage-task-card-task-2'
      )
    );
    await waitFor(() => expect(taskRow('task-1')).toHaveFocus());
  });

  it('keeps focus on a task whose reorder the host commits late', async () => {
    const user = userEvent.setup();
    dropMock.commit = rotate;
    dropMock.delayMs = 100;
    renderStage({ ...stageWithTasks(), type: 'reorderable' });

    await pickUpAndDrop(user, 'task-1');

    await waitFor(() =>
      expect(screen.getAllByTestId(/^stage-task-card-/)[0]).toHaveAttribute(
        'data-testid',
        'stage-task-card-task-2'
      )
    );
    await waitFor(() => expect(taskRow('task-1')).toHaveFocus());
  });

  it('keeps pointer drag and pan off tasks that cannot be reordered', () => {
    renderStage(stageWithTasks({ onTaskClick: vi.fn() }));

    expect(screen.getByTestId('sequential-tasks-list-stage-1')).toHaveClass(
      'nodrag',
      'nopan',
      'nokey'
    );
  });

  it('drops a picked-up task with Enter instead of opening it', async () => {
    const user = userEvent.setup();
    const onTaskClick = vi.fn();
    renderStage(stageWithTasks({ onTaskClick, onTaskReorder: vi.fn() }));
    taskRow('task-1')?.focus();

    await user.keyboard(' ');
    await waitFor(() => expect(dragAnnouncement()).toMatch(/item task-1/));

    await user.keyboard('{Enter}');
    await waitFor(() => expect(dragAnnouncement()).toMatch(/task-1 was dropped/));
    expect(onTaskClick).not.toHaveBeenCalled();
    expect(taskRow('task-1')).toHaveFocus();
  });

  it('leaves Space on the task menu button to the menu', async () => {
    const user = userEvent.setup();
    renderStage(
      stageWithTasks({
        onTaskClick: vi.fn(),
        onTaskReorder: vi.fn(),
        onTaskGroupModification: vi.fn(),
      })
    );
    screen.getByTestId('stage-task-menu-task-1').focus();

    await user.keyboard(' ');

    expect(await screen.findByRole('menu')).toBeInTheDocument();
    expect(dragAnnouncement()).toBe('');
    expect(canvasHandledKey()).toBe(false);
  });

  it('opens a read-only task from its label button, which no other control contains', async () => {
    const user = userEvent.setup();
    const onTaskClick = vi.fn();
    renderStage(
      stageWithTasks({
        onTaskClick,
        onTaskReorder: vi.fn(),
        onTaskBreakpointToggle: vi.fn(),
        stageDetails: { label: 'Stage 1', tasks, isReadOnly: true },
      })
    );
    const open = screen.getByRole('button', { name: 'Task 1' });
    expect(screen.getByTestId('stage-task-card-task-1')).not.toHaveAttribute('role');
    expect(open.parentElement?.closest('button, [role="button"]')).toBeNull();
    open.focus();

    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(onTaskClick).toHaveBeenCalledTimes(2);
    expect(onTaskClick).toHaveBeenNthCalledWith(
      1,
      'task-1',
      expect.objectContaining({ type: 'keydown', key: 'Enter' })
    );
    expect(canvasHandledKey()).toBe(false);
  });

  it.each<StageTaskItem>([
    { id: 'sequential', label: 'Sequential task', taskGroupType: 'sequential' },
    { id: 'adhoc', label: 'Manually triggered task', taskGroupType: 'adhoc' },
    { id: 'event-driven', label: 'Event-driven task', taskGroupType: 'event-driven' },
  ])('sets up the Stop icon and spinner for whole-card hover on $label', (task) => {
    renderStage(
      stageWithTasks({
        stageDetails: { label: 'Stage 1', tasks: [[task]], isReadOnly: true },
        execution: {
          stageStatus: { status: 'InProgress' },
          taskStatus: {
            [task.id]: {
              status: 'InProgress',
              statusAction: { label: 'Stop task', icon: <span>Stop icon</span>, onClick: vi.fn() },
            },
          },
        },
      })
    );

    const card = screen.getByTestId(`stage-task-card-${task.id}`);
    const action = within(card).getByRole('button', { name: 'Stop task' });
    const spinner = within(action).getByRole('status', { hidden: true });
    const stopIcon = within(action).getByText('Stop icon');

    expect(card).toHaveClass('group/stage-task');
    expect(spinner.parentElement).not.toHaveClass('hidden');
    expect(spinner.parentElement).toHaveClass('group-hover/stage-task:hidden');
    expect(stopIcon.parentElement).toHaveClass('hidden', 'group-hover/stage-task:flex');
  });

  it.each<StageTaskItem>([
    { id: 'sequential', label: 'Sequential task', taskGroupType: 'sequential' },
    { id: 'adhoc', label: 'Manually triggered task', taskGroupType: 'adhoc' },
    { id: 'event-driven', label: 'Event-driven task', taskGroupType: 'event-driven' },
  ])('turns the red hover border of $label on for a destructive action only', (task) => {
    const renderWithAction = (destructive: boolean | undefined) =>
      renderStage(
        stageWithTasks({
          stageDetails: { label: 'Stage 1', tasks: [[task]], isReadOnly: true },
          execution: {
            stageStatus: { status: 'InProgress' },
            taskStatus: {
              [task.id]: {
                status: 'Failed',
                statusAction: {
                  label: 'Re-run task',
                  icon: <span>Action icon</span>,
                  onClick: vi.fn(),
                  destructive,
                },
              },
            },
          },
        })
      );

    // Happy-dom resolves no Tailwind rules, so the contract is the pair the CSS selector reads: the
    // card's hover border keys on a destructive action inside it, and the action says which kind it is.
    const { unmount } = renderWithAction(undefined);
    const card = screen.getByTestId(`stage-task-card-${task.id}`);
    expect(card.className).toContain('hover:has-data-[status-action=destructive]:border-');
    expect(within(card).getByRole('button', { name: 'Re-run task' })).toHaveAttribute(
      'data-status-action',
      'destructive'
    );
    unmount();

    renderWithAction(false);
    expect(
      within(screen.getByTestId(`stage-task-card-${task.id}`)).getByRole('button', {
        name: 'Re-run task',
      })
    ).toHaveAttribute('data-status-action', 'default');
  });

  it('keeps arrow keys and Delete on a task from moving or removing the stage', async () => {
    const user = userEvent.setup();
    renderStage(stageWithTasks({ onTaskClick: vi.fn(), onTaskReorder: vi.fn() }));
    taskRow('task-1')?.focus();
    // Opening the task selects the stage, which is when the node's own keys would apply.
    await user.keyboard('{Enter}');

    await user.keyboard('{ArrowDown}{ArrowRight}{Delete}');

    expect(changesOfType('position')).toEqual([]);
    expect(changesOfType('remove')).toEqual([]);
  });

  it('keeps arrow keys in an open task menu from moving the stage', async () => {
    const user = userEvent.setup();
    renderStage(
      stageWithTasks({
        onTaskClick: vi.fn(),
        onTaskReorder: vi.fn(),
        onTaskGroupModification: vi.fn(),
      })
    );
    taskRow('task-1')?.focus();
    await user.keyboard('{Enter}');
    screen.getByTestId('stage-task-menu-task-1').focus();
    await user.keyboard(' ');
    await screen.findByRole('menu');

    await user.keyboard('{ArrowDown}{ArrowDown}');

    expect(changesOfType('position')).toEqual([]);
  });

  it('leaves a read-only task out of the tab order when the host does not open tasks', () => {
    renderStage(stageWithTasks({ stageDetails: { label: 'Stage 1', tasks, isReadOnly: true } }));

    expect(screen.queryByRole('button', { name: 'Task 1' })).not.toBeInTheDocument();
    expect(screen.getByTestId('stage-task-label-task-1').tagName).toBe('SPAN');
  });
});
