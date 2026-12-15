import { Button, Separator } from '@uipath/apollo-wind';
import { memo, type MouseEvent, type ReactNode } from 'react';
import { TOOLBOX_PADDING_X } from '../../constants';
import { CanvasTooltip } from '../CanvasTooltip';

// The strip's rule spans the full panel width, so it cancels the Toolbox's own
// horizontal padding and re-applies it to its content. Hoisted out of render so
// the object identity stays stable.
const BLEED_TO_PANEL_EDGE_STYLE = {
  paddingInline: TOOLBOX_PADDING_X,
  marginInline: -TOOLBOX_PADDING_X,
};

// Compact density: the 36px buttons follow the host toolbar button size and the 24px icons the
// host toolbar icon size. The wide button keeps its 20px of extra width.
const QUICK_ACTION_BUTTON_CLASS =
  'size-[min(calc(var(--spacing)*9),var(--apollo-toolbar-button-size,calc(var(--spacing)*9)))] ' +
  '[&_svg]:size-[min(calc(var(--spacing)*6),var(--apollo-toolbar-icon-size,calc(var(--spacing)*6)))]';
const QUICK_ACTION_WIDE_BUTTON_CLASS =
  'h-[min(calc(var(--spacing)*9),var(--apollo-toolbar-button-size,calc(var(--spacing)*9)))] ' +
  'w-[min(calc(var(--spacing)*14),calc(var(--apollo-toolbar-button-size,calc(var(--spacing)*9))_+_20px))] aspect-auto ' +
  '[&_svg]:size-[min(calc(var(--spacing)*6),var(--apollo-toolbar-icon-size,calc(var(--spacing)*6)))]';
const QUICK_ACTIONS_ROW_HEIGHT_CLASS =
  'min-h-[min(calc(var(--spacing)*11),calc(var(--apollo-toolbar-button-size,calc(var(--spacing)*9))_+_8px))]';

export type ToolboxQuickAction = {
  id: string;
  title: string;
  icon: ReactNode;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  trailing?: boolean;
  disabled?: boolean;
};

interface QuickActionsRowProps {
  actions: ToolboxQuickAction[];
}

function QuickActionButton({ action, wide }: { action: ToolboxQuickAction; wide?: boolean }) {
  return (
    <CanvasTooltip content={action.title}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={wide ? QUICK_ACTION_WIDE_BUTTON_CLASS : QUICK_ACTION_BUTTON_CLASS}
        aria-label={action.title}
        disabled={action.disabled}
        onClick={action.onClick}
        onMouseEnter={action.onMouseEnter}
        onMouseLeave={action.onMouseLeave}
        data-testid={`toolbox-quick-action-${action.id}`}
      >
        {action.icon}
      </Button>
    </CanvasTooltip>
  );
}

export const QuickActionsRow = memo(function QuickActionsRow({ actions }: QuickActionsRowProps) {
  if (!actions.length) return null;

  const leading = actions.filter((a) => !a.trailing);
  const trailing = actions.filter((a) => a.trailing);

  return (
    <div
      className={`flex ${QUICK_ACTIONS_ROW_HEIGHT_CLASS} shrink-0 items-center justify-center gap-3 border-b border-border pb-2 future:border-border-subtle`}
      style={BLEED_TO_PANEL_EDGE_STYLE}
      data-testid="toolbox-quick-actions"
    >
      {leading.map((action) => (
        <QuickActionButton key={action.id} action={action} />
      ))}
      {trailing.length > 0 && leading.length > 0 && (
        <Separator
          orientation="vertical"
          className="mx-1 h-auto shrink-0 self-stretch"
          data-testid="toolbox-quick-actions-separator"
        />
      )}
      {trailing.map((action) => (
        <QuickActionButton key={action.id} action={action} wide />
      ))}
    </div>
  );
});
