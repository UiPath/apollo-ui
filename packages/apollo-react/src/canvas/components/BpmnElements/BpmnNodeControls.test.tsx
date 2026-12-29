import { Position, ReactFlow } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '../../utils/testing';
import {
  type BpmnActions,
  BpmnActionsProvider,
  type BpmnNode,
  BpmnOverlayProvider,
  bpmnHandleId,
  bpmnNodeTypes,
} from '.';

// The shared setup mocks XYFlow; these components are checked against the real one.
vi.unmock('@uipath/apollo-react/canvas/xyflow/react');

const actions = {
  addAfter: vi.fn(),
  rename: vi.fn(),
  setWaypoints: vi.fn(),
  nodeToolbar: () => [{ id: 'delete', icon: 'play', label: 'Delete', onAction: vi.fn() }],
} satisfies BpmnActions;

const element = (id: string, type: string, rest: Partial<BpmnNode> = {}): BpmnNode => ({
  id,
  type,
  position: { x: 0, y: 0 },
  width: 100,
  height: 80,
  data: { label: id },
  ...rest,
});

const tree = (nodes: BpmnNode[], lifted: boolean, host: BpmnActions = actions) => (
  <div style={{ width: 800, height: 600 }}>
    <BpmnOverlayProvider value={lifted ? { zIndex: 2000 } : null}>
      <BpmnActionsProvider value={host}>
        <ReactFlow nodes={nodes} nodeTypes={bpmnNodeTypes} />
      </BpmnActionsProvider>
    </BpmnOverlayProvider>
  </div>
);
const renderCanvas = (
  nodes: BpmnNode[],
  { lifted = false, host = actions }: { lifted?: boolean; host?: BpmnActions } = {}
) => {
  const { rerender } = render(tree(nodes, lifted, host));
  return { rerender: (next: BpmnNode[]) => rerender(tree(next, lifted, host)) };
};

const inNode = (id: string, selector: string) =>
  document.querySelector(`.react-flow__node[data-id="${id}"] ${selector}`) as HTMLElement;
const notch = (id: string) =>
  document.querySelector(`[data-handle-visuals="${bpmnHandleId(id, 'source', Position.Right)}"]`);

/** The toolbar goes once it has faded out. */
const expectControls = async (id: string, shown: boolean) => {
  await waitFor(() => expect(screen.queryAllByTestId('node-toolbar')).toHaveLength(shown ? 1 : 0));
  expect(screen.queryAllByRole('button', { name: 'Add node' })).toHaveLength(shown ? 3 : 0);
  expect(notch(id)).toHaveClass(shown ? 'opacity-100' : 'opacity-0');
};

const LAYERS = [
  ['in the node', false],
  ['in the overlay', true],
] as const;

describe('BPMN node controls', () => {
  it.each(
    LAYERS.flatMap(([layer, lifted]) =>
      ['bpmn:UserTask', 'bpmn:IntermediateCatchEvent'].map((type) => [type, layer, lifted] as const)
    )
  )('hide while the label of a %s is edited, %s, with its handles kept', async (type, _, lifted) => {
    renderCanvas([element('node', type, { selected: true })], { lifted });
    await expectControls('node', true);

    fireEvent.doubleClick(inNode('node', '[data-node-part="label"] > div'));
    await expectControls('node', false);
    expect(screen.getByLabelText('Edit label')).toHaveFocus();
    expect(document.querySelectorAll('.react-flow__handle')).toHaveLength(8);

    fireEvent.keyDown(screen.getByLabelText('Edit label'), { key: 'Escape' });
    await expectControls('node', true);
  });

  it('hide the View button of a collapsed sub-process while its label is edited', () => {
    renderCanvas([element('sub', 'bpmn:SubProcess', { selected: true })], {
      host: { ...actions, view: vi.fn() },
    });
    expect(screen.getByTestId('drill-down-button-sub')).toBeInTheDocument();

    fireEvent.doubleClick(inNode('sub', '[data-node-part="label"] > div'));
    expect(screen.getByLabelText('Edit label')).toHaveFocus();
    expect(screen.queryByTestId('drill-down-button-sub')).toBeNull();

    fireEvent.keyDown(screen.getByLabelText('Edit label'), { key: 'Escape' });
    expect(screen.getByTestId('drill-down-button-sub')).toBeInTheDocument();
  });

  const dragged = (dragging: boolean) =>
    // Any node's drag counts, not only a BPMN element's.
    element('dragged', 'default', { position: { x: 0, y: 300 }, dragging });

  it.each(
    LAYERS
  )('stay hidden on an element another passes over, %s, until the drag ends', async (_, lifted) => {
    const over = element('over', 'bpmn:UserTask');
    const { rerender } = renderCanvas([over, dragged(true)], { lifted });
    fireEvent.mouseEnter(inNode('over', '.group\\/bpmn-node'));
    await expectControls('over', false);

    rerender([over, dragged(false)]);
    await expectControls('over', true);
  });

  it('hide on an element that stays selected while another is dragged', async () => {
    const over = element('over', 'bpmn:UserTask', { selected: true });
    const { rerender } = renderCanvas([over, dragged(false)]);
    await expectControls('over', true);

    rerender([over, dragged(true)]);
    await expectControls('over', false);
  });

  it('hide a pinned action on an element left alone while another is dragged', async () => {
    const pinned = { id: 'pin', icon: 'play', label: 'Pin', isPinned: true, onAction: vi.fn() };
    const host = { ...actions, nodeToolbar: () => [pinned] };
    const idle = element('idle', 'bpmn:UserTask');
    const { rerender } = renderCanvas([idle, dragged(false)], { host });
    const shell = inNode('idle', '.group\\/bpmn-node');
    fireEvent.mouseEnter(shell);
    fireEvent.mouseLeave(shell);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Pin' })).toBeInTheDocument());

    rerender([idle, dragged(true)]);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Pin' })).toBeNull());

    rerender([idle, dragged(false)]);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Pin' })).toBeInTheDocument());
  });
});
