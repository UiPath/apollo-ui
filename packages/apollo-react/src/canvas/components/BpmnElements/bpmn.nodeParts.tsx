import type { NodeProps, Position } from '@uipath/apollo-react/canvas/xyflow/react';
import { cx } from '../../utils/CssUtil';
import type { NodeAdornments } from '../BaseNode/BaseNode.types';
import { BaseBadgeSlot } from '../BaseNode/BaseNodeBadgeSlot';
import {
  ADORNMENT_SLOT_POSITIONS,
  ADORNMENT_SLOT_SHAPES,
} from '../ContainerNode/ContainerNode.constants';
import { resolveElementState } from './bpmn.elementState';
import type { BpmnAdornments, BpmnNode, BpmnNodeData } from './bpmn.model';

export type BpmnNodeProps = NodeProps<BpmnNode>;

type Corner = keyof NodeAdornments;

/** An activity's `inside` badges, each in a corner `BaseBadgeSlot` 2px in, widening for several. */
export function InsideAdornments({ adornments }: { adornments: NodeAdornments }) {
  return ADORNMENT_SLOT_POSITIONS.map(
    (corner) =>
      adornments[corner] && (
        <BaseBadgeSlot key={corner} position={ADORNMENT_SLOT_SHAPES[corner]} inset={2} grow>
          {adornments[corner]}
        </BaseBadgeSlot>
      )
  );
}

// Sized to the badge, so only the badge takes the pointer and the "+" bridges stay reachable.
// Above the handles and their "+", which grow past it on a selected node zoomed out.
const OUTSIDE_SLOT = 'pointer-events-auto absolute z-30 flex items-center leading-0';

// The same on every shape and corner: 8px out, so the badge sits over the corner.
const OUTSIDE_CORNER: Record<Corner, string> = {
  topLeft: '-top-2 -left-2',
  topRight: '-top-2 -right-2',
  bottomLeft: '-bottom-2 -left-2',
  bottomRight: '-bottom-2 -right-2',
};

/** Any element's `outside` badges, over its corners and beside its left edge. */
export function OutsideAdornments({
  adornments,
}: {
  adornments: NonNullable<BpmnAdornments['outside']>;
}) {
  return (
    <>
      {ADORNMENT_SLOT_POSITIONS.map(
        (corner) =>
          adornments[corner] && (
            <span
              key={corner}
              data-bpmn-adornment={`outside-${corner}`}
              className={cx(OUTSIDE_SLOT, OUTSIDE_CORNER[corner])}
            >
              {adornments[corner]}
            </span>
          )
      )}
      {adornments.left && (
        <span
          data-bpmn-adornment="outside-left"
          className={cx(OUTSIDE_SLOT, 'top-1/2 right-[calc(100%+6px)] -translate-y-1/2')}
        >
          {adornments.left}
        </span>
      )}
    </>
  );
}

export const NO_ADD: Position[] = [];
export const EXTERNAL_LABEL = {
  bottom: 'below',
  top: 'above',
  left: 'left',
  right: 'right',
} as const;

export const Ring = ({ className }: { className: string }) => (
  <span
    className={cx('pointer-events-none absolute rounded-[inherit] border-inherit', className)}
  />
);

export const SELECTED_FILL = 'bg-[color-mix(in_srgb,var(--canvas-primary),transparent_95%)]';
// Only states that set the fill variable, or an unset one would replace the element's own fill.
export const tintsFill = (data: BpmnNodeData) => resolveElementState(data).tintsFill;
// A modification sets the fill too, whatever the drop state.
export const tintsCardlessFill = (data: BpmnNodeData) => tintsFill(data) || !!data.modification;
