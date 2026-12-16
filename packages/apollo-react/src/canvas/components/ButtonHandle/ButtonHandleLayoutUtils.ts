import { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import type { CSSProperties } from 'react';
import { GRID_SPACING } from '../../constants';
import { HANDLE_CROSS_AXIS_SIZE_PX, HANDLE_EDGE_COVERAGE_RATIO } from './ButtonHandleStyleUtils';
import { EXPANDED_BUTTON_PX, type HandleButtonPortal } from './HandleButton';
import type { HandleType } from './HandleNotch';

const INWARD_HANDLE_ANCHOR_SIZE_PX = GRID_SPACING;
const INWARD_HANDLE_ANCHOR_RADIUS_PX = INWARD_HANDLE_ANCHOR_SIZE_PX / 2;
const INWARD_NOTCH_OVERLAP_PX = {
  artifact: 5,
  input: 4,
  output: 6,
} as const;

export interface HandleActionPortalOptions {
  nodeId: string;
  position: Position;
  positionPercent: number;
  total: number;
  nodeWidth?: number;
  nodeHeight?: number;
}

export type InwardHandleLayout = {
  rootTransform: string;
  contentDirectionClassName: string;
  notchStyle: CSSProperties;
  anchorStyle: CSSProperties;
};

export function getHandleActionPortal({
  nodeId,
  position,
  positionPercent,
  total,
  nodeWidth,
  nodeHeight,
}: HandleActionPortalOptions): HandleButtonPortal | undefined {
  if (!nodeWidth || !nodeHeight) {
    return undefined;
  }

  const edgeCoverageRatio = HANDLE_EDGE_COVERAGE_RATIO / total;
  const horizontalWidth = nodeWidth * edgeCoverageRatio;
  const verticalHeight = nodeHeight * edgeCoverageRatio;
  const x = nodeWidth * (positionPercent / 100);
  const y = nodeHeight * (positionPercent / 100);

  switch (position) {
    case Position.Top:
      return {
        nodeId,
        left: x,
        top: 0,
        width: horizontalWidth,
        height: HANDLE_CROSS_AXIS_SIZE_PX,
        transform: 'translate(-50%, -50%)',
      };
    case Position.Bottom:
      return {
        nodeId,
        left: x,
        top: nodeHeight - HANDLE_CROSS_AXIS_SIZE_PX,
        width: horizontalWidth,
        height: HANDLE_CROSS_AXIS_SIZE_PX,
        transform: 'translate(-50%, 50%)',
      };
    case Position.Left:
      return {
        nodeId,
        left: 0,
        top: y,
        width: HANDLE_CROSS_AXIS_SIZE_PX,
        height: verticalHeight,
        transform: 'translate(-50%, -50%)',
      };
    case Position.Right:
      return {
        nodeId,
        left: nodeWidth - HANDLE_CROSS_AXIS_SIZE_PX,
        top: y,
        width: HANDLE_CROSS_AXIS_SIZE_PX,
        height: verticalHeight,
        transform: 'translate(50%, -50%)',
      };
  }
}

export function getInwardHandleLayout(
  position: Position,
  handleType: HandleType
): InwardHandleLayout {
  const notchOverlap = -INWARD_NOTCH_OVERLAP_PX[handleType];
  const anchorSize = {
    width: INWARD_HANDLE_ANCHOR_SIZE_PX,
    height: INWARD_HANDLE_ANCHOR_SIZE_PX,
  };

  switch (position) {
    case Position.Left:
      return {
        rootTransform: 'translate(0, -50%)',
        contentDirectionClassName: 'flex-row',
        notchStyle: { marginLeft: notchOverlap },
        anchorStyle: {
          ...anchorSize,
          left: `calc(100% - ${INWARD_HANDLE_ANCHOR_RADIUS_PX}px)`,
          top: '50%',
          transform: 'translateY(-50%)',
        },
      };
    case Position.Right:
      return {
        rootTransform: 'translate(0, -50%)',
        contentDirectionClassName: 'flex-row-reverse',
        notchStyle: { marginRight: notchOverlap },
        anchorStyle: {
          ...anchorSize,
          left: -INWARD_HANDLE_ANCHOR_RADIUS_PX,
          top: '50%',
          transform: 'translateY(-50%)',
        },
      };
    case Position.Top:
      return {
        rootTransform: 'translate(-50%, 0)',
        contentDirectionClassName: 'flex-col',
        notchStyle: { marginTop: notchOverlap },
        anchorStyle: {
          ...anchorSize,
          left: '50%',
          top: `calc(100% - ${INWARD_HANDLE_ANCHOR_RADIUS_PX}px)`,
          transform: 'translateX(-50%)',
        },
      };
    case Position.Bottom:
      return {
        rootTransform: 'translate(-50%, 0)',
        contentDirectionClassName: 'flex-col-reverse',
        notchStyle: { marginBottom: notchOverlap },
        anchorStyle: {
          ...anchorSize,
          left: '50%',
          top: -INWARD_HANDLE_ANCHOR_RADIUS_PX,
          transform: 'translateX(-50%)',
        },
      };
  }
}

// Depth of a node-anchored handle's `strip` hit region.
const HIT_REGION_DEPTH_PX = 8;
// Its length along the side: the expanded "+", so a press beside the visible handle is on the node.
const HIT_REGION_LENGTH_PX = EXPANDED_BUTTON_PX;

const QUADRANT_CLIP_PATH: Record<Position, string> = {
  [Position.Top]: 'polygon(50% 50%, 0% 0%, 100% 0%)',
  [Position.Right]: 'polygon(50% 50%, 100% 0%, 100% 100%)',
  [Position.Bottom]: 'polygon(50% 50%, 100% 100%, 0% 100%)',
  [Position.Left]: 'polygon(50% 50%, 0% 100%, 0% 0%)',
};

/**
 * `clip-path` limiting a node-filling handle to its `hitRegion`. A `strip` is centered on the
 * handle, `positionPercent` along its side.
 */
export const getHandleHitRegionClipPath = (
  position: Position,
  hitRegion: 'strip' | 'quadrant' = 'strip',
  positionPercent = 50
): string => {
  if (hitRegion === 'quadrant') return QUADRANT_CLIP_PATH[position];
  const rest = `calc(100% - ${HIT_REGION_DEPTH_PX}px)`;
  const inset = (percent: number) => `max(0px, calc(${percent}% - ${HIT_REGION_LENGTH_PX / 2}px))`;
  const start = inset(positionPercent);
  const end = inset(100 - positionPercent);
  switch (position) {
    case Position.Top:
      return `inset(0 ${end} ${rest} ${start})`;
    case Position.Right:
      return `inset(${start} 0 ${end} ${rest})`;
    case Position.Bottom:
      return `inset(${rest} ${end} 0 ${start})`;
    default:
      return `inset(${start} ${rest} ${end} 0)`;
  }
};

/**
 * The lines a wrapped label draws: one per space-separated word, never broken inside a word, so
 * text without spaces (CJK included) stays on one line. The renderer and the toolbar clearance
 * both read it, so the label always takes the lines the clearance reserves.
 */
export const splitWrappedLabel = (label: string): string[] => label.trim().split(/\s+/);

/** The handle fields that decide whether it draws an add button ("+"). */
type AddButtonFields = {
  type: string;
  incomingAddButton?: boolean;
  showButton?: boolean;
  visible?: unknown;
};

/** Whether a handle takes the add action: every source, and a target that sets `incomingAddButton`. */
export const hasAddAction = (h: Pick<AddButtonFields, 'type' | 'incomingAddButton'>): boolean =>
  h.type === 'source' || (h.type === 'target' && !!h.incomingAddButton);

/**
 * Whether a handle draws its "+" while its node shows add buttons: it takes the add action, is not
 * turned off with `showButton: false` and is not hidden. Smart handles draw no target "+", so a
 * caller that may render them checks that itself.
 */
export const drawsAddButton = (h: AddButtonFields): boolean =>
  hasAddAction(h) && h.showButton !== false && h.visible !== false;

/**
 * How far a toolbar must move out to clear the tallest wrapped label among `handles`, in px: one
 * 16px line per word, plus the label's 4px padding and its 4px gap from the handle. 0 when no
 * label wraps onto more than one line.
 * The 8px holds only because the handle's 12px half-height cancels the toolbar's 12px rest; change
 * either and this must change too.
 * Only targets count: a node gives every source its add action, which draws the label under the
 * "+" instead, where it does not wrap. A target that draws an incoming "+" does the same, except
 * under smart handles, which have no target "+" and still wrap its label.
 */
export function getWrappedLabelClearance(
  handles: readonly {
    type: string;
    label?: string;
    labelWrap?: boolean;
    incomingAddButton?: boolean;
    showButton?: boolean;
    visible?: unknown;
  }[],
  { smartHandles = false }: { smartHandles?: boolean } = {}
): number {
  const lines = Math.max(
    0,
    ...handles
      .filter(
        (h) =>
          h.type === 'target' &&
          h.labelWrap &&
          h.label &&
          h.visible !== false &&
          (smartHandles || !drawsAddButton(h))
      )
      .map((h) => splitWrappedLabel(h.label ?? '').length)
  );
  return lines > 1 ? 8 + 16 * lines : 0;
}
