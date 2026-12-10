import { memo } from 'react';
import { cx } from '../../utils/CssUtil';
import { BpmnLabel } from './BpmnLabel';
import { BpmnNodeShell } from './BpmnNodeShell';
import { ELEMENT_BORDER, ELEMENT_STATE_FILL } from './bpmn.elementState';
import { type BpmnNodeProps, tintsCardlessFill } from './bpmn.nodeParts';
import { useBpmnToolbar } from './useBpmnToolbar';

/** Group: a dashed frame with apollo's border and selection tokens. */
export const BpmnGroupNode = memo(function BpmnGroupNode(props: BpmnNodeProps) {
  const { id, type, data, selected, dragging, width = 300, height = 300 } = props;
  const toolbar = useBpmnToolbar('container', id, type, data);

  return (
    <BpmnNodeShell
      id={id}
      data={data}
      selected={selected}
      dragging={dragging}
      width={width}
      height={height}
      frame={false}
      connectable={false}
      resizable
      haloClassName="inset-0 rounded-lg"
      toolbar={toolbar}
    >
      <div
        className={cx(
          'h-full w-full rounded-lg border-2 border-dashed',
          ELEMENT_BORDER,
          tintsCardlessFill(data) && ELEMENT_STATE_FILL
        )}
      >
        <BpmnLabel
          nodeId={id}
          label={data.label}
          placement="top-left"
          selected={selected}
          dragging={dragging}
        />
      </div>
    </BpmnNodeShell>
  );
});
