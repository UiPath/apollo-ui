import type React from 'react';
import { createContext, useContext } from 'react';
import { ConditionEditor, type ConditionEditorProps } from './ConditionEditor';
import type { EnteredEditor } from './useValueEditing';

/** What the entered condition's editor takes from the view besides its own props. */
export interface EnteredConditionValue {
  entered: EnteredEditor;
  labels: ConditionEditorProps['labels'];
  refusal: ConditionEditorProps['refusal'];
  container: ConditionEditorProps['container'];
  dataTestId: string;
}

/** Holds the entered condition, so only the line that draws it renders when it changes. */
export const EnteredConditionContext = createContext<EnteredConditionValue | null>(null);

/** The open condition's editor, drawn in place of the words of the condition it edits. */
export const EnteredCondition: React.FC = () => {
  const value = useContext(EnteredConditionContext);
  if (!value) return null;
  const { entered, labels, refusal, container, dataTestId } = value;
  return (
    <ConditionEditor
      {...entered}
      labels={labels}
      refusal={refusal}
      container={container}
      dataTestId={`${dataTestId}-editor`}
    />
  );
};
