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
// `-mx-1` cancels the `px-1` padding, so the text stays where it is in view mode and the dashed
// outline sits just outside it.
const EDIT_INPUT_CLASS =
  'nodrag nopan nowheel -mx-1 block w-[calc(100%+0.5rem)] min-w-0 resize-none rounded-sm border-none bg-transparent px-1 font-[inherit] outline-1 outline-dashed outline-border-de-emp field-sizing-fixed';

export function Header({
  testId,
  title,
  icon,
  iconClassName,
  subtitle,
  badges,
  end,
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

  // With no description yet, the description field floats under the title instead of adding a
  // line to the header, and a strip in the header's colour extends behind it over the top of
  // the body. So nothing moves: not the title, the badges, the body, its handles or children.
  // Children start well below the strip (`getContainerSafeArea` in utils/container.ts).
  // A custom `renderHeader` lays out the parts itself, so the field stays in its flow there.
  const floatSubtitle = isEditing && subtitleEditable && !subtitle && !renderHeader;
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
        className={cn(
          EDIT_INPUT_CLASS,
          'text-xs leading-4 text-foreground-muted',
          // An existing description keeps the height it has in view mode: the field grows
          // with its text up to the same two lines, then scrolls.
          floatSubtitle ? 'absolute left-0 top-full' : 'max-h-8 field-sizing-content'
        )}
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
  const hasTrailing = badges != null || end != null;

  return (
    <div
      className={cn(
        'relative z-10 flex shrink-0 cursor-grab items-center justify-between gap-2.5',
        radiusClassName,
        '-mb-2.5 bg-surface-overlay px-3.5 pb-2.5 pt-2.5 text-foreground',
        'active:cursor-grabbing'
      )}
      style={headerStyle}
      data-testid={testId}
      data-container-header
    >
      {floatSubtitle ? (
        <div
          aria-hidden
          data-testid="container-node-header-extension"
          className="pointer-events-none absolute inset-x-0 top-full h-4 rounded-b-lg bg-surface-overlay shadow-(--canvas-node-shadow-lifted)"
        />
      ) : null}
      {renderHeader ? (
        renderHeader({
          icon: iconContent,
          title: titleContent,
          subtitle: subtitleContent ?? undefined,
          badges: badges ?? undefined,
          end,
        })
      ) : (
        <>
          <div className={cn('flex min-w-0 items-center gap-2.5', isEditing && 'flex-1')}>
            {iconContent}
            {subtitleContent ? (
              <div className={cn('flex min-w-0 flex-col', isEditing && 'relative flex-1')}>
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
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
