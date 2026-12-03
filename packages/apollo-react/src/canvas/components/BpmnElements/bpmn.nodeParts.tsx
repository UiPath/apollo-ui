import type { NodeProps, Position } from '@uipath/apollo-react/canvas/xyflow/react';
import { cx } from '../../utils/CssUtil';
import { resolveElementState } from './bpmn.elementState';
import type { BpmnNode, BpmnNodeData } from './bpmn.model';

export type BpmnNodeProps = NodeProps<BpmnNode>;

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
