import { useId, useRef, useState } from 'react';
import { generateUuid } from '../../utils/generate-uuid';
import { CalloutCard } from './CalloutCard';
import { CalloutPicker } from './CalloutPicker';
import type { CanvasCalloutsProps } from './CanvasCallouts.types';
import { useCalloutPlacements } from './useCalloutPlacements';

/**
 * Cards on the canvas that show parts of the diagram larger, while the whole diagram stays in view.
 * Render it as a child of `BaseCanvas` or of any `ReactFlow`, with the same `nodeTypes` and
 * `edgeTypes`.
 *
 * A card follows the zoom of the canvas and hides when the diagram is almost as large as the card
 * shows it. Zoom and pan inside a card change only that card. The content is live and passive: it
 * draws the canvas's current nodes and edges, and cannot change them.
 *
 * The host owns the button that lets the user open a callout: set `picking` while it is on.
 */
export function CanvasCallouts({
  nodeTypes,
  edgeTypes,
  callouts,
  onCalloutsChange,
  picking = false,
  onPickingChange,
  renderOverlay,
}: CanvasCalloutsProps) {
  const layerId = useId();
  const layerRef = useRef<HTMLDivElement>(null);
  const placements = useCalloutPlacements(callouts, layerRef);
  const [openedByUser, setOpenedByUser] = useState<string>();

  const openCallout = (nodeIds: string[]) => {
    const id = generateUuid();
    setOpenedByUser(id);
    onCalloutsChange([...callouts, { id, nodeIds }]);
    onPickingChange?.(false);
  };

  return (
    // Above the diagram and below React Flow's panels, so the controls of the canvas stay in reach.
    <div
      ref={layerRef}
      data-testid="canvas-callouts"
      className="pointer-events-none absolute inset-0 z-4 overflow-hidden"
    >
      {callouts.map((callout, index) => {
        const placement = placements.get(callout.id);
        return (
          placement && (
            <CalloutCard
              key={callout.id}
              callout={callout}
              flowId={`callout-${layerId}-${callout.id}`}
              number={index + 1}
              placement={placement}
              focusOnOpen={callout.id === openedByUser}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              renderOverlay={renderOverlay}
              onMove={(position) =>
                onCalloutsChange(
                  callouts.map((other) => (other === callout ? { ...callout, position } : other))
                )
              }
              onClose={() => onCalloutsChange(callouts.filter((other) => other !== callout))}
            />
          )
        );
      })}
      {picking && <CalloutPicker onPick={openCallout} onCancel={() => onPickingChange?.(false)} />}
    </div>
  );
}
