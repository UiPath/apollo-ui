import {
  type ColorMode,
  type EdgeTypes,
  type NodeTypes,
  ReactFlow,
  ReactFlowProvider,
  useStore,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { memo, type ReactNode, useMemo } from 'react';
import { shallow } from 'zustand/shallow';
import { BASE_CANVAS_DEFAULTS } from '../BaseCanvas/BaseCanvas.constants';
import { BaseCanvasModeProvider } from '../BaseCanvas/BaseCanvasModeProvider';
import { EdgeCopyProvider } from '../Edges/shared/EdgeCopyContext';
import type { ContentView, Size } from './calloutGeometry';
import { addMeasurements, getCalloutElements } from './calloutNodes';

interface CalloutContentProps extends Size {
  /** Unique on the page: it prefixes every id in the callout. */
  id: string;
  nodeIds: readonly string[];
  view: ContentView;
  nodeTypes?: NodeTypes;
  edgeTypes?: EdgeTypes;
  renderOverlay?: () => ReactNode;
}

/**
 * Draws the chosen nodes with a second, passive React Flow that reads the canvas's store. It has
 * its own viewport, and nothing in it can change the canvas.
 */
export const CalloutContent = memo(function CalloutContent({
  id,
  nodeIds,
  view,
  width,
  height,
  nodeTypes,
  edgeTypes,
  renderOverlay,
}: CalloutContentProps) {
  const nodes = useStore((state) => state.nodes);
  const edges = useStore((state) => state.edges);
  const elements = useMemo(
    () => getCalloutElements({ nodes, edges }, nodeIds),
    [nodes, edges, nodeIds]
  );
  // React Flow can measure a node again without a change of `nodes`, such as when a handle moves.
  const measured = useStore(
    ({ nodeLookup }) => elements.nodes.map(({ id }) => nodeLookup.get(id)),
    shallow
  );
  const measuredNodes = useMemo(
    () => addMeasurements(elements.nodes, measured),
    [elements, measured]
  );
  const { connectionMode, defaultEdgeOptions, nodeOrigin } = useStore(
    (state) => ({
      connectionMode: state.connectionMode,
      defaultEdgeOptions: state.defaultEdgeOptions,
      nodeOrigin: state.nodeOrigin,
    }),
    shallow
  );

  return (
    <BaseCanvasModeProvider mode="readonly">
      <EdgeCopyProvider idPrefix={id}>
        <ReactFlowProvider>
          <ReactFlow
            id={id}
            nodes={measuredNodes}
            edges={elements.edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            nodeOrigin={nodeOrigin}
            connectionMode={connectionMode}
            defaultEdgeOptions={defaultEdgeOptions}
            viewport={view}
            width={width}
            height={height}
            // The card owns the limits of its zoom.
            minZoom={0.01}
            maxZoom={100}
            // As in BaseCanvas: Apollo's own theming applies.
            colorMode={'' as unknown as ColorMode}
            proOptions={BASE_CANVAS_DEFAULTS.pro}
            onlyRenderVisibleElements
            nodesDraggable={false}
            nodesConnectable={false}
            nodesFocusable={false}
            edgesFocusable={false}
            elementsSelectable={false}
            panOnDrag={false}
            panOnScroll={false}
            zoomOnScroll={false}
            zoomOnPinch={false}
            zoomOnDoubleClick={false}
            preventScrolling={false}
            deleteKeyCode={null}
            selectionKeyCode={null}
            multiSelectionKeyCode={null}
            panActivationKeyCode={null}
            zoomActivationKeyCode={null}
            disableKeyboardA11y
          >
            {renderOverlay?.()}
          </ReactFlow>
        </ReactFlowProvider>
      </EdgeCopyProvider>
    </BaseCanvasModeProvider>
  );
});
