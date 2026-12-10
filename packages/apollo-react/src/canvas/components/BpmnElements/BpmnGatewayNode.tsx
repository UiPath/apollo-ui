import { memo } from 'react';
import { BpmnGlyphGatewayExclusive } from '../../../icons';
import { BpmnLabel } from './BpmnLabel';
import { BpmnNodeShell } from './BpmnNodeShell';
import { OutsideStatusBadge } from './BpmnStatusBadge';
import { GATEWAY_GLYPH } from './bpmn.glyphs';
import { type BpmnNodeProps, EXTERNAL_LABEL } from './bpmn.nodeParts';
import { DIAMOND_HALO, diamond } from './bpmn.outlines';
import { useBpmnToolbar } from './useBpmnToolbar';

/** Gateways: the diamond is a host-supplied outline, drawn by apollo's `BaseNodeOutline`. */
export const BpmnGatewayNode = memo(function BpmnGatewayNode(props: BpmnNodeProps) {
  const { id, type, data, selected, dragging, width = 48, height = 48 } = props;
  const toolbar = useBpmnToolbar('element', id, type, data);
  const GatewayGlyph = GATEWAY_GLYPH[type] ?? BpmnGlyphGatewayExclusive;

  return (
    <BpmnNodeShell
      id={id}
      data={data}
      selected={selected}
      dragging={dragging}
      width={width}
      height={height}
      outlinePath={diamond}
      haloClassName={DIAMOND_HALO}
      toolbar={toolbar}
      outside={
        <>
          <BpmnLabel
            nodeId={id}
            label={data.label}
            placement={EXTERNAL_LABEL[data.labelPlacement ?? 'bottom']}
            selected={selected}
            dragging={dragging}
          />
          {/* In the corner, clear of the top and right "+" and their hover bridges, so the pointer reaches it. */}
          <OutsideStatusBadge data={data} className="-top-3.5 -right-3.5" />
        </>
      }
    >
      {/* As BPMN draws them today: the exclusive X reads larger, so it is drawn smaller. */}
      <GatewayGlyph size={GatewayGlyph === BpmnGlyphGatewayExclusive ? 18 : 20} />
    </BpmnNodeShell>
  );
});
