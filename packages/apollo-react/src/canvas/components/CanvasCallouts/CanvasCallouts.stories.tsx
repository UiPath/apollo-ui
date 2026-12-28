import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  type Edge,
  type EdgeTypes,
  type Node,
  type NodeTypes,
  Panel,
  type ReactFlowInstance,
  useEdgesState,
  useNodesInitialized,
  useNodesState,
  useReactFlow,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { Button } from '@uipath/apollo-wind';
import { useEffect, useMemo, useState } from 'react';
import { NodeRegistryProvider } from '../../core';
import { ExecutionStatusContext } from '../../hooks';
import { StoryInfoPanel, useCanvasStory, withCanvasProviders } from '../../storybook-utils';
import { caseStageEdgeTypes, caseStageNodeTypes } from '../../storybook-utils/case-flow';
import type { ElementStatus } from '../../types/execution';
import { BaseCanvas, type BaseCanvasProps } from '../BaseCanvas';
import { bpmnEdgeTypes } from '../BpmnElements/BpmnEdge';
import { bpmnNodeTypes } from '../BpmnElements/BpmnNodes';
import { exampleDiagram } from '../BpmnElements/bpmn.diagram';
import { type BpmnActions, BpmnActionsProvider } from '../BpmnElements/bpmn.model';
import { CanvasZoomControls } from '../CanvasZoomControls';
import { caseFlowManifest } from '../CaseFlow/case-flow.manifest';
import { CanvasEdge } from '../Edges';
import { CanvasCallouts } from './CanvasCallouts';
import { createCaseDiagram, createFlowDiagram } from './CanvasCallouts.stories.fixtures';
import type { CanvasCallout } from './CanvasCallouts.types';

const meta: Meta<typeof CanvasCallouts> = {
  title: 'Components/Canvas/CanvasCallouts',
  component: CanvasCallouts,
  decorators: [withCanvasProviders()],
  parameters: { layout: 'fullscreen' },
};
export default meta;
type Story = StoryObj<typeof meta>;

// ============================================================================
// Speed measurement
// ============================================================================

const nextFrame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Runs one step per frame. Returns the 95th percentile of the frame times, in ms. */
async function measureFrames(steps: number, step: (index: number) => void): Promise<number> {
  const times: number[] = [];
  let last = await nextFrame();
  for (let i = 0; i < steps; i++) {
    step(i);
    const now = await nextFrame();
    times.push(now - last);
    last = now;
  }
  return times.sort((a, b) => a - b)[Math.floor(steps * 0.95)] ?? 0;
}

/** Time until the change is on the screen, in ms. */
async function measureChange(change: () => void): Promise<number> {
  await nextFrame();
  const start = performance.now();
  change();
  await nextFrame();
  // A message runs after the paint of the frame.
  await new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => resolve();
    port2.postMessage(null);
  });
  return performance.now() - start;
}

interface SpeedResult {
  callouts: number;
  pan: number;
  zoom: number;
  openOne: number;
  status: number;
}

async function measureSpeed(
  flow: ReactFlowInstance,
  open: (count: number) => void,
  changeStatus: () => void
): Promise<SpeedResult[]> {
  const before = flow.getViewport();
  const view = (x: number, y: number, zoom: number) => void flow.setViewport({ x, y, zoom });
  const results: SpeedResult[] = [];
  for (const callouts of [0, 5]) {
    view(120, 160, 0.4);
    open(Math.max(0, callouts - 1));
    await wait(500);
    const openOne = callouts ? await measureChange(() => open(callouts)) : 0;
    await wait(500);
    const pan = await measureFrames(180, (i) => {
      const step = i < 90 ? i : 180 - i;
      view(120 - step * 12, 160 - step * 4, 0.4);
    });
    const zoom = await measureFrames(180, (i) =>
      view(120, 160, 0.4 + 0.1 * Math.sin((i / 180) * Math.PI * 4))
    );
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) {
      statuses.push(await measureChange(changeStatus));
      await wait(100);
    }
    const status = statuses.sort((a, b) => a - b)[3] ?? 0;
    results.push({ callouts, pan, zoom, openOne, status });
  }
  void flow.setViewport(before);
  return results;
}

