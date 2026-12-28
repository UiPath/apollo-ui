import {
  type EdgeProps,
  type InternalNode,
  Position,
  type ReactFlowState,
  useStore,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { memo, useCallback, useMemo, useState } from 'react';
import { shallow } from 'zustand/shallow';
import { getNodeDimensions } from '../../utils/container';
import { useBaseCanvasModeOr, useIsConnectionReadOnly } from '../BaseCanvas';
import { edgeTargetStatusToEdgeColor } from '../Edges/EdgeUtils';
import { ARROW_OFFSETS, EDGE_CONSTANTS, EMPTY_WAYPOINTS } from '../Edges/shared/constants';
import { EditableEdgeLabel } from '../Edges/shared/EditableEdgeLabel';
import { shownEdgeStatus, useRunningDot } from '../Edges/shared/edgeStatus';
import { borderToAnchor } from '../Edges/shared/geometry';
import { useEdgeGeometry } from '../Edges/shared/hooks';
import {
  hostEdgeClass,
  useHostEdgeInteraction,
  useHostEdgeToolbar,
} from '../Edges/shared/hostEdge';
import {
  clampLabel,
  NO_OFFSET,
  placeToolbar,
  runsVertically,
  selectedLabelOffset,
  UNMEASURED_LABEL,
} from '../Edges/shared/placement';
import { EdgeArrow, EdgePath } from '../Edges/shared/primitives';
import { resolveEdgeColor } from '../Edges/shared/resolveEdgeColor';
import type { Point } from '../Edges/shared/types';
import { EdgeToolbar } from '../Toolbar/EdgeToolbar';
import { type StageEdgeData, useCaseActions } from './StageEdge.types';

// How far below the lower of its two ends a re-entry runs, 40px below the border it docks on.
const RE_ENTRY_DROP = 40 - EDGE_CONSTANTS.ARROW_OFFSET;
// How far before the arrow's tip the line stops, so its square end stays under the arrow even at
// 3px. The arrow is still wider than that there.
const LINE_SHORTFALL = 3;
// As Flow's edges widen when selected.
const SELECTED_WIDENING = EDGE_CONSTANTS.SELECTED_STROKE_WIDTH - EDGE_CONSTANTS.STROKE_WIDTH;

type Props = EdgeProps & {
  data?: StageEdgeData;
  /** The resting color, in place of Flow's edge color. */
  stroke?: string;
  /** The resting width, in place of Flow's; selection widens it as Flow's. */
  strokeWidth?: number;
  /** @deprecated The arrowhead is Flow's, at a fixed size. */
  arrowSize?: number;
};

type Docks = [fromX: number, fromY: number, toX: number, toY: number] | null;

const bottomCenter = (node: InternalNode) => {
  const { width, height } = getNodeDimensions(node);
  const { x, y } = node.internals.positionAbsolute;
  return [x + width / 2, y + height] as const;
};

/**
 * A re-entry connected to the side handles runs from the bottom center of one stage to the bottom
 * center of the other, which no handle marks, so it is read from the nodes. Compared shallowly, so
 * a move of any other node is no change.
 */
const selectBottomDocks =
  (source: string, target: string) =>
  (state: ReactFlowState): Docks => {
    const from = state.nodeLookup.get(source);
    const to = state.nodeLookup.get(target);
    return from && to ? [...bottomCenter(from), ...bottomCenter(to)] : null;
  };
const selectNoDocks = (): Docks => null;

function StageEdgeComponent({
  id,
  type,
  source,
  target,
  sourceX,
  sourceY,
  sourcePosition = Position.Right,
  targetX,
  targetY,
  targetPosition = Position.Left,
  selected,
  label: labelProp,
  data,
  style,
  stroke,
  strokeWidth,
}: Props) {
  const { edgeToolbar, renameEdge, moveEdgeLabel } = useCaseActions();
  const preview = data?.preview === true;
  const reEntry = data?.reEntry === true;
  // A preview takes no edits, as on a canvas that is not in design mode, nor does an edge whose
  // stages are both locked.
  const locked = useIsConnectionReadOnly(source, target);
  const canEdit = useBaseCanvasModeOr('design') === 'design' && !preview && !locked;
  const { isHovered, onMouseEnter, onMouseLeave, soleSelected } = useHostEdgeInteraction(selected);
  const [labelSize, setLabelSize] = useState(UNMEASURED_LABEL);

  // A re-entry connected through the stages' bottom handles already runs bottom to bottom.
  const fromBottom =
    reEntry && !(sourcePosition === Position.Bottom && targetPosition === Position.Bottom);
  const docks = useStore(
    useMemo(
      () => (fromBottom ? selectBottomDocks(source, target) : selectNoDocks),
      [fromBottom, source, target]
    ),
    shallow
  );
  // From xyflow's anchors apollo's edge geometry ends each line at the outer edge of its handle's
  // notch, which a connected stage keeps showing, as Flow's edges do. Docks read from the nodes
  // are on the border, as BPMN's, so they are moved out to where an anchor would be.
  const ends = useMemo(() => {
    const from = docks ? borderToAnchor(docks[0], docks[1], Position.Bottom) : null;
    const to = docks ? borderToAnchor(docks[2], docks[3], Position.Bottom) : null;
    const route =
      from && to
        ? {
            sourceX: from.x,
            sourceY: from.y,
            sourcePosition: Position.Bottom,
            targetX: to.x,
            targetY: to.y,
            targetPosition: Position.Bottom,
          }
        : { sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition };
    // A running case draws a re-entry being run back from its target to its source.
    if (!(reEntry && data?.reExit)) return route;
    return {
      sourceX: route.targetX,
      sourceY: route.targetY,
      sourcePosition: route.targetPosition,
      targetX: route.sourceX,
      targetY: route.sourceY,
      targetPosition: route.sourcePosition,
    };
  }, [
    docks,
    reEntry,
    data?.reExit,
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  ]);

  // Bottom to bottom, a route between two stages level with each other would run along their
  // borders, so it drops below the lower one first.
  const reEntryBends = useMemo(() => {
    if (ends.sourcePosition !== Position.Bottom || ends.targetPosition !== Position.Bottom)
      return EMPTY_WAYPOINTS;
    const y = Math.max(ends.sourceY, ends.targetY) + RE_ENTRY_DROP;
    return [
      { id: 're-entry-start', x: ends.sourceX, y },
      { id: 're-entry-end', x: ends.targetX, y },
    ];
  }, [ends]);

  // The geometry ends the line at the arrow's tip; it stops a little short, under the arrow.
  const tipInset = ARROW_OFFSETS[ends.targetPosition];
  const geometry = useEdgeGeometry({
    routing: 'waypoint',
    edgeId: id,
    sourceNodeId: source,
    targetNodeId: target,
    ...ends,
    targetX: ends.targetX - (tipInset.x * LINE_SHORTFALL) / EDGE_CONSTANTS.ARROW_OFFSET,
    targetY: ends.targetY - (tipInset.y * LINE_SHORTFALL) / EDGE_CONSTANTS.ARROW_OFFSET,
    waypoints: reEntryBends,
    enableSegments: false,
  });
  // Flow's arrow sits at the anchor the geometry was given.
  const arrowTarget = useMemo(
    () => ({ x: ends.targetX, y: ends.targetY }),
    [ends.targetX, ends.targetY]
  );

  const status = data && shownEdgeStatus(data);
  const color = resolveEdgeColor({
    selected,
    isHovered,
    suggestionType: data?.modification,
    previewEdge: preview,
    statusColor: status ? edgeTargetStatusToEdgeColor[status] : stroke,
  });
  const runningDot = useRunningDot(status, geometry.edgePath);
  const dimmed = data?.dimmed === true;

  const { config: toolbarConfig, enabled: toolbarEnabled } = useHostEdgeToolbar({
    edgeToolbar,
    id,
    type,
    data,
    selected,
    soleSelected,
    isHovered,
    locked,
  });

  // Text only: a label prop that isn't a string isn't drawn.
  const text = data?.label ?? (typeof labelProp === 'string' ? labelProp : undefined);
  const labelPlaceholder = canEdit && !!renameEdge && soleSelected && !text;
  const hasLabel = !!text || labelPlaceholder;

  // As BPMN's flows: the label on the path at rest and clear of it while the edge is selected, the
  // toolbar a fixed bar at the midpoint, moved off the label when they would meet.
  const midPoint = geometry.labelPoint;
  const vertical = useMemo(
    () => runsVertically(midPoint, geometry.pathPoints),
    [midPoint, geometry.pathPoints]
  );
  const storedLabelPoint = data?.labelPosition;
  const labelAnchor = storedLabelPoint ?? midPoint;
  const labelOffset = useMemo(
    () =>
      !storedLabelPoint && soleSelected ? selectedLabelOffset(vertical, labelSize) : NO_OFFSET,
    [storedLabelPoint, soleSelected, vertical, labelSize]
  );
  const constrainLabel = useCallback(
    (center: Point) => clampLabel(center, geometry.pathPoints),
    [geometry.pathPoints]
  );
  const toolbarPlacement = useMemo(() => {
    const labelCenter = { x: labelAnchor.x + labelOffset.x, y: labelAnchor.y + labelOffset.y };
    return placeToolbar(
      midPoint,
      vertical,
      hasLabel ? { center: labelCenter, ...labelSize } : null,
      toolbarConfig.actions.length
    );
  }, [midPoint, vertical, hasLabel, labelAnchor, labelOffset, labelSize, toolbarConfig]);
  // As on Flow's edges, a style's opacity reaches the path, arrow and running dot, and here the
  // selection outline too.
  const opacity = (style?.opacity as number | undefined) ?? 1;
  const pathStyle = useMemo(
    () =>
      strokeWidth === undefined
        ? style
        : { ...style, strokeWidth: selected ? strokeWidth + SELECTED_WIDENING : strokeWidth },
    [style, strokeWidth, selected]
  );

  // After every hook, so the edge keeps its state while it draws nothing.
  if (data?.hidden) return null;

  return (
    <>
      <g
        data-edge-hovered={isHovered || undefined}
        data-dimmed={dimmed || undefined}
        className={hostEdgeClass({ dimmed, preview })}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        <g opacity={opacity}>
          <EdgePath
            id={id}
            d={geometry.edgePath}
            color={color}
            selected={selected}
            strokeStyle={preview || reEntry ? 'dashed' : 'solid'}
            isReadOnly={!canEdit}
            style={pathStyle}
            // A host's width wins over xyflow's own stroke-width, as on BPMN's flows. Without one the
            // line is drawn as Flow's edges are.
            enforceStrokeWidth={strokeWidth !== undefined}
          />
          <EdgeArrow
            target={arrowTarget}
            angle={geometry.arrow.angle}
            offset={geometry.arrow.offset}
            color={color}
          />
          {runningDot}
        </g>

        {hasLabel && (
          <EditableEdgeLabel
            edgeId={id}
            x={labelAnchor.x}
            y={labelAnchor.y}
            offset={labelOffset}
            text={text}
            // The text stays muted unless a suggestion colors it, as on BPMN's flows.
            color={data?.modification ? color : undefined}
            selected={soleSelected}
            dimmed={dimmed}
            className={preview ? 'pointer-events-none' : undefined}
            onSizeChange={setLabelSize}
            onRename={canEdit ? renameEdge : undefined}
            onMove={canEdit ? moveEdgeLabel : undefined}
            constrain={constrainLabel}
          />
        )}
      </g>

      {toolbarEnabled && (
        <EdgeToolbar
          edgeId={id}
          visible
          positioning={toolbarPlacement.positioning}
          hoverBridge={toolbarPlacement.bridge}
          config={toolbarConfig}
          layout={toolbarPlacement.layout}
          variant="bar"
          onMouseEnter={onMouseEnter}
          onMouseLeave={onMouseLeave}
        />
      )}
    </>
  );
}

/**
 * A Case edge between stages and triggers, its line drawn as Flow's edges and its label and toolbar
 * as BPMN's flows: status and validation colors, a moving dot while in progress, modification
 * colors, preview and hidden states, a re-entry route, inline label editing and dragging, and a
 * host-built toolbar, through `CaseActionsProvider`.
 */
export const StageEdge = memo(StageEdgeComponent);
