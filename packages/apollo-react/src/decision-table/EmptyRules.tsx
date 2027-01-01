import type React from 'react';
import type { AddRuleButtonProps } from './AddRuleButton';
import { ADD_FIRST_RULE_CLASS, EMPTY_RULES_CLASS } from './sentenceStyles';

export interface EmptyRulesProps {
  title: string;
  addRule: AddRuleButtonProps | undefined;
  /** The add action's text, e.g. "Add the first rule". */
  addFirstRule: string;
  dataTestId: string;
}

/** What the view shows with no rules: its message and, when given, the add action as a link after it. */
export const EmptyRules: React.FC<EmptyRulesProps> = ({
  title,
  addRule,
  addFirstRule,
  dataTestId,
}) => (
  <p className={EMPTY_RULES_CLASS} data-testid={`${dataTestId}-empty`}>
    {title}
    {addRule && (
      <>
        {' '}
        <button type="button" className={ADD_FIRST_RULE_CLASS} onClick={addRule.onAdd}>
          {addFirstRule}
        </button>
      </>
    )}
  </p>
);