function SpeedTable({ results }: { results: SpeedResult[] }) {
  return (
    <table className="text-xs tabular-nums">
      <thead>
        <tr className="text-left text-foreground-muted">
          <th className="pr-3 font-normal">Callouts</th>
          <th className="pr-3 font-normal">Pan</th>
          <th className="pr-3 font-normal">Zoom</th>
          <th className="pr-3 font-normal">Open 1</th>
          <th className="font-normal">Status</th>
        </tr>
      </thead>
      <tbody>
        {results.map(({ callouts, pan, zoom, openOne, status }) => (
          <tr key={callouts} data-testid={`speed-${callouts}`}>
            <td>{callouts}</td>
            <td>{pan.toFixed(1)}</td>
            <td>{zoom.toFixed(1)}</td>
            <td>{callouts ? openOne.toFixed(1) : ''}</td>
            <td>{status.toFixed(1)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ============================================================================
// Shared canvas
// ============================================================================

const STATUSES: ElementStatus[] = ['InProgress', 'Completed', 'Failed'] as ElementStatus[];

interface CalloutsCanvasProps extends Pick<BaseCanvasProps, 'onNodesChange' | 'onEdgesChange'> {
  title: string;
  nodes: Node[];
  edges: Edge[];
  nodeTypes: NodeTypes;
  edgeTypes: EdgeTypes;
  groups: string[][];
}

function CalloutsCanvas({ title, groups, ...canvasProps }: CalloutsCanvasProps) {
  const { nodeTypes, edgeTypes } = canvasProps;
  const flow = useReactFlow();
  // The `fitView` prop can fit the first nodes that React Flow measures, before the others.
  const nodesInitialized = useNodesInitialized();
  useEffect(() => {
    if (nodesInitialized) void flow.fitView({ padding: 0.1 });
  }, [flow, nodesInitialized]);

  const toCallouts = (count: number): CanvasCallout[] =>
    groups.slice(0, count).map((nodeIds, i) => ({ id: `${i + 1}`, nodeIds }));
  const [callouts, setCallouts] = useState(() => toCallouts(2));
  const [picking, setPicking] = useState(false);
  const [results, setResults] = useState<SpeedResult[]>();
  const [measuring, setMeasuring] = useState(false);

  // A host sends run status through this context, so a change reaches the canvas and the callouts.
  const [statusStep, setStatusStep] = useState(0);
  const execution = useMemo(() => {
    const statusOf = (id: string) =>
      statusStep > 0 && id === groups[0]?.[0] ? STATUSES[statusStep % STATUSES.length] : undefined;
    return {
      getNodeExecutionState: statusOf,
      getEdgeExecutionState: (_id: string, target: string) => statusOf(target),
    };
  }, [statusStep, groups]);
  const changeStatus = () => setStatusStep((step) => step + 1);

  const measure = async () => {
    setMeasuring(true);
    setResults(await measureSpeed(flow, (count) => setCallouts(toCallouts(count)), changeStatus));
    setMeasuring(false);
  };

  return (
    <ExecutionStatusContext.Provider value={execution}>
      <BaseCanvas {...canvasProps} mode="view" minZoom={0.1}>
        <CanvasCallouts
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          callouts={callouts}
          onCalloutsChange={setCallouts}
          picking={picking}
          onPickingChange={setPicking}
        />
        <Panel position="bottom-right">
          <CanvasZoomControls onAddCallout={() => setPicking(!picking)} isAddingCallout={picking} />
        </Panel>
        <StoryInfoPanel
          title={title}
          collapsible
          description={
            <span className="block w-72">
              Use the last button of the zoom controls, then click a node or drag an area. Scroll in
              a callout to zoom it. Drag its content to pan, or its header to move it.
            </span>
          }
        >
          <div className="mt-3 flex w-72 flex-col gap-2">
            <div className="flex gap-2">
              {[1, 3, 5].map((count) => (
                <Button
                  key={count}
                  size="2xs"
                  variant="outline"
                  onClick={() => setCallouts(toCallouts(count))}
                >
                  Open {count}
                </Button>
              ))}
              <Button size="2xs" variant="ghost" onClick={() => setCallouts([])}>
                Close all
              </Button>
            </div>
            <div className="flex gap-2">
              <Button size="2xs" variant="outline" onClick={changeStatus}>
                Change status
              </Button>
              <Button size="2xs" variant="outline" disabled={measuring} onClick={measure}>
                {measuring ? 'Measuring' : 'Measure speed (ms)'}
              </Button>
            </div>
            {results && <SpeedTable results={results} />}
          </div>
        </StoryInfoPanel>
      </BaseCanvas>
    </ExecutionStatusContext.Provider>
  );
}

// ============================================================================
// Stories
// ============================================================================

const flowDiagram = createFlowDiagram(200);
const flowEdgeTypes: EdgeTypes = { default: CanvasEdge };

function FlowStory() {
  const { canvasProps } = useCanvasStory({
    initialNodes: flowDiagram.nodes,
    initialEdges: flowDiagram.edges,
  });
  return (
    <CalloutsCanvas
      title="Callouts in a flow of 200 nodes"
      nodes={canvasProps.nodes}
      edges={canvasProps.edges}
      onNodesChange={canvasProps.onNodesChange}
      onEdgesChange={canvasProps.onEdgesChange}
      nodeTypes={canvasProps.nodeTypes}
      edgeTypes={flowEdgeTypes}
      groups={flowDiagram.groups}
    />
  );
}

export const Flow: Story = { name: 'Flow', render: () => <FlowStory /> };

const bpmnGroups = [
  ['Start_order', 'Task_review'],
  ['Gateway_approved', 'Task_reserve', 'End_rejected'],
  ['Task_remind'],
  ['Data_orders'],
  ['Boundary_timer'],
];

const noop = () => {};
const bpmnActions: BpmnActions = { addAfter: noop, rename: noop, setWaypoints: noop };

function BpmnStory() {
  const [nodes, , onNodesChange] = useNodesState<Node>(exampleDiagram.nodes);
  const [edges, , onEdgesChange] = useEdgesState<Edge>(exampleDiagram.edges);
  return (
    <BpmnActionsProvider value={bpmnActions}>
      <CalloutsCanvas
        title="Callouts in a BPMN diagram"
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={bpmnNodeTypes}
        edgeTypes={bpmnEdgeTypes}
        groups={bpmnGroups}
      />
    </BpmnActionsProvider>
  );
}

export const Bpmn: Story = { name: 'BPMN', render: () => <BpmnStory /> };

const caseDiagram = createCaseDiagram();

function CaseStory() {
  const { canvasProps } = useCanvasStory({
    initialNodes: caseDiagram.nodes,
    initialEdges: caseDiagram.edges,
  });
  const nodeTypes = useMemo(
    () => ({ ...canvasProps.nodeTypes, ...caseStageNodeTypes }),
    [canvasProps.nodeTypes]
  );
  const edgeTypes = useMemo(
    () => ({ ...canvasProps.edgeTypes, ...caseStageEdgeTypes }),
    [canvasProps.edgeTypes]
  );
  return (
    <CalloutsCanvas
      title="Callouts in a case"
      nodes={canvasProps.nodes}
      edges={canvasProps.edges}
      onNodesChange={canvasProps.onNodesChange}
      onEdgesChange={canvasProps.onEdgesChange}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      groups={caseDiagram.groups}
    />
  );
}

export const Case: Story = {
  name: 'Case',
  decorators: [
    (StoryComponent) => (
      <NodeRegistryProvider manifest={caseFlowManifest}>
        <StoryComponent />
      </NodeRegistryProvider>
    ),
  ],
  render: () => <CaseStory />,
};
