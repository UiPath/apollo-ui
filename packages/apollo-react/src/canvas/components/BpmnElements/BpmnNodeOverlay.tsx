import {
  type ReactFlowState,
  useStore,
  ViewportPortal,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { createContext } from 'react';
import { cx } from '../../utils/CssUtil';
import type { BpmnNodeData } from './bpmn.model';

/** What a node's shell shares with the label inside it. */
export interface NodeShellParts {
  /**
   * The node's overlay element while the host opted into `BpmnOverlayProvider`: `null` until it is
   * mounted, `undefined` with no opt-in.
   */
  overlayElement?: HTMLElement | null;
  /** Told while the label is being edited, for the node to hide its controls. */
  setLabelEditing?: (editing: boolean) => void;
}
export const NodeShellContext = createContext<NodeShellParts>({});

/**
 * A box of the node's size at its absolute position in xyflow's viewport portal, which shares
 * the nodes' and edges' stacking context. What is rendered into it lays out as it does in the
 * node, and stays a React descendant of it, so hover and clicks reach the node as before.
 */
export function NodeOverlay({
  nodeId,
  selected,
  data,
  stateClassName,
  zIndex,
  width,
  height,
  elementRef,
  children,
}: {
  nodeId: string;
  selected?: boolean;
  data: BpmnNodeData;
  stateClassName?: string;
  zIndex: number;
  width: number;
  height: number;
  elementRef: (element: HTMLDivElement | null) => void;
  children?: React.ReactNode;
}) {
  const x = useStore(
    (state: ReactFlowState) => state.nodeLookup.get(nodeId)?.internals.positionAbsolute.x
  );
  const y = useStore(
    (state: ReactFlowState) => state.nodeLookup.get(nodeId)?.internals.positionAbsolute.y
  );
  if (x === undefined || y === undefined) return null;
  return (
    <ViewportPortal>
      <div
        ref={elementRef}
        data-bpmn-node-overlay={nodeId}
        // The box is outside the node's element, so its `selected` class does not reach it.
        data-node-selected={selected ? 'true' : 'false'}
        data-connection-state={data.connectionState}
        data-drop-state={data.dropState}
        className={cx(
          'pointer-events-none absolute transition-opacity duration-100',
          stateClassName
        )}
        style={{ left: x, top: y, width, height, zIndex }}
      >
        {children}
      </div>
    </ViewportPortal>
  );
}
