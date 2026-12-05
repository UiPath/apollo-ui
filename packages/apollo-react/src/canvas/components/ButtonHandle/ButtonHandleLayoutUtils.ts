import { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import type { CSSProperties } from 'react';
import { GRID_SPACING } from '../../constants';
import { HANDLE_CROSS_AXIS_SIZE_PX, HANDLE_EDGE_COVERAGE_RATIO } from './ButtonHandleStyleUtils';
import type { HandleButtonPortal } from './HandleButton';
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

const QUADRANT_CLIP_PATH: Record<Position, string> = {
  [Position.Top]: 'polygon(50% 50%, 0% 0%, 100% 0%)',
  [Position.Right]: 'polygon(50% 50%, 100% 0%, 100% 100%)',
  [Position.Bottom]: 'polygon(50% 50%, 100% 100%, 0% 100%)',
  [Position.Left]: 'polygon(50% 50%, 0% 100%, 0% 0%)',
};

/** `clip-path` limiting a node-filling handle to its `hitRegion`. */
export const getHandleHitRegionClipPath = (
  position: Position,
  hitRegion: 'strip' | 'quadrant' = 'strip'
): string => {
  if (hitRegion === 'quadrant') return QUADRANT_CLIP_PATH[position];
  const rest = `calc(100% - ${HIT_REGION_DEPTH_PX}px)`;
  switch (position) {
    case Position.Top:
      return `inset(0 0 ${rest} 0)`;
    case Position.Right:
      return `inset(0 0 0 ${rest})`;
    case Position.Bottom:
      return `inset(${rest} 0 0 0)`;
    default:
      return `inset(0 ${rest} 0 0)`;
  }
};

/**
 * The handles whose label a `stackLabels` group draws one row further out: every second label drawn
 * beside its handle, on a top or bottom side, in the order given. Renderers and toolbar clearance
 * both read it, so the toolbar always clears the rows the labels actually take.
 * `besideLabelIds` lists only handles that draw their label beside them: a source with an add
 * action draws its label under the "+" instead, so it takes no turn.
 */
export function getStaggeredLabelIds(
  besideLabelIds: readonly string[],
  position: Position | `${Position}`,
  stackLabels: boolean | undefined
): Set<string> {
  if (!stackLabels || (position !== Position.Top && position !== Position.Bottom)) return new Set();
  return new Set(besideLabelIds.filter((_, i) => i % 2 === 1));
}
