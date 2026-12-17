import * as React from 'react';

import { cn } from '@/lib/index';

const KEYBOARD_STEP = 16;
const LARGE_KEYBOARD_STEP = 64;

interface AiSummaryResizeHandleProps {
  cardRef: React.RefObject<HTMLElement | null>;
  height: number | undefined;
  minHeight: number;
  maxHeight: number;
  label: string;
  onResize: (height: number) => void;
}

export function AiSummaryResizeHandle({
  cardRef,
  height,
  minHeight,
  maxHeight,
  label,
  onResize,
}: AiSummaryResizeHandleProps) {
  const [measuredHeight, setMeasuredHeight] = React.useState(minHeight);
  const drag = React.useRef<{ startY: number; startHeight: number } | null>(null);

  const measure = () => cardRef.current?.offsetHeight ?? minHeight;
  const clamp = (value: number) => Math.min(maxHeight, Math.max(minHeight, Math.round(value)));
  const current = height ?? measuredHeight;
  const reportedHeight = Math.round(current);

  React.useEffect(() => {
    const card = cardRef.current;
    if (height != null || card == null) return;
    setMeasuredHeight(card.offsetHeight);
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setMeasuredHeight(card.offsetHeight));
    observer.observe(card);
    return () => observer.disconnect();
  }, [cardRef, height]);

  const resizeTo = (next: number) => {
    const clamped = clamp(next);
    setMeasuredHeight(clamped);
    onResize(clamped);
  };

  const keyTargets: Record<string, () => number> = {
    ArrowDown: () => current + KEYBOARD_STEP,
    ArrowUp: () => current - KEYBOARD_STEP,
    PageDown: () => current + LARGE_KEYBOARD_STEP,
    PageUp: () => current - LARGE_KEYBOARD_STEP,
    Home: () => minHeight,
    End: () => maxHeight,
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: <hr> cannot take focus or a value, which a resize separator needs
    <div
      role="separator"
      tabIndex={0}
      aria-orientation="horizontal"
      aria-label={label}
      aria-valuenow={reportedHeight}
      aria-valuemin={Math.min(minHeight, reportedHeight)}
      aria-valuemax={Math.max(maxHeight, reportedHeight)}
      data-slot="ai-summary-resize-handle"
      className={cn(
        'group/resize absolute inset-x-0 bottom-0 z-10 flex h-2 cursor-ns-resize touch-none items-end justify-center outline-none',
        'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
      )}
      onFocus={() => setMeasuredHeight(measure())}
      onKeyDown={(event) => {
        const target = keyTargets[event.key];
        if (target == null) return;
        event.preventDefault();
        resizeTo(target());
      }}
      onPointerDown={(event) => {
        const startHeight = measure();
        drag.current = { startY: event.clientY, startHeight };
        setMeasuredHeight(startHeight);
        event.currentTarget.setPointerCapture?.(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (drag.current == null) return;
        resizeTo(drag.current.startHeight + event.clientY - drag.current.startY);
      }}
      onPointerUp={(event) => {
        drag.current = null;
        event.currentTarget.releasePointerCapture?.(event.pointerId);
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
    >
      <span
        aria-hidden
        className="mb-0.5 h-1 w-8 rounded-full bg-border opacity-0 transition-opacity group-hover/resize:opacity-100 group-focus-visible/resize:opacity-100"
      />
    </div>
  );
}
