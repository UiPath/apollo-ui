import { Input } from '@uipath/apollo-wind';
import type React from 'react';
import type { AllowedValueListProps } from './AllowedValueList';
import { AllowedValueList } from './AllowedValueList';
import type { RangeFieldsLabels } from './RangeFields';
import { POPOVER_FIELD_CLASS, VALUE_POPOVER_CHOICES_CLASS } from './sentenceStyles';
import type { ShapeDraft } from './useShapeDraft';

export interface ValueFieldsLabels extends RangeFieldsLabels {
  /** A held value the allowed values leave out, as its mark is read. */
  notAllowed: string;
  /** The field and button that add a value to a list, e.g. "Add value". */
  addValue: string;
}

export interface ValueFieldsProps {
  draft: ShapeDraft;
  index: number;
  column: string;
  ariaLabel: string;
  onPick: AllowedValueListProps['onPick'];
  onValueKeyDown: React.KeyboardEventHandler<HTMLElement>;
  /** The message of the draft's problem, when it has one. */
  describedBy: string | undefined;
  labels: ValueFieldsLabels;
  /** The popover's testid; the text field's. */
  dataTestId: string;
}

/** The value an outcome or an expression field takes: its allowed values as radios, else a text field. */
export const ValueFields: React.FC<ValueFieldsProps> = ({
  draft,
  index,
  column,
  ariaLabel,
  onPick,
  onValueKeyDown,
  labels,
  describedBy,
  dataTestId,
}) => {
  const { text, allowedValues } = draft;
  const held = draft.heldValueAt(index);
  if (allowedValues.length > 0) {
    const allowed = new Set(allowedValues);
    const outsideAllowed = (held === undefined ? [text] : [held, text])
      .filter((option, place, options) => options.indexOf(option) === place)
      .filter((option) => option.trim() !== '' && !allowed.has(option));
    return (
      <div className={VALUE_POPOVER_CHOICES_CLASS} onKeyDown={onValueKeyDown}>
        <AllowedValueList
          values={allowedValues}
          notAllowed={outsideAllowed}
          notAllowedLabel={labels.notAllowed}
          draft={text}
          onChoose={draft.setText}
          onPick={onPick}
          label={column}
          describedBy={describedBy}
        />
      </div>
    );
  }
  return (
    <Input
      className={POPOVER_FIELD_CLASS}
      aria-label={ariaLabel}
      aria-invalid={describedBy !== undefined}
      aria-describedby={describedBy}
      data-testid={dataTestId}
      autoFocus
      value={text}
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => draft.setText(event.currentTarget.value)}
      onKeyDown={onValueKeyDown}
    />
  );
};
