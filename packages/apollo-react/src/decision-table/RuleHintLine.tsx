import { cn } from '@uipath/apollo-wind';
import { Info, TriangleAlert } from 'lucide-react';
import type React from 'react';
import {
  RULE_HINT_TONE_CLASS,
  RULE_MESSAGE_CLASS,
  RULE_MESSAGE_TEXT_CLASS,
} from './sentenceStyles';
import type { SentenceRuleHint } from './sentenceTypes';

export interface RuleHintLineProps {
  id: string;
  hint: SentenceRuleHint;
}

/** A host's line under a rule's sentence: a hint with a warning icon, or information. */
export const RuleHintLine: React.FC<RuleHintLineProps> = ({ id, hint }) => {
  const Icon = hint.kind === 'hint' ? TriangleAlert : Info;
  return (
    <p
      id={id}
      className={cn(RULE_MESSAGE_CLASS, RULE_HINT_TONE_CLASS[hint.kind])}
      data-rule-hint={hint.kind}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" />
      <span className={RULE_MESSAGE_TEXT_CLASS}>{hint.text}</span>
    </p>
  );
};
