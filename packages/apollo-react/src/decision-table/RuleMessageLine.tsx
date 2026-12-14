import { cn } from '@uipath/apollo-wind';
import type React from 'react';
import { MarkGlyph } from './MarkGlyph';
import type { MarkTone } from './marks';
import {
  RULE_MESSAGE_CLASS,
  RULE_MESSAGE_TEXT_CLASS,
  RULE_MESSAGE_TONE_CLASS,
} from './sentenceStyles';

export interface RuleMessageLineProps {
  id: string;
  tone: MarkTone;
  text: string;
  /** The tone and text as read aloud, since the icon is hidden from screen readers. */
  status: string;
}

/** A rule's own problem under its sentence, with its tone's icon; a mark with no title shows its tone's word. */
export const RuleMessageLine: React.FC<RuleMessageLineProps> = ({ id, tone, text, status }) => (
  <p id={id} className={cn(RULE_MESSAGE_CLASS, RULE_MESSAGE_TONE_CLASS[tone])} data-rule-message>
    <MarkGlyph tone={tone} className="size-3.5" />
    <span className="sr-only">{status}</span>
    <span aria-hidden className={RULE_MESSAGE_TEXT_CLASS}>
      {text || status}
    </span>
  </p>
);
