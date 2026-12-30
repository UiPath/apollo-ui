import userEvent from '@testing-library/user-event';
import type { Node, NodeChange, NodeProps } from '@uipath/apollo-react/canvas/xyflow/react';
import { ReactFlowProvider, useNodesState } from '@uipath/apollo-react/canvas/xyflow/react';
import { useCallback } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '../../utils/testing';
import { BaseCanvas } from '../BaseCanvas';
import { StageNode } from './StageNode';
import { StageHeaderChipType, type StageNodeBaseProps } from './StageNode.types';

// The shared setup mocks XYFlow and the tooltip; the pill's contract depends on the real node wrapper.
vi.unmock('@uipath/apollo-react/canvas/xyflow/react');
vi.unmock('@uipath/apollo-wind/components/ui/tooltip');

type StageFlowNode = Node<StageNodeBaseProps & Record<string, unknown>>;

const onNodesChangeSpy = vi.fn<(changes: NodeChange<StageFlowNode>[]) => void>();

const stageNode: StageFlowNode = {
  id: 'stage-1',
  type: 'stage',
  position: { x: 0, y: 0 },
  // Without layout in happy-dom the node is never measured, so fixed dimensions make it visible.
  width: 300,
  height: 200,
  data: {
    stageDetails: {
      label: 'Stage 1',
      tasks: [],
      headerChips: [
        { type: StageHeaderChipType.Optional, tooltip: 'Not required for case completion' },
      ],
    },
  },
};

function TestStageNode({ id, selected, dragging, width, data }: NodeProps<StageFlowNode>) {
  return <StageNode id={id} selected={selected} dragging={dragging} width={width} {...data} />;
}

const nodeTypes = { stage: TestStageNode };

function StageCanvas({ node = stageNode }: { node?: StageFlowNode }) {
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

const mouseEvent = (type: string) =>
  new MouseEvent(type, { bubbles: true, cancelable: true, view: window });

const changesOfType = (type: NodeChange['type']) =>
  onNodesChangeSpy.mock.calls.flatMap(([changes]) => changes).filter((c) => c.type === type);

beforeEach(() => {
  onNodesChangeSpy.mockReset();
});

describe('StageNode icon tooltips in a real canvas', () => {
  it.each([
    ['icon chip', 'stage-completion-chip-stage-1'],
    ['status button', 'stage-status-stage-1'],
  ])('Escape on the %s closes its tooltip and keeps the stage selected', async (_, testId) => {
    const user = userEvent.setup();
    const node: StageFlowNode = {
      ...stageNode,
      selected: true,
      data: {
        stageDetails: {
          label: 'Stage 1',
          tasks: [],
          headerChips: [{ type: StageHeaderChipType.Completion, tooltip: 'Completion rules' }],
        },
        execution: { stageStatus: { status: 'Completed' }, taskStatus: {} },
      },
    };
    render(
      <ReactFlowProvider>
        <StageCanvas node={node} />
      </ReactFlowProvider>
    );

    screen.getByTestId(testId).focus();
    expect(await screen.findByRole('tooltip')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(changesOfType('select')).not.toContainEqual({
      id: 'stage-1',
      type: 'select',
      selected: false,
    });
  });

  it('Escape on the exact-duration tooltip closes it and keeps the stage selected', async () => {
    const user = userEvent.setup();
    const node: StageFlowNode = {
      ...stageNode,
      selected: true,
      data: {
        stageDetails: { label: 'Stage 1', tasks: [] },
        execution: {
          stageStatus: { status: 'Completed', durationMs: 93_784_000 },
          taskStatus: {},
        },
      },
    };
    const { container } = render(
      <ReactFlowProvider>
        <StageCanvas node={node} />
      </ReactFlowProvider>
    );

    container.querySelector<HTMLElement>('.react-flow__node[data-id="stage-1"]')?.focus();
    await user.hover(screen.getByTestId('stage-duration-stage-1'));
    expect(await screen.findByRole('tooltip')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(changesOfType('select')).not.toContainEqual({
      id: 'stage-1',
      type: 'select',
      selected: false,
    });
  });
});

describe('StageNode status pill tooltip in a real canvas', () => {
  it('is the next tab stop after the stage node', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ReactFlowProvider>
        <StageCanvas />
      </ReactFlowProvider>
    );
    const nodeWrapper = container.querySelector<HTMLElement>(
      '.react-flow__node[data-id="stage-1"]'
    );
    nodeWrapper?.focus();
    expect(nodeWrapper).toHaveFocus();

    await user.tab();
    expect(screen.getByRole('img', { name: 'Optional' })).toHaveFocus();
  });

  it('selects the stage on click and keeps its keyboard handling while the pill has focus', async () => {
    const user = userEvent.setup();
    render(
      <ReactFlowProvider>
        <StageCanvas />
      </ReactFlowProvider>
    );
    const pill = screen.getByRole('img', { name: 'Optional' });

    // d3-drag needs event.view, which user-event leaves unset; an un-prevented mousedown lets the browser focus the pill.
    expect(fireEvent(pill, mouseEvent('mousedown'))).toBe(true);
    fireEvent(window, mouseEvent('mouseup'));
    fireEvent(pill, mouseEvent('click'));
    expect(changesOfType('select')).toContainEqual({
      id: 'stage-1',
      type: 'select',
      selected: true,
    });

    pill.focus();
    await user.keyboard('{Escape}');
    expect(changesOfType('select')).not.toContainEqual({
      id: 'stage-1',
      type: 'select',
      selected: false,
    });

    await user.keyboard('{ArrowRight}');
    expect(changesOfType('position').length).toBeGreaterThan(0);

    await user.keyboard('{Delete}');
    expect(changesOfType('remove')).toContainEqual({ id: 'stage-1', type: 'remove' });
  });
});

describe('StageNode alert badge tooltip', () => {
  it('opens the full label from the keyboard', async () => {
    render(
      <ReactFlowProvider>
        <StageNode
          id="stage-1"
          stageDetails={{ label: 'Stage 1', tasks: [] }}
          execution={{
            stageStatus: { status: 'InProgress', slaAlert: 'breached', actionRequired: true },
            taskStatus: {},
          }}
        />
      </ReactFlowProvider>
    );

    screen.getByTestId('stage-alert-stage-1').focus();

    expect(await screen.findByRole('tooltip')).toHaveTextContent('SLA breached · Action required');
  });
});
