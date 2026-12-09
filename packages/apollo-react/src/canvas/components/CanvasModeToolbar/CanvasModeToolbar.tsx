import { memo } from 'react';
import type { ReactNode } from 'react';
import { Row, cn } from '@uipath/apollo-wind';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const CANVAS_MODE_TOOLBAR_HEIGHT = 48;

// Compact density: the bar is the host toolbar button size + 2 * 4px. Without a host value it is 48px.
const CANVAS_MODE_TOOLBAR_HEIGHT_CSS = `min(${CANVAS_MODE_TOOLBAR_HEIGHT}px, calc(var(--apollo-toolbar-button-size, ${CANVAS_MODE_TOOLBAR_HEIGHT - 8}px) + 8px))`;

export const TOOLBAR_ICON_BUTTON_CLASS =
  'text-foreground-muted hover:bg-surface-hover hover:text-foreground [&_svg]:size-[min(calc(var(--spacing)*5),var(--apollo-toolbar-icon-size,calc(var(--spacing)*5)))] [&_svg]:transition-all hover:[&_svg]:size-[min(calc(var(--spacing)*6),calc(var(--apollo-toolbar-icon-size,calc(var(--spacing)*5))_+_4px))] disabled:hover:[&_svg]:size-[min(calc(var(--spacing)*5),var(--apollo-toolbar-icon-size,calc(var(--spacing)*5)))] aria-disabled:hover:bg-transparent aria-disabled:hover:text-foreground-muted aria-disabled:hover:[&_svg]:size-[min(calc(var(--spacing)*5),var(--apollo-toolbar-icon-size,calc(var(--spacing)*5)))]';

// ---------------------------------------------------------------------------
// CountBadge
// ---------------------------------------------------------------------------

export const CountBadge = memo(function CountBadge({
  count,
  variant = 'default',
}: {
  count: number;
  variant?: 'default' | 'destructive';
}) {
  if (count <= 0) return null;
  return (
    <span
      className={`absolute -top-1 -right-1 min-w-[16px] h-4 px-1 text-[length:var(--font-xs-size,10px)] font-medium rounded-full flex items-center justify-center ${
        variant === 'destructive'
          ? 'bg-destructive text-destructive-foreground'
          : 'bg-muted text-muted-foreground'
      }`}
    >
      {count}
    </span>
  );
});

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export interface CanvasModeToolbarProps {
  children?: ReactNode;
  className?: string;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const CanvasModeToolbar = memo(function CanvasModeToolbar({
  children,
  className,
}: CanvasModeToolbarProps) {
  return (
    <Row
      data-testid="canvas-toolbar"
      className={cn(
        'gap-2 items-center rounded-2xl border border-border-subtle bg-surface-raised text-foreground px-2.5 backdrop-blur-sm shadow-lg',
        className
      )}
      style={{ height: CANVAS_MODE_TOOLBAR_HEIGHT_CSS }}
    >
      {children}
    </Row>
  );
});
