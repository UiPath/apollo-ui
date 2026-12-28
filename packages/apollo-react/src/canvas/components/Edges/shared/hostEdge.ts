import { useStore } from '@uipath/apollo-react/canvas/xyflow/react';
import { useCallback, useMemo, useState } from 'react';
import type { SuggestionType } from '../../../types';
import { selectNotSeveral, selectSeveralSelected } from '../../shared/selection';
import type {
  EdgeToolbarActionItem,
  EdgeToolbarConfig,
} from '../../Toolbar/EdgeToolbar/EdgeToolbar.types';
import type { EdgeStatusData } from './edgeStatus';

/** What a host sets on the `data` of an edge it drives, as BPMN flows and Case edges are. */
export interface HostEdgeData extends EdgeStatusData {
  label?: string;
  /** Colors the edge, its label included, over any status. */
  modification?: SuggestionType;
  /**
   * An edge to a preview element, say a quick-add preview, or a drafted edge: dashed, in the
   * primary color or its modification's, off the pointer, with no toolbar or label editing.
   */
  preview?: boolean;
  /**
   * Draws nothing, label and toolbar included, say for the edge being reconnected. Unlike xyflow's
   * own `hidden`, the edge stays mounted, so a gesture it started carries on.
   */
  hidden?: boolean;
  /** Fades the edge and its label and takes them off the pointer, say while a connection runs. */
  dimmed?: boolean;
}

/** The element a host-built toolbar is for. */
export interface HostToolbarElement<Data> {
  id: string;
  /** The element's type, as the canvas names it. */
  type: string;
  data: Data;
}

// Important, since the path and its handles set their own pointer events inline.
const OFF_POINTER = '[&_*]:pointer-events-none!';
const DIMMED = `opacity-30 transition-opacity duration-100 ${OFF_POINTER}`;

/** The edge group's class: a dimmed edge fades, and neither it nor a preview takes the pointer. */
export const hostEdgeClass = ({ dimmed, preview }: HostEdgeData) =>
  dimmed ? DIMMED : preview ? OFF_POINTER : undefined;

/**
 * Hover, and whether the edge is the only element selected. In a multi-selection an edge keeps
 * its selected stroke but shows no toolbar or label box.
 */
export function useHostEdgeInteraction(selected: boolean | undefined) {
  const [isHovered, setIsHovered] = useState(false);
  const onMouseEnter = useCallback(() => setIsHovered(true), []);
  const onMouseLeave = useCallback(() => setIsHovered(false), []);
  const severalSelected = useStore(selected ? selectSeveralSelected : selectNotSeveral);
  return { isHovered, onMouseEnter, onMouseLeave, soleSelected: !!selected && !severalSelected };
}

const NO_TOOLBAR: EdgeToolbarConfig = { actions: [] };

// As a read-only node's toolbar: still shown, so the edge reads as locked rather than bare.
const lockActions = (actions: EdgeToolbarActionItem[]) =>
  actions.map((action) => (action.allowWhenLocked ? action : { ...action, disabled: true }));

/**
 * The host's toolbar, so shown in any mode: while the edge is hovered, or selected alone. Never on
 * a hidden edge, which draws nothing, a preview or a dimmed one, which take no pointer, nor while
 * `paused`, say during a drag. The host builds it only while it could show. While `locked`, its
 * actions are disabled unless marked `allowWhenLocked`.
 */
export function useHostEdgeToolbar<Data extends HostEdgeData>({
  edgeToolbar,
  id,
  type,
  data,
  selected,
  soleSelected,
  isHovered,
  paused = false,
  locked = false,
}: {
  edgeToolbar?: (edge: HostToolbarElement<Data>) => EdgeToolbarActionItem[];
  id: string;
  type?: string;
  data?: Data;
  selected?: boolean;
  soleSelected: boolean;
  isHovered: boolean;
  paused?: boolean;
  locked?: boolean;
}) {
  const wanted =
    !!edgeToolbar &&
    !data?.hidden &&
    !data?.preview &&
    !data?.dimmed &&
    !paused &&
    (selected ? soleSelected : isHovered);
  const config = useMemo<EdgeToolbarConfig>(() => {
    if (!wanted || !edgeToolbar) return NO_TOOLBAR;
    const actions = edgeToolbar({ id, type: type ?? '', data: data ?? ({} as Data) });
    return { actions: locked ? lockActions(actions) : actions };
  }, [wanted, edgeToolbar, id, type, data, locked]);
  return { config, enabled: wanted && config.actions.length > 0 };
}
