import type React from 'react';
import { ColumnCard, type ColumnCardLabels } from './ColumnCard';
import { ColumnPopover, type ColumnPopoverLabels, columnTitle } from './ColumnPopover';
import type { ColumnTypeOption } from './columnTypes';
import { EditorOverlay } from './EditorOverlay';
import { COLUMN_EDITOR_CLASS } from './sentenceStyles';
import type { OpenColumnEditor } from './useColumnEditing';
import type { RuleWindow } from './useRuleWindow';

export interface ColumnEditorOverlayProps<Type> {
  editor: OpenColumnEditor<Type>;
  types: readonly ColumnTypeOption<Type>[];
  labels: ColumnPopoverLabels & ColumnCardLabels;
  container: RuleWindow['container'];
  id: string;
  dataTestId: string;
}

/** The open pill's card, then its form once Rename is picked, under its pill. */
export const ColumnEditorOverlay = <Type,>({
  editor,
  types,
  labels,
  container,
  id,
  dataTestId,
}: ColumnEditorOverlayProps<Type>): React.JSX.Element => {
  const { field } = editor;
  return (
    <EditorOverlay
      anchor={editor.anchor}
      container={container}
      ariaLabel={columnTitle(field.kind, editor.column.name, labels)}
      className={COLUMN_EDITOR_CLASS}
      id={id}
      dataTestId={`${dataTestId}-column-editor`}
      onPressOutside={editor.onDismiss}
      onCancel={editor.onCancel}
    >
      {editor.stage === 'card' ? (
        <ColumnCard
          column={editor.column}
          field={field}
          types={types}
          ruleCount={editor.ruleCount}
          title={columnTitle(field.kind, editor.column.name, labels)}
          onRename={editor.onRename}
          onRemove={editor.onRemove}
          labels={labels}
          dataTestId={`${dataTestId}-column-card`}
        />
      ) : (
        <ColumnPopover
          column={editor.column}
          field={field}
          types={types}
          onApply={editor.onApply}
          onCancel={editor.onCancel}
          onMoreProperties={editor.onMoreProperties}
          labels={labels}
          dataTestId={`${dataTestId}-column`}
        />
      )}
    </EditorOverlay>
  );
};
