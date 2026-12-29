import { useReactFlow } from '@uipath/apollo-react/canvas/xyflow/react';
import { cn } from '@uipath/apollo-wind';
import { BrushCleaning, PictureInPicture2, Scan, ZoomIn, ZoomOut } from 'lucide-react';
import { forwardRef, memo, useCallback } from 'react';
import { useSafeLingui } from '../../../i18n';
import { useFitViewWithLabels } from '../../hooks/useFitViewWithLabels';
import { withViewportMotion } from '../../utils/reduced-motion';
import { BASE_CANVAS_DEFAULTS } from '../BaseCanvas/BaseCanvas.constants';
import { ToolbarButton } from '../ToolbarButton';

export interface CanvasZoomControlsLabels {
  zoomIn?: string;
  zoomOut?: string;
  fitView?: string;
  organize?: string;
  addCallout?: string;
}

export interface CanvasZoomControlsProps {
  orientation?: 'vertical' | 'horizontal';
  /** Laid over `BASE_CANVAS_DEFAULTS.fitViewOptions` (300 ms). Any duration drops to 0 under reduced motion. */
  fitViewOptions?: { duration?: number; padding?: number; maxZoom?: number };
  /** Laid over `BASE_CANVAS_DEFAULTS.zoomOptions` (200 ms). Any duration drops to 0 under reduced motion. */
  zoomInOptions?: { duration?: number };
  /** Laid over `BASE_CANVAS_DEFAULTS.zoomOptions` (200 ms). Any duration drops to 0 under reduced motion. */
  zoomOutOptions?: { duration?: number };
  onOrganize?: () => void;
  onFitView?: () => void;
  /** Shows the button that lets the user open a callout. Toggle `picking` of `CanvasCallouts` in it. */
  onAddCallout?: () => void;
  /** Whether the callout button is on. Pass `picking` of `CanvasCallouts`. */
  isAddingCallout?: boolean;
  /**
   * Optional label overrides. When omitted, each label falls back to the
   * component's built-in localized string.
   */
  labels?: CanvasZoomControlsLabels;
}

const ZOOM_ICON_BUTTON_CLASS =
  'text-foreground-muted hover:bg-surface-hover hover:text-foreground [&_svg]:size-[min(18px,var(--apollo-toolbar-icon-size,18px))] [&_svg]:transition-all hover:[&_svg]:size-[min(22px,calc(var(--apollo-toolbar-icon-size,18px)_+_4px))] disabled:hover:[&_svg]:size-[min(18px,var(--apollo-toolbar-icon-size,18px))]';

const ZOOM_ICON_BUTTON_ACTIVE_CLASS =
  'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground future:text-primary-foreground future:hover:text-primary-foreground';

export const CanvasZoomControls = memo(
  forwardRef<HTMLDivElement, CanvasZoomControlsProps>(function CanvasZoomControls(
    {
      orientation = 'vertical',
      fitViewOptions,
      zoomInOptions,
      zoomOutOptions,
      onOrganize,
      onFitView,
      onAddCallout,
      isAddingCallout = false,
      labels,
    },
    ref
  ) {
    const { zoomIn, zoomOut } = useReactFlow();
    // Keeps node labels drawn outside the node box on screen, which React Flow's fitView does not.
    const fitViewWithLabels = useFitViewWithLabels();
    const { _ } = useSafeLingui();
    const isVertical = orientation === 'vertical';
    const tooltipSide = isVertical ? 'left' : ('top' as const);

    const handleZoomIn = useCallback(() => {
      zoomIn(withViewportMotion(BASE_CANVAS_DEFAULTS.zoomOptions, zoomInOptions));
    }, [zoomIn, zoomInOptions]);

    const handleZoomOut = useCallback(() => {
      zoomOut(withViewportMotion(BASE_CANVAS_DEFAULTS.zoomOptions, zoomOutOptions));
    }, [zoomOut, zoomOutOptions]);

    const handleFitView = useCallback(() => {
      if (onFitView) {
        onFitView();
      } else {
        void fitViewWithLabels(
          withViewportMotion(BASE_CANVAS_DEFAULTS.fitViewOptions, fitViewOptions)
        );
      }
    }, [onFitView, fitViewWithLabels, fitViewOptions]);

    return (
      <div
        ref={ref}
        data-testid="canvas-controls"
        className={`flex gap-1 items-center rounded-xl border border-border-subtle bg-surface-raised text-foreground p-1 backdrop-blur-sm shadow-lg ${
          isVertical ? 'flex-col' : 'flex-row'
        }`}
      >
        <ToolbarButton
          testId="zoom-in-button"
          label={labels?.zoomIn ?? _({ id: 'canvas.zoom.zoom_in', message: 'Zoom in' })}
          tooltipSide={tooltipSide}
          onClick={handleZoomIn}
          className={ZOOM_ICON_BUTTON_CLASS}
        >
          <ZoomIn />
        </ToolbarButton>

        <ToolbarButton
          testId="zoom-out-button"
          label={labels?.zoomOut ?? _({ id: 'canvas.zoom.zoom_out', message: 'Zoom out' })}
          tooltipSide={tooltipSide}
          onClick={handleZoomOut}
          className={ZOOM_ICON_BUTTON_CLASS}
        >
          <ZoomOut />
        </ToolbarButton>

        <ToolbarButton
          testId="fit-to-view-button"
          label={
            labels?.fitView ?? _({ id: 'canvas.zoom.fit_to_screen', message: 'Fit to screen' })
          }
          tooltipSide={tooltipSide}
          onClick={handleFitView}
          className={ZOOM_ICON_BUTTON_CLASS}
        >
          <Scan />
        </ToolbarButton>

        {onOrganize && (
          <ToolbarButton
            testId="organize-button"
            label={labels?.organize ?? _({ id: 'canvas.zoom.tidy_up', message: 'Tidy up' })}
            tooltipSide={tooltipSide}
            onClick={onOrganize}
            className={ZOOM_ICON_BUTTON_CLASS}
          >
            <BrushCleaning />
          </ToolbarButton>
        )}

        {onAddCallout && (
          <ToolbarButton
            testId="add-callout-button"
            label={
              labels?.addCallout ?? _({ id: 'canvas.zoom.add_callout', message: 'Add a callout' })
            }
            tooltipSide={tooltipSide}
            ariaPressed={isAddingCallout}
            onClick={onAddCallout}
            className={cn(ZOOM_ICON_BUTTON_CLASS, isAddingCallout && ZOOM_ICON_BUTTON_ACTIVE_CLASS)}
          >
            <PictureInPicture2 />
          </ToolbarButton>
        )}
      </div>
    );
  })
);

CanvasZoomControls.displayName = 'CanvasZoomControls';
