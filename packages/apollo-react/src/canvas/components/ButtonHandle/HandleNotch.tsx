import { Circle, type LucideIcon, X } from 'lucide-react';
import type {
  HandleNotchColor,
  HandleNotchIcon,
  HandleNotchStyle,
} from '../../schema/node-definition/handle';
import { cx } from '../../utils/CssUtil';

export type HandleType = 'artifact' | 'input' | 'output';

const getNotchWidth = (handleType: HandleType, isVertical?: boolean): string => {
  if (handleType === 'input' && !isVertical) return 'w-2';
  if (handleType === 'artifact') return 'w-2.5';
  return 'w-3';
};

const getNotchHeight = (handleType: HandleType, isVertical?: boolean): string => {
  if (handleType === 'input' && isVertical) return 'h-2';
  if (handleType === 'artifact') return 'h-2.5';
  return 'h-3';
};

// The ring parts the dot from an edge or border running under it.
const COMPACT_SHOWN = 'border-(--canvas-background) bg-brand';

const NOTCH_COLOR_CLASSES: Record<HandleNotchColor, string> = {
  default: 'border-foreground-muted text-foreground-muted',
  info: 'border-info text-info',
  warning: 'border-warning text-warning',
  error: 'border-error text-error',
  success: 'border-success text-success',
};

const NOTCH_ICONS: Record<
  HandleNotchIcon,
  { Icon: LucideIcon; className: string; filled?: boolean }
> = {
  dot: { Icon: Circle, className: 'size-1.5', filled: true },
  cross: { Icon: X, className: 'size-2' },
};

/** A ring with a dot or a cross, drawn instead of the default notch. */
const StyledNotch = ({ notch, showNotch }: { notch: HandleNotchStyle; showNotch?: boolean }) => {
  const color = notch.color ?? 'default';
  const { Icon, className, filled } = NOTCH_ICONS[notch.icon];
  return (
    <div
      data-handle-notch={notch.icon}
      data-handle-notch-color={color}
      className={cx(
        // Above the "+" button's stem, which is drawn after it.
        'pointer-events-none relative z-10 flex size-3.5 items-center justify-center rounded-full border-2 bg-surface',
        'transition-colors duration-250 ease-in-out',
        showNotch
          ? NOTCH_COLOR_CLASSES[color]
          : 'border-transparent bg-transparent text-transparent'
      )}
    >
      <Icon
        aria-hidden
        className={className}
        strokeWidth={3}
        fill={filled ? 'currentColor' : 'none'}
      />
    </div>
  );
};

export const HandleNotch = ({
  handleType,
  isVertical,
  selected,
  hovered,
  showNotch,
  size = 'default',
  notch,
}: {
  handleType: HandleType;
  isVertical?: boolean;
  selected: boolean;
  hovered?: boolean;
  showNotch?: boolean;
  /**
   * `compact` draws a 6px dot in a 2px ring of the canvas background, 10px in all, growing by 2px
   * while hovered, whatever `handleType`.
   */
  size?: 'default' | 'compact';
  /** Notch style, drawn instead of the default notch whatever `handleType`, `size` or hover. */
  notch?: HandleNotchStyle;
}) => {
  if (notch) return <StyledNotch notch={notch} showNotch={showNotch} />;
  const isActive = selected || hovered;
  const compact = size === 'compact';
  return (
    <div
      // Shown and hidden by fading its colours to transparent, not its opacity. An opacity transition puts the notch on
      // its own compositing layer, and WebKit then redraws the whole zoomed canvas on another layer while it runs, so
      // every label on the canvas changes weight on each node hover in Studio Desktop (MST-19158).
      className={cx(
        'border-2 pointer-events-none transition-colors duration-250 ease-in-out',
        compact
          ? cx('rounded-full', hovered ? 'size-3' : 'size-2.5')
          : cx(
              getNotchWidth(handleType, isVertical),
              getNotchHeight(handleType, isVertical),
              handleType === 'artifact' || handleType === 'input' ? 'rounded-none' : 'rounded-full',
              handleType === 'artifact' && 'rotate-45'
            ),
        !showNotch
          ? 'border-transparent bg-transparent'
          : compact
            ? COMPACT_SHOWN
            : isActive
              ? 'border-brand bg-brand'
              : 'border-border bg-surface'
      )}
    />
  );
};
