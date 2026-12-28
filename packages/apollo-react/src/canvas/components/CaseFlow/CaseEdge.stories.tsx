import type { Meta, StoryObj } from '@storybook/react-vite';
import type { Edge, Node } from '@uipath/apollo-react/canvas/xyflow/react';
import { useMemo } from 'react';
import { NodeRegistryProvider } from '../../core';
import { StoryInfoPanel, useCanvasStory, withCanvasProviders } from '../../storybook-utils';
import {
  caseStageEdgeTypes,
  caseStageNodeTypes,
  stageEdge,
  stageNode,
} from '../../storybook-utils/case-flow';
import { ElementStatusValues } from '../../types/execution';
import { ValidationErrorSeverity } from '../../types/validation';
import { BaseCanvas } from '../BaseCanvas';
import { type CaseActions, CaseActionsProvider, type StageEdgeData } from '../StageNode';
import { useCanvasLabelEditing } from '../shared/labelEditing';
import type { EdgeToolbarActionItem } from '../Toolbar/EdgeToolbar/EdgeToolbar.types';
import { caseFlowManifest } from './case-flow.manifest';

// Wide enough between two stages for a label and a toolbar on the edge.
const PAIR_GAP = 640;
const PAIR_WIDTH = 1440;
const ROW_GAP = 200;

const STAGE_DETAILS = { isReadOnly: true, tasks: [] };

const STATES: { name: string; data?: StageEdgeData }[] = [
  { name: 'At rest' },
  { name: 'Labeled', data: { label: 'Approved' } },
  { name: 'Completed', data: { executionStatus: ElementStatusValues.Completed } },
  { name: 'In progress', data: { executionStatus: ElementStatusValues.InProgress } },
  { name: 'Failed', data: { executionStatus: ElementStatusValues.Failed } },
  { name: 'Validation error', data: { validationStatus: ValidationErrorSeverity.ERROR } },
  { name: 'Validation warning', data: { validationStatus: ValidationErrorSeverity.WARNING } },
  { name: 'Added', data: { modification: 'add' } },
  { name: 'Updated', data: { modification: 'update' } },
  { name: 'Deleted', data: { modification: 'delete' } },
  { name: 'Preview', data: { preview: true } },
  { name: 'Dimmed', data: { dimmed: true } },
  { name: 'Re-entry', data: { reEntry: true } },
  { name: 'Re-exit while running', data: { reEntry: true, reExit: true } },
];

const STATE_NODES: Node[] = STATES.flatMap(({ name }, index) => {
  const x = 48 + PAIR_WIDTH * (index % 2);
  const y = 48 + ROW_GAP * Math.floor(index / 2);
  return [
    stageNode(`from-${index}`, name, x, y, { details: STAGE_DETAILS }),
    stageNode(`to-${index}`, 'Next stage', x + PAIR_GAP, y, {
      details: STAGE_DETAILS,
    }),
  ];
});

const STATE_EDGES: Edge[] = STATES.map(({ name, data }, index) => {
  // A re-entry goes back to the stage before, so it runs from the right stage to the left one.
  const reEntry = data?.reEntry === true;
  const edge = reEntry
    ? stageEdge(`to-${index}`, `from-${index}`)
    : stageEdge(`from-${index}`, `to-${index}`);
  return { ...edge, data: { label: data?.label ?? name, ...data } };
});

const EDITING_NODES: Node[] = [
  stageNode('intake', 'Intake', 48, 96),
  stageNode('assessment', 'Assessment', 48 + PAIR_GAP, 96),
  stageNode('settlement', 'Settlement', 48 + PAIR_GAP * 2, 96),
];

const EDITING_EDGES: Edge[] = [
  { ...stageEdge('intake', 'assessment'), data: { label: 'Documents received' } },
  stageEdge('assessment', 'settlement'),
  { ...stageEdge('settlement', 'assessment'), data: { label: 'Needs review', reEntry: true } },
];

const CaseEdgeCanvas = ({
  nodes,
  edges,
  editable = false,
}: {
  nodes: Node[];
  edges: Edge[];
  /** Wires the toolbar and renaming to the story's state, as a host does. */
  editable?: boolean;
}) => {
  const { canvasProps, setEdges } = useCanvasStory({
    initialNodes: nodes,
    initialEdges: edges,
    additionalNodeTypes: caseStageNodeTypes,
  });
  const edgeTypes = useMemo(
    () => ({ ...canvasProps.edgeTypes, ...caseStageEdgeTypes }),
    [canvasProps.edgeTypes]
  );
  // The decorator's ReactFlowProvider lets a host reach the labels from outside the canvas.
  const { startLabelEdit } = useCanvasLabelEditing();
  const actions = useMemo<CaseActions>(
    () =>
      editable
        ? {
            edgeToolbar: (): EdgeToolbarActionItem[] => [
              {
                id: 'rename',
                icon: 'pencil',
                label: 'Rename',
                // The editor opens on a selected edge, so a Rename from hover selects it first
                // and opens the editor once the selection has drawn.
                onAction: (edgeId) => {
                  setEdges((current) =>
                    current.map((edge) => ({ ...edge, selected: edge.id === edgeId }))
                  );
                  requestAnimationFrame(() => startLabelEdit(edgeId));
                },
              },
              {
                id: 'delete',
                icon: 'trash',
                label: 'Delete',
                onAction: (edgeId) =>
                  setEdges((current) => current.filter((edge) => edge.id !== edgeId)),
              },
            ],
            renameEdge: (edgeId, label) =>
              setEdges((current) =>
                current.map((edge) =>
                  edge.id === edgeId ? { ...edge, data: { ...edge.data, label } } : edge
                )
              ),
            moveEdgeLabel: (edgeId, labelPosition) =>
              setEdges((current) =>
                current.map((edge) =>
                  edge.id === edgeId ? { ...edge, data: { ...edge.data, labelPosition } } : edge
                )
              ),
          }
        : {},
    [editable, setEdges, startLabelEdit]
  );

  return (
    <CaseActionsProvider value={actions}>
      <BaseCanvas
        {...canvasProps}
        edgeTypes={edgeTypes}
        mode="design"
        fitView
        fitViewOptions={{ padding: 0.1, maxZoom: 1 }}
      >
        <StoryInfoPanel
          title={editable ? 'Case edge editing' : 'Case edge states'}
          description={
            editable
              ? 'Hover or select an edge for the host toolbar. Double-click a label, or use Rename, to edit it. Drag the label of a selected edge to move it. Settlement re-enters Assessment along the bottom.'
              : 'Each edge is labeled with the state it shows. Select one for its halo; an in-progress edge runs a dot along its path.'
          }
        />
      </BaseCanvas>
    </CaseActionsProvider>
  );
};

const meta = {
  title: 'Components/CaseFlow/Edge',
  component: BaseCanvas,
  decorators: [
    (Story) => (
      <NodeRegistryProvider manifest={caseFlowManifest}>
        <Story />
      </NodeRegistryProvider>
    ),
    withCanvasProviders(),
  ],
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof BaseCanvas>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EdgeStates: Story = {
  name: 'Edge States',
  render: () => <CaseEdgeCanvas nodes={STATE_NODES} edges={STATE_EDGES} />,
};

export const Editing: Story = {
  name: 'Editing',
  render: () => <CaseEdgeCanvas nodes={EDITING_NODES} edges={EDITING_EDGES} editable />,
};
