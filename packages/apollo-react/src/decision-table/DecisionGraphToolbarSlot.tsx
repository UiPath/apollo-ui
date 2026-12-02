import type React from 'react';
import { useLayoutEffect, useRef, useState } from 'react';
import { GRAPH_TOOLBAR_INSET_PX, GRAPH_TOOLBAR_SLOT_CLASS } from './decisionGraphStyles';

export interface DecisionGraphToolbarSlotProps {
  /** The host's control, floating top-right. */
  toolbar: React.ReactNode;
  /** The scroller the slot floats over, null until it mounts. */
  scroller: HTMLElement | null;
  /** How far the slot reaches in, in px from the scroller's content right edge. */
  onToolbarEnd: (px: number) => void;
}

/** The host's toolbar, floating top-right clear of the scroller's scrollbar. */
export const DecisionGraphToolbarSlot: React.FC<DecisionGraphToolbarSlotProps> = ({
  toolbar,
  scroller,
  onToolbarEnd,
}) => {
  const slotRef = useRef<HTMLDivElement>(null);
  const [gutter, setGutter] = useState(0);
  useLayoutEffect(() => {
    const slot = slotRef.current;
    if (!slot || !scroller) return;
    const measure = () => {
      setGutter(scroller.offsetWidth - scroller.clientWidth);
      onToolbarEnd(GRAPH_TOOLBAR_INSET_PX + slot.offsetWidth);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(slot);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [scroller, onToolbarEnd]);
  return (
    <div
      ref={slotRef}
      className={GRAPH_TOOLBAR_SLOT_CLASS}
      style={{ right: GRAPH_TOOLBAR_INSET_PX + gutter }}
    >
      {toolbar}
    </div>
  );
};
