import { Button } from '@uipath/apollo-wind';
import { memo } from 'react';
import { BpmnGlyphMarkerSubProcess } from '../../../icons';
import { cx } from '../../utils/CssUtil';
import { CanvasIcon } from '../../utils/icon-registry';
import { BaseBadgeSlot } from '../BaseNode/BaseNodeBadgeSlot';
import { BpmnLabel } from './BpmnLabel';
import { BpmnNodeShell } from './BpmnNodeShell';
import { Badge, hasStatus, StatusBadge } from './BpmnStatusBadge';
import { ELEMENT_GLYPH } from './bpmn.elementState';
import { LOOP_GLYPH, TASK_GLYPH } from './bpmn.glyphs';
import { useBpmnActions, useBpmnStrings } from './bpmn.model';
import { type BpmnNodeProps, Ring } from './bpmn.nodeParts';
import { useBpmnToolbar } from './useBpmnToolbar';

// Flow's 6px inset crowds the label on a 100x80 task.
const BADGE_INSET = 2;

/** Tasks, call activity, collapsed and expanded sub-process on `BaseContainer` + `BaseBadgeSlot`. */
export const BpmnActivityNode = memo(function BpmnActivityNode(props: BpmnNodeProps) {
  const { id, type, data, selected, dragging, width = 100, height = 80 } = props;
  const isSubProcess = type === 'bpmn:SubProcess';
  const isExpanded = isSubProcess && data.isExpanded === true;
  const isCollapsed = isSubProcess && !isExpanded;
  const toolbar = useBpmnToolbar('activity', id, type, data);
  const { view } = useBpmnActions();
  const strings = useBpmnStrings();
  const TaskGlyph = TASK_GLYPH[type];
  const LoopGlyph = data.loopCharacteristics && LOOP_GLYPH[data.loopCharacteristics];

  return (
    <BpmnNodeShell
      id={id}
      data={data}
      selected={selected}
      dragging={dragging}
      width={width}
      height={height}
      borderStyle={data.triggeredByEvent ? 'dashed' : 'solid'}
      // An event sub-process's dashes read as dots at 1px.
      borderWidth={data.triggeredByEvent ? 2 : undefined}
      overlay={
        isCollapsed &&
        view && (
          // As in BPMN today: top-center, shown while the node is hovered or selected.
          <Button
            size="3xs"
            aria-label={data.label ? `${strings.view} ${data.label}` : strings.view}
            data-testid={`drill-down-button-${id}`}
            onClick={(event) => {
              event.stopPropagation();
              view(id);
            }}
            className={cx(
              'nodrag nopan pointer-events-auto absolute top-1 left-1/2 h-auto -translate-x-1/2 gap-0.5 rounded-[3px] px-2 py-0.5 text-[11px] leading-[11px] transition-opacity [&_svg]:size-2.5 group-hover/bpmn-node:opacity-100 focus-visible:opacity-100',
              selected ? 'opacity-100' : 'opacity-0'
            )}
          >
            {strings.view}
            <CanvasIcon icon="chevron-down" size={10} />
          </Button>
        )
      }
      resizable={isExpanded}
      toolbar={toolbar}
    >
      {type === 'bpmn:CallActivity' && <Ring className="-inset-px border-[5px]" />}
      {(data.icon || TaskGlyph) && (
        <BaseBadgeSlot position="top-left" inset={BADGE_INSET}>
          {data.icon ?? (TaskGlyph && <TaskGlyph size={16} />)}
        </BaseBadgeSlot>
      )}
      {hasStatus(data) && (
        <BaseBadgeSlot position="top-right" inset={BADGE_INSET}>
          <StatusBadge data={data} />
        </BaseBadgeSlot>
      )}
      {data.mocked && (
        <BaseBadgeSlot position="bottom-left" inset={BADGE_INSET}>
          <Badge label={strings.mocked} tooltip={strings.mocked}>
            <CanvasIcon icon="flask-conical" size={14} />
          </Badge>
        </BaseBadgeSlot>
      )}
      {data.connected && (
        <BaseBadgeSlot position="bottom-right" inset={BADGE_INSET}>
          <CanvasIcon icon="plug" size={14} />
        </BaseBadgeSlot>
      )}
      <BpmnLabel
        nodeId={id}
        label={data.label}
        placement={isExpanded ? 'top' : 'inside'}
        selected={selected}
        dragging={dragging}
      />
      {(LoopGlyph || isCollapsed) && (
        // No apollo slot for bottom-center markers yet.
        <div
          className={cx('absolute bottom-1 left-1/2 flex -translate-x-1/2 gap-1', ELEMENT_GLYPH)}
        >
          {LoopGlyph && <LoopGlyph size={14} />}
          {isCollapsed && <BpmnGlyphMarkerSubProcess size={14} />}
        </div>
      )}
    </BpmnNodeShell>
  );
});
