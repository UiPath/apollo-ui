import { memo } from 'react';
import { BpmnGlyphMarkerParallel } from '../../../icons';
import { cx } from '../../utils/CssUtil';
import { BpmnLabel } from './BpmnLabel';
import { BpmnNodeShell } from './BpmnNodeShell';
import { ModificationBadge } from './BpmnStatusBadge';
import {
  ELEMENT_BORDER,
  ELEMENT_GLYPH,
  ELEMENT_STATE_FILL,
  showsModification,
} from './bpmn.elementState';
import { type BpmnNodeProps, NO_ADD, SELECTED_FILL, tintsFill } from './bpmn.nodeParts';
import { useBpmnToolbar } from './useBpmnToolbar';

// As BPMN selects a pool or lane today: a primary outline, and a tint.
const SELECTED_OUTLINE = 'outline-2 outline-(--canvas-primary)';

/**
 * Pool and lane: transparent bands, so the canvas shows through and only the borders and header
 * read. apollo has no band container, so these are drawn with its border tokens; handles (message
 * flows), toolbar, resize and label editing are the shared parts.
 */
export const BpmnSwimlaneNode = memo(function BpmnSwimlaneNode(props: BpmnNodeProps) {
  const { id, type, data, selected, dragging, width = 600, height = 250 } = props;
  const isPool = type === 'bpmn:Participant';
  const toolbar = useBpmnToolbar('container', id, type, data);
  const vertical = data.isHorizontal === false;
  const blackBox = isPool && data.isEmpty === true;
  const divided = !isPool && (data.laneIndex ?? 0) > 0;
  // Outlined all round in the modification's color, at twice the width, as BPMN diffs mark bands.
  const modified = showsModification(data);

  return (
    <BpmnNodeShell
      id={id}
      data={data}
      selected={selected}
      dragging={dragging}
      width={width}
      height={height}
      frame={false}
      connectable={isPool}
      addSides={NO_ADD}
      resizable={isPool}
      toolbar={toolbar}
      toolbarOnHover={false}
    >
      <div
        className={cx(
          'relative flex h-full w-full',
          ELEMENT_BORDER,
          vertical && 'flex-col',
          isPool && 'rounded-lg',
          modified
            ? 'border-2'
            : // Each lane is alone in its shell, so the divider comes from its index, not a sibling.
              cx(isPool && 'border', divided && (vertical ? 'border-l' : 'border-t')),
          // Just inside the band, over its border, as BPMN draws it today.
          selected && [SELECTED_OUTLINE, '-outline-offset-2'],
          tintsFill(data) ? ELEMENT_STATE_FILL : selected && SELECTED_FILL
        )}
      >
        {blackBox ? (
          <BpmnLabel
            nodeId={id}
            label={data.label}
            placement="center"
            selected={selected}
            dragging={dragging}
          />
        ) : (
          <div
            className={cx('shrink-0', ELEMENT_BORDER, vertical ? 'h-7 border-b' : 'w-7 border-r')}
          >
            <BpmnLabel
              nodeId={id}
              label={data.label}
              placement={vertical ? 'header-top' : 'header'}
              selected={selected}
              dragging={dragging}
            />
          </div>
        )}
        {isPool && data.multiplicity && (
          <span
            data-bpmn-multiplicity
            className={cx(
              'pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2',
              ELEMENT_GLYPH
            )}
          >
            <BpmnGlyphMarkerParallel size={14} />
          </span>
        )}
        {modified && data.modification && (
          <span
            data-bpmn-status
            className="pointer-events-none absolute -top-2.5 -right-2.5 leading-0"
          >
            <ModificationBadge modification={data.modification} />
          </span>
        )}
      </div>
    </BpmnNodeShell>
  );
});
