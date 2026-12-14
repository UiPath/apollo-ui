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
  /** The hint's kind and text as read aloud, since the icon is hidden from screen readers. */
  status: string;
}

/** A host's line under a rule's sentence: a hint with a warning icon, or information; one with no text shows its kind's word. */
export const RuleHintLine: React.FC<RuleHintLineProps> = ({ id, hint, status }) => {
  const Icon = hint.kind === 'hint' ? TriangleAlert : Info;
  return (
    <p
      id={id}
      className={cn(RULE_MESSAGE_CLASS, RULE_HINT_TONE_CLASS[hint.kind])}
      data-rule-hint={hint.kind}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" />
      <span className="sr-only">{status}</span>
      <span aria-hidden className={RULE_MESSAGE_TEXT_CLASS}>
        {hint.text || status}
      </span>
    </p>
  );
};
