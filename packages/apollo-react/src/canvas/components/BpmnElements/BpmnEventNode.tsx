import { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import { memo } from 'react';
import { cx } from '../../utils/CssUtil';
import { BpmnLabel } from './BpmnLabel';
import { BpmnNodeShell } from './BpmnNodeShell';
import { EVENT_GLYPH } from './bpmn.glyphs';
import { type BpmnNodeProps, EXTERNAL_LABEL, NO_ADD, Ring } from './bpmn.nodeParts';
import { useBpmnToolbar } from './useBpmnToolbar';

// As in BPMN today, a start event only adds onward, which also keeps a "+" off its label.
const START_ADD = [Position.Right];

/** Start, intermediate catch/throw, boundary and end events on `BaseContainer shape="circle"`. */
export const BpmnEventNode = memo(function BpmnEventNode(props: BpmnNodeProps) {
  const { id, type, data, selected, dragging, width = 36, height = 36 } = props;
  const isEnd = type === 'bpmn:EndEvent';
  const isStart = type === 'bpmn:StartEvent';
  const isIntermediate = !isEnd && !isStart;
  const throwing = isEnd || type === 'bpmn:IntermediateThrowEvent';
  // A link throw jumps to its catch, so nothing follows it, as nothing follows an end.
  const leadsNowhere = isEnd || (throwing && data.eventDefinition === 'link');
  const toolbar = useBpmnToolbar(id, type, data);
  // Optional chaining, since a host can pass a definition this family draws no glyph for.
  const EventGlyph =
    data.eventDefinition && EVENT_GLYPH[data.eventDefinition]?.[throwing ? 'throwing' : 'catching'];

  return (
    <BpmnNodeShell
      id={id}
      data={data}
      selected={selected}
      dragging={dragging}
      width={width}
      height={height}
      shape="circle"
      radius="50%"
      borderStyle={data.nonInterrupting ? 'dashed' : 'solid'}
      addSides={leadsNowhere ? NO_ADD : isStart ? START_ADD : undefined}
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
      {isIntermediate && (
        <Ring className={cx('inset-[2px] border', data.nonInterrupting && 'border-dashed')} />
      )}
      {isEnd && <Ring className="-inset-px border-[4px]" />}
      {/* A host icon, say for a queue trigger, stands in for the definition's glyph. */}
      {data.icon ?? (EventGlyph && <EventGlyph size={18} />)}
    </BpmnNodeShell>
  );
});
