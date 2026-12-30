import { cn } from '@uipath/apollo-wind';
import type { ReactNode } from 'react';
import { CanvasIcon } from '../../utils/icon-registry';
import { type InlineLabelValues, useInlineLabelEditing } from '../BaseNode/useInlineLabelEditing';
import { HEADER_ADORNMENT_PADDING } from './ContainerNode.constants';
import type { ContainerHeaderParts } from './ContainerNode.types';

export interface HeaderLabelEditingStrings {
  titlePlaceholder: string;
  subtitlePlaceholder: string;
  titleAriaLabel: string;
  subtitleAriaLabel: string;
}

// `data-node-part="label"` marks an editable title or subtitle the way BaseNode marks its label,
// so a host that claims node double-clicks (to open a properties panel) leaves those to rename.
// Text that cannot be edited stays unmarked, so the host's double-click still reaches it.
const EDIT_INPUT_CLASS =
  'nodrag nopan nowheel block w-full min-w-0 resize-none rounded-sm border-none bg-transparent px-1 font-[inherit] outline-1 outline-dashed outline-border-de-emp field-sizing-fixed';

export function Header({
  testId,
  title,
  icon,
  iconClassName,
  subtitle,
  badges,
  end,
  collapseToggle,
  collapsed,
  details,
  collapsedHeight,
  renderHeader,
  loading,
  radiusClassName,
  hasTopLeftAdornment,
  hasTopRightAdornment,
  editable,
  subtitleEditable,
  editSubLabel,
  editingStrings,
  selected,
  dragging,
  discardDraftOnReadonly,
  onLabelChange,
}: {
  testId: string;
  title: string;
  icon?: string;
  iconClassName: string;
  subtitle?: ReactNode;
  badges?: ReactNode;
  end?: ReactNode;
  collapseToggle?: ReactNode;
  collapsed: boolean;
  /** A second line under the title, drawn only collapsed. */
  details?: ReactNode;
  /** The collapsed header's height when it is not the default. */
  collapsedHeight?: number;
  renderHeader?: (parts: ContainerHeaderParts) => ReactNode;
  loading: boolean;
  radiusClassName: string;
  hasTopLeftAdornment: boolean;
  hasTopRightAdornment: boolean;
  editable: boolean;
  subtitleEditable: boolean;
  editSubLabel: string;
  editingStrings: HeaderLabelEditingStrings;
  selected: boolean;
  dragging: boolean;
  discardDraftOnReadonly: boolean;
  onLabelChange: (values: Partial<InlineLabelValues>) => void;
}) {
  const {
    isEditing,
    localLabel,
    setLocalLabel,
    localSubLabel,
    setLocalSubLabel,
    labelInputRef,
    subLabelInputRef,
    handleDoubleClick,
    handleKeyDown,
    handleBlur,
  } = useInlineLabelEditing({
    label: title,
    subLabel: editSubLabel,
    selected,
    dragging,
    readonly: !editable,
    discardDraftOnReadonly,
    // Write only what changed, so saving an edited subtitle doesn't pin the
    // manifest title onto the node (and vice versa). A subtitle passed as a
    // prop is not editable, so the stored one is left alone.
    onChange: ({ label, subLabel }) =>
      onLabelChange({
        ...(label !== title ? { label } : {}),
        ...(subtitleEditable && subLabel !== editSubLabel ? { subLabel } : {}),
      }),
  });

  const titleContent = loading ? (
    <div className="h-5 w-28 animate-pulse rounded bg-(--canvas-background-overlay)" />
  ) : isEditing ? (
    <textarea
      ref={labelInputRef}
      value={localLabel}
      rows={1}
      placeholder={editingStrings.titlePlaceholder}
      aria-label={editingStrings.titleAriaLabel}
      data-node-part="label"
      onChange={(e) => setLocalLabel(e.target.value)}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      className={cn(
        EDIT_INPUT_CLASS,
        'text-[15px] font-semibold leading-5 tracking-normal text-foreground'
      )}
    />
  ) : (
    <span
      className="truncate text-[15px] font-semibold leading-5 tracking-normal"
      onDoubleClick={editable ? handleDoubleClick(labelInputRef) : undefined}
      data-testid="container-node-title"
      data-node-part={editable ? 'label' : undefined}
    >
      {title}
    </span>
  );

  const iconContent = loading ? (
    <div className="h-4 w-4 shrink-0 animate-pulse rounded bg-(--canvas-background-overlay)" />
  ) : icon ? (
    <span className={cn('shrink-0', iconClassName)} aria-hidden>
      <CanvasIcon icon={icon} size={16} />
    </span>
  ) : null;

  const headerStyle =
    hasTopLeftAdornment || hasTopRightAdornment
      ? {
          paddingLeft: hasTopLeftAdornment ? HEADER_ADORNMENT_PADDING : undefined,
          paddingRight: hasTopRightAdornment ? HEADER_ADORNMENT_PADDING : undefined,
        }
      : undefined;

  const subtitleContent =
    isEditing && subtitleEditable ? (
      <textarea
        ref={subLabelInputRef}
        value={localSubLabel}
        rows={1}
        placeholder={editingStrings.subtitlePlaceholder}
        aria-label={editingStrings.subtitleAriaLabel}
        data-node-part="label"
        onChange={(e) => setLocalSubLabel(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        className={cn(EDIT_INPUT_CLASS, 'text-xs leading-4 text-foreground-muted')}
      />
    ) : subtitle && !loading ? (
      // Line breaks show as in BaseNode's description. Two lines at most: child placement
      // assumes a fixed header (`getContainerSafeArea` in utils/container.ts), and a third
      // line would bring the header close to the children placed at the top of the body.
      <span
        className="line-clamp-2 overflow-hidden whitespace-pre-line wrap-break-word text-xs leading-4 text-foreground-muted"
        onDoubleClick={
          editable && subtitleEditable ? handleDoubleClick(subLabelInputRef) : undefined
        }
        data-testid="container-node-subtitle"
        data-node-part={editable && subtitleEditable ? 'label' : undefined}
      >
        {subtitle}
      </span>
    ) : null;
  const hasTrailing = badges != null || end != null || collapseToggle != null;

  const showDetails = collapsed && details != null && details !== false;
  const content = renderHeader ? (
    renderHeader({
      icon: iconContent,
      title: titleContent,
      subtitle: subtitleContent ?? undefined,
      badges: badges ?? undefined,
      end,
      collapseToggle: collapseToggle ?? undefined,
    })
  ) : (
    <>
      <div className={cn('flex min-w-0 items-center gap-2.5', isEditing && 'flex-1')}>
        {iconContent}
        {subtitleContent ? (
          <div className={cn('flex min-w-0 flex-col', isEditing && 'flex-1 gap-0.5')}>
            {titleContent}
            {subtitleContent}
          </div>
        ) : (
          titleContent
        )}
      </div>
      {hasTrailing ? (
        <div className="flex shrink-0 items-center gap-2">
          {end}
          {badges}
          {collapseToggle}
        </div>
      ) : null}
    </>
  );

  return (
    <div
      className={cn(
        'relative z-10 flex shrink-0 cursor-grab items-center justify-between gap-2.5',
        radiusClassName,
        // Expanded, the header tucks under the body frame's top edge. Collapsed, it is StageNode's
        // header: a fixed height and a divider above the list, with an optional second line.
        collapsed
          ? cn(
              'h-14 border-b border-(--canvas-border-de-emp) px-4',
              showDetails && 'flex-col items-stretch justify-start gap-0'
            )
          : '-mb-2.5 bg-surface-overlay px-3.5 pb-2.5 pt-2.5',
        'text-foreground',
        'active:cursor-grabbing'
      )}
      style={
        collapsed && collapsedHeight !== undefined
          ? { ...headerStyle, height: collapsedHeight }
          : headerStyle
      }
      data-testid={testId}
      data-container-header
    >
      {showDetails ? (
        <>
          <div className="flex min-h-0 flex-1 items-center justify-between gap-2.5">{content}</div>
          <div
            className="nodrag nopan nowheel flex h-10 min-w-0 shrink-0 items-start overflow-auto pb-2"
            data-testid="container-node-header-details"
          >
            <div className="grid min-h-8 w-full min-w-0 items-center">{details}</div>
          </div>
        </>
      ) : (
        content
      )}
    </div>
  );
}
