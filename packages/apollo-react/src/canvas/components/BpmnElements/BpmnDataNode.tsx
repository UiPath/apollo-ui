import { memo } from 'react';
import { CanvasIcon } from '../../utils/icon-registry';
import { BpmnLabel } from './BpmnLabel';
import { BpmnNodeShell } from './BpmnNodeShell';
import { type BpmnNodeProps, EXTERNAL_LABEL, NO_ADD } from './bpmn.nodeParts';
import { dataObject, dataStore } from './bpmn.outlines';
import { useBpmnToolbar } from './useBpmnToolbar';

/** Data object, input, output and store: borderless shapes via a host-supplied outline. */
export const BpmnDataNode = memo(function BpmnDataNode(props: BpmnNodeProps) {
  const { id, type, data, selected, dragging, width = 36, height = 50 } = props;
  const toolbar = useBpmnToolbar('element', id, type, data);
  const direction = type === 'bpmn:DataInput' || type === 'bpmn:DataOutput';

  return (
    <BpmnNodeShell
      id={id}
      data={data}
      selected={selected}
      dragging={dragging}
      width={width}
      height={height}
      outlinePath={type === 'bpmn:DataStoreReference' ? dataStore : dataObject}
      // As BPMN draws these today: a 2px outline at the box's edge, and a halo around the box.
      borderWidth={2}
      haloClassName="inset-0"
      addSides={NO_ADD}
      toolbar={toolbar}
      outside={
        <BpmnLabel
          nodeId={id}
          label={data.label}
          placement={EXTERNAL_LABEL[data.labelPlacement ?? 'bottom']}
          selected={selected}
          dragging={dragging}
        />
      }
    >
      {direction && (
        <span className="absolute top-1 left-1">
          <CanvasIcon
            icon="arrow-big-right"
            size={16}
            fill={type === 'bpmn:DataOutput' ? 'currentColor' : undefined}
          />
        </span>
      )}
    </BpmnNodeShell>
  );
});
