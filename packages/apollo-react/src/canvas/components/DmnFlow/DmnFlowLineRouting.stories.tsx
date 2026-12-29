import type { Meta, StoryObj } from '@storybook/react-vite';
import type { Edge } from '@uipath/apollo-react/canvas/xyflow/react';
import { useMemo } from 'react';
import { NodeRegistryProvider } from '../../core';
import type { NodeEdgeAttachment, NodeManifest } from '../../schema';
import {
  createNode,
  StoryInfoPanel,
  useCanvasStory,
  withCanvasProviders,
} from '../../storybook-utils';
import { BaseCanvas } from '../BaseCanvas';
import { CanvasEdge } from '../Edges';
import { trackEdgeRouter, useGraphRouter } from '../Edges/shared/routing';
import {
  CLAIMS_DRD,
  type DrdGraph,
  type DrdKind,
  type DrdRequirement,
  PACT_DRD,
} from '../Edges/shared/routing/__fixtures__/drdGraphs';
import type { CanvasEdgeData } from '../Edges/shared/types';
import {
  DMN_REQUIREMENT_SOURCE_HANDLE,
  DMN_REQUIREMENT_TARGET_HANDLE,
  dmnFlowCategories,
  dmnFlowNodes,
} from './dmn-flow.manifest';

/**
 * Requirement lines on a decision requirements diagram, drawn the two ways a node manifest can
 * choose with `display.edgeAttachment`: at the handles (the default), or anywhere on the border,
 * placed by `trackEdgeRouter` through `useGraphRouter`.
 */

const NODE_TYPE: Record<DrdKind, string> = {
  decision: 'dmn:decision',
  inputData: 'dmn:inputData',
  knowledgeModel: 'dmn:businessKnowledgeModel',
  knowledgeSource: 'dmn:knowledgeSource',
};

const TARGET_HANDLE: Record<DrdRequirement, string> = {
  information: DMN_REQUIREMENT_TARGET_HANDLE.informationRequirement,
  knowledge: DMN_REQUIREMENT_TARGET_HANDLE.knowledgeRequirement,
  authority: DMN_REQUIREMENT_TARGET_HANDLE.authorityRequirement,
};

const ORIGIN = { x: 48, y: 48 };
const edgeTypes = { 'canvas-edge': CanvasEdge };

/** The DMN manifest as the DRD uses it: 64px compact cards, plus where lines attach. */
const manifestFor = (edgeAttachment: NodeEdgeAttachment) => ({
  categories: dmnFlowCategories,
  nodes: dmnFlowNodes.map(
    (node): NodeManifest => ({
      ...node,
      display: {
        ...node.display,
        height: 64,
        iconSize: 'compact',
        labelLines: 2,
        shadowType: 'dense',
        edgeAttachment,
      },
    })
  ),
});

function DrdLines({ graph, attachment }: { graph: DrdGraph; attachment: NodeEdgeAttachment }) {
  const initialNodes = useMemo(
    () =>
      graph.nodes.map((n) => ({
        ...createNode({
          id: n.id,
          type: NODE_TYPE[n.kind],
          position: { x: ORIGIN.x + n.x, y: ORIGIN.y + n.y },
          data: { nodeType: NODE_TYPE[n.kind], version: '1.0.0', display: { label: n.label } },
        }),
        width: n.width,
      })),
    [graph]
  );
  const initialEdges = useMemo(
    () =>
      graph.edges.map(
        (e): Edge<CanvasEdgeData> => ({
          id: e.id,
          source: e.source,
          target: e.target,
          sourceHandle: DMN_REQUIREMENT_SOURCE_HANDLE,
          targetHandle: TARGET_HANDLE[e.kind],
          type: 'canvas-edge',
          data: {
            routing: 'waypoint',
            strokeStyle: e.kind === 'information' ? 'solid' : 'dashed',
            hideArrowHead: e.kind === 'authority',
          },
        })
      ),
    [graph]
  );

  const { canvasProps } = useCanvasStory({ initialNodes, initialEdges });
  // Routes only edges between border-attached nodes; with handles, every edge draws as before.
  useGraphRouter(trackEdgeRouter);

  return (
    <>
      <BaseCanvas
        {...canvasProps}
        edgeTypes={edgeTypes}
        mode="design"
        fitView
        fitViewOptions={{ padding: 0.15, maxZoom: 1.5 }}
      />
      <StoryInfoPanel
        title={
          attachment === 'border'
            ? 'Lines attach anywhere on the border'
            : 'Lines attach at the handles'
        }
        description={
          attachment === 'border'
            ? 'Each line leaves and enters at its own point and crosses each row gap on its own track, so no two lines share a segment. Lines that skip a row climb around the cards in between. Every corner has the same radius.'
            : 'The default. Lines leave and enter at the handles, so lines from one input share their first segment.'
        }
        position="bottom-left"
      />
    </>
  );
}

type Args = { attachment: NodeEdgeAttachment };

const meta = {
  title: 'Components/DmnFlow/Line Routing',
  decorators: [withCanvasProviders()],
  parameters: { layout: 'fullscreen' },
  args: { attachment: 'border' },
  argTypes: {
    attachment: {
      name: 'display.edgeAttachment',
      control: { type: 'inline-radio' },
      options: ['border', 'handle'],
    },
  },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

const renderGraph = (graph: DrdGraph) =>
  function Render({ attachment }: Args) {
    const manifest = useMemo(() => manifestFor(attachment), [attachment]);
    return (
      // Keyed, so switching the option remounts the canvas with the other manifest.
      <NodeRegistryProvider key={attachment} manifest={manifest}>
        <DrdLines graph={graph} attachment={attachment} />
      </NodeRegistryProvider>
    );
  };

/** The review case: two inputs, each feeding both decisions. */
export const TwoInputsTwoDecisions: Story = {
  name: 'Two inputs, two decisions',
  render: renderGraph(PACT_DRD),
};

/** Twenty elements on five rows, with lines that skip rows. */
export const TwentyElements: Story = {
  name: 'Twenty elements',
  render: renderGraph(CLAIMS_DRD),
};
