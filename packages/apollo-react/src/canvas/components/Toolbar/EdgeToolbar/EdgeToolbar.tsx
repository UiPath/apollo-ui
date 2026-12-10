import { EdgeLabelRenderer, ViewportPortal } from '@uipath/apollo-react/canvas/xyflow/react';
import { AnimatePresence, motion } from 'motion/react';
import { memo, useMemo } from 'react';
import { CanvasInlineButton } from '../../ButtonHandle/CanvasInlineButton';
import { ToolbarButton } from '../shared/ToolbarButton';
import { TOOLBAR_CONTAINER_CLASS } from '../shared/toolbarStyles';
import { useActionHover } from '../shared/useActionHover';
import type { EdgeToolbarActionItem, EdgeToolbarProps } from './EdgeToolbar.types';

type ButtonProps = {
  action: EdgeToolbarActionItem;
  edgeId: string;
  pathPosition: { x: number; y: number };
};

const InlineButton = ({ action, edgeId, pathPosition }: ButtonProps) => {
  const { onHoverChange } = action;
  const hoverProps = useActionHover(
    onHoverChange && ((hovered) => onHoverChange(edgeId, hovered)),
    action.disabled
  );
  return (
    <CanvasInlineButton
      aria-label={action.label ?? action.id}
      data-testid={action.testId}
      aria-expanded={action.isExpanded}
      disabled={action.disabled}
      icon={action.icon ?? 'plus'}
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        if (!action.disabled) {
          action.onAction(edgeId, pathPosition, e.currentTarget);
        }
      }}
      {...hoverProps}
    />
  );
};

const BarButton = ({ action, edgeId, pathPosition }: ButtonProps) => {
  const { onHoverChange } = action;
  return (
    <ToolbarButton
      action={{
        ...action,
        // As the inline button: an icon-only action keeps a name, and with it a tooltip.
        label: action.label ?? action.id,
        onAction: (_, trigger) => action.onAction(edgeId, pathPosition, trigger),
        onHoverChange: undefined,
        onClick: (trigger) => action.onAction(edgeId, pathPosition, trigger),
        onHover: onHoverChange && ((hovered) => onHoverChange(edgeId, hovered)),
      }}
    />
  );
};

// As the node toolbar: a 40px cross-axis minimum, so a single-action bar still reads as a bar.
const BAR_CROSS_AXIS = { row: 'min-h-10', column: 'min-w-10' } as const;

const bridgeStyle = (side: 'top' | 'right' | 'bottom' | 'left', size: number) =>
  side === 'top' || side === 'bottom'
    ? { left: 0, right: 0, [side === 'top' ? 'bottom' : 'top']: '100%', height: size }
    : { top: 0, bottom: 0, [side === 'left' ? 'right' : 'left']: '100%', width: size };

const EdgeToolbarComponent = ({
  edgeId,
  visible,
  positioning,
  config,
  layout = 'row',
  variant = 'inline',
  zIndex,
  hoverBridge,
  onMouseEnter,
  onMouseLeave,
}: EdgeToolbarProps) => {
  const transform = useMemo(
    () =>
      `translate(-50%, -50%) translate(${positioning.offsetPosition.x}px, ${positioning.offsetPosition.y}px)`,
    [positioning.offsetPosition]
  );

  const Layer = zIndex === undefined ? EdgeLabelRenderer : ViewportPortal;
  const Button = variant === 'bar' ? BarButton : InlineButton;
  return (
    <Layer>
      <AnimatePresence>
        {visible && (
          <motion.div
            key={`edge-toolbar-${edgeId}`}
            className={`nodrag nopan absolute top-0 left-0 z-1004 pointer-events-auto flex items-center gap-1 ${
              layout === 'column' ? 'flex-col' : 'flex-row'
            }${variant === 'bar' ? ` ${TOOLBAR_CONTAINER_CLASS} ${BAR_CROSS_AXIS[layout]}` : ''}`}
            role={variant === 'bar' ? 'toolbar' : undefined}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            style={{ transform, zIndex }}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
          >
            {hoverBridge && (
              <span
                aria-hidden
                data-edge-toolbar-bridge={hoverBridge.side}
                className="absolute pointer-events-auto"
                style={bridgeStyle(hoverBridge.side, hoverBridge.size)}
              />
            )}
            {config.actions.map((action) => (
              <Button
                key={action.id}
                action={action}
                edgeId={edgeId}
                pathPosition={positioning.pathPosition}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </Layer>
  );
};

EdgeToolbarComponent.displayName = 'EdgeToolbar';

export const EdgeToolbar = memo(EdgeToolbarComponent);
