import { memo } from 'react';
import { cx } from '../../utils/CssUtil';
import { BpmnLabel } from './BpmnLabel';
import { BpmnNodeShell } from './BpmnNodeShell';
import { ELEMENT_BORDER, ELEMENT_STATE_FILL } from './bpmn.elementState';
import { useBpmnStrings } from './bpmn.model';
import { type BpmnNodeProps, NO_ADD, SELECTED_FILL, tintsCardlessFill } from './bpmn.nodeParts';
import { useBpmnToolbar } from './useBpmnToolbar';

/** Text annotation: no apollo card applies, so only handles, toolbar and label are shared. */
export const BpmnTextAnnotationNode = memo(function BpmnTextAnnotationNode(props: BpmnNodeProps) {
  const { id, type, data, selected, dragging, width = 100, height = 40 } = props;
  const toolbar = useBpmnToolbar(id, type, data);
  const strings = useBpmnStrings();

  return (
    <BpmnNodeShell
      id={id}
      data={data}
      selected={selected}
      dragging={dragging}
      width={width}
      height={height}
      frame={false}
      // Associations still attach to it, but it never offers to start one.
      connectable="anchors"
      addSides={NO_ADD}
      haloClassName="inset-0"
      resizable
      toolbar={toolbar}
    >
      <div
        className={cx(
          'relative h-full w-full',
          tintsCardlessFill(data) ? ELEMENT_STATE_FILL : selected && SELECTED_FILL
        )}
      >
        {/* The bracket, as BPMN draws it today. */}
        <span
          className={cx(
            'absolute inset-y-0 left-0 w-[min(20%,12px)] border-y-2 border-l-2',
            ELEMENT_BORDER
          )}
        />
        <BpmnLabel
          nodeId={id}
          label={data.label}
          placement="annotation"
          selected={selected}
          dragging={dragging}
          unclamped
          placeholder={strings.annotationPlaceholder}
        />
      </div>
    </BpmnNodeShell>
  );
});
