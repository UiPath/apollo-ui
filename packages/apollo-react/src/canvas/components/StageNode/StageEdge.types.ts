import { createContext, useContext } from 'react';
import type { HostEdgeData, HostToolbarElement } from '../Edges/shared/hostEdge';
import type { Point } from '../Edges/shared/types';
import type { EdgeToolbarActionItem } from '../Toolbar/EdgeToolbar/EdgeToolbar.types';

/** What a host sets on a Case edge's `data`. Every field is optional. */
export interface StageEdgeData extends HostEdgeData {
  /** Wins over the edge's own `label` prop. */
  label?: string;
  /** The label's center in flow coordinates, where a drag left it. Defaults to the path's midpoint. */
  labelPosition?: Point;
  /** A transition back to an earlier stage: dashed, from the bottom of one to the bottom of the other. */
  reEntry?: boolean;
  /** A re-entry being run back, which a running case draws from its target to its source. */
  reExit?: boolean;
  [key: string]: unknown;
}

/** The element a host-built toolbar is for. Its `type` is the xyflow `type`. */
export type CaseToolbarElement<Data> = HostToolbarElement<Data>;

/**
 * What the host does when a Case element's control fires. Leaving out an action leaves out its
 * control, so a canvas with no provider draws edges as before.
 */
export interface CaseActions {
  /**
   * An edge's toolbar. An edge has none without it, and `[]` shows none. Shown in every canvas
   * mode, while the edge is hovered or the only element selected, so return the actions for the
   * mode the canvas is in. Runs while the toolbar could show, and again when the edge's data or
   * this callback changes then. Between two locked stages its actions are disabled, unless marked
   * `allowWhenLocked`.
   */
  edgeToolbar?: (edge: CaseToolbarElement<StageEdgeData>) => EdgeToolbarActionItem[];
  /**
   * With it, double-clicking an edge's label edits it inline, as `useCanvasLabelEditing` can from
   * a host's Rename command, and a selected edge with no label shows a placeholder to start from.
   */
  renameEdge?: (edgeId: string, label: string) => void;
  /**
   * With it, a selected edge's label can be dragged, held near the path. Called on drag end with
   * the label's center in flow coordinates, for the host to pass back as `data.labelPosition`.
   */
  moveEdgeLabel?: (edgeId: string, position: Point) => void;
}

const NO_ACTIONS: CaseActions = {};
const CaseActionsContext = createContext<CaseActions>(NO_ACTIONS);

/**
 * Memoize the value and keep its callbacks stable: every edge reads it, so a new object each
 * render re-renders them all and rebuilds every toolbar.
 */
export const CaseActionsProvider = CaseActionsContext.Provider;
export const useCaseActions = () => useContext(CaseActionsContext);
