import type React from 'react';
import { AddRuleButton, type AddRuleButtonProps } from './AddRuleButton';
import type { SentenceListStyle } from './sentenceRuleHeights';
import { ADD_RULE_CARD_FOOTER_CLASS, ADD_RULE_FOOTER_CLASS } from './sentenceStyles';

export interface AddRuleFooterProps {
  addRule: AddRuleButtonProps;
  /** The list's geometry, so the action lines up with the rules. */
  style: SentenceListStyle;
  /** In a graph card, which pads below the view itself. */
  inCard?: boolean;
}

/** The add-rule action after the rules, as the grid's footer row. */
export const AddRuleFooter: React.FC<AddRuleFooterProps> = ({ addRule, style, inCard = false }) => (
  <div
    className={inCard ? ADD_RULE_CARD_FOOTER_CLASS : ADD_RULE_FOOTER_CLASS}
    style={style}
    data-add-rule
  >
    <AddRuleButton {...addRule} />
  </div>
);
