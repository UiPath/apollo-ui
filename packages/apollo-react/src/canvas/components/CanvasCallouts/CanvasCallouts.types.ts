import type { EdgeTypes, NodeTypes, XYPosition } from '@uipath/apollo-react/canvas/xyflow/react';
import type { ReactNode } from 'react';

export interface CanvasCallout {
  /** Unique among the callouts of one canvas. */
  id: string;
  /**
   * The nodes that the callout shows, with everything in them, such as the steps of a loop. Their
   * edges to other nodes end at the border of the card.
   */
  nodeIds: readonly string[];
  /**
   * Centre of the card, in px from the top left corner of the canvas. Set when the user moves the
   * card. A card without one looks for free space by itself.
   */
  position?: XYPosition;
}

export interface CanvasCalloutsProps {
  /** The canvas's own `nodeTypes`, so a callout draws the same nodes. */
  nodeTypes?: NodeTypes;
  /** The canvas's own `edgeTypes`, so a callout draws the same edges. */
  edgeTypes?: EdgeTypes;
  /** The open callouts, in opening order. */
  callouts: readonly CanvasCallout[];
  /** Called with the new list when the user opens, moves or closes a callout. */
  onCalloutsChange: (callouts: CanvasCallout[]) => void;
  /**
   * While true, the user opens a callout: click a node, drag an area, or press Enter on the focused
   * node. Escape stops it.
   * @default false
   */
  picking?: boolean;
  /** Called with false when the user opened a callout or pressed Escape. */
  onPickingChange?: (picking: boolean) => void;
  /**
   * Drawn inside the React Flow of each callout, for layers the host draws as children of its own
   * canvas (such as a `ViewportPortal` with badges). Those do not show in a callout by themselves.
   */
  renderOverlay?: () => ReactNode;
}
