import { memo } from 'react';
import { CanvasTooltip } from '../CanvasTooltip';
import { useInlineLabelEditing } from './useInlineLabelEditing';

interface RowLabelProps {
  label: string;
  /** Kept as it is: the row look shows and edits only the name. */
  subLabel: string;
  placeholder?: string;
  selected?: boolean;
  dragging?: boolean;
  readonly?: boolean;
  discardDraftOnReadonly?: boolean;
  onChange?: (values: { label: string; subLabel: string }) => void;
}

/** The name in BaseNode's row look: one truncated line, renamed in place on double-click. */
export const RowLabel = memo(function RowLabel({
  label,
  subLabel,
  placeholder = 'Name',
  selected,
  dragging,
  readonly,
  discardDraftOnReadonly,
  onChange,
}: RowLabelProps) {
  const {
    isEditing,
    localLabel,
    setLocalLabel,
    labelInputRef,
    handleDoubleClick,
    handleKeyDown,
    handleBlur,
  } = useInlineLabelEditing({
    label,
    subLabel,
    selected,
    dragging,
    readonly,
    discardDraftOnReadonly,
    onChange,
  });

  if (isEditing) {
    return (
      <textarea
        ref={labelInputRef}
        rows={1}
        value={localLabel}
        placeholder={placeholder}
        aria-label="Edit node name"
        className="nodrag nopan min-w-0 flex-1 resize-none overflow-hidden whitespace-nowrap border-0 bg-transparent p-0 text-sm leading-5 text-(--canvas-foreground) outline-none"
        onChange={(event) => setLocalLabel(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
      />
    );
  }

  return (
    <CanvasTooltip content={label} placement="top" smartTooltip>
      <span
        data-testid="node-label"
        className="min-w-0 flex-1 truncate text-sm leading-5"
        onDoubleClick={readonly ? undefined : handleDoubleClick(labelInputRef)}
      >
        {/* An empty name shows the placeholder, so there is still something to double-click. */}
        {label || <span className="text-(--canvas-foreground-de-emp)">{placeholder}</span>}
      </span>
    </CanvasTooltip>
  );
});
