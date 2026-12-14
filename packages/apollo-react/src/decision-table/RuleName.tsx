import { cn } from '@uipath/apollo-wind';
import type React from 'react';
import { useRef, useState } from 'react';
import { isComposing, isPlainVerticalKey, replayKeyOnRuleCard } from './gridEvents';
import { EMPTY_HINT_PLACEHOLDER_CLASS } from './gridStyles';
import { RULE_NAME_CLASS } from './sentenceStyles';

/** A rule name field's strings. */
export interface RuleNameLabels {
  /** The field's name, e.g. "Rule name". */
  ruleNameLabel: string;
  /** An unnamed rule's placeholder, e.g. "Name this rule…". */
  ruleNamePlaceholder: string;
}

/** Renames a rule to the trimmed text of its name field. */
export type RenameRule = (rowId: string, name: string) => void;

const cardOf = (field: HTMLElement): HTMLElement | null =>
  field.closest<HTMLElement>('li[data-row-id]');

export interface RuleNameProps {
  rowId: string;
  name: string;
  /** Whether the card's row is selected, so the field is in the tab order. */
  selected: boolean;
  labels: RuleNameLabels;
  onRename: RenameRule;
}

/** A rule's name typed in place: Enter and blur rename it, Escape restores it and returns focus to the rule. */
export const RuleName: React.FC<RuleNameProps> = ({ rowId, name, selected, labels, onRename }) => {
  const [draft, setDraft] = useState<string | null>(null);
  const discardRef = useRef(false);
  const commit = () => {
    const discard = discardRef.current;
    discardRef.current = false;
    if (draft === null || discard) return;
    setDraft(null);
    const next = draft.trim();
    if (next !== name.trim()) onRename(rowId, next);
  };
  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (isComposing(event)) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      commit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setDraft(null);
      discardRef.current = true;
      cardOf(event.currentTarget)?.focus();
    } else if (isPlainVerticalKey(event)) {
      // The view ignores keys from text fields.
      event.preventDefault();
      replayKeyOnRuleCard(event.currentTarget, event.key);
    }
  };
  return (
    <input
      type="text"
      value={draft ?? name}
      tabIndex={selected ? 0 : -1}
      aria-label={labels.ruleNameLabel}
      placeholder={labels.ruleNamePlaceholder}
      className={cn(RULE_NAME_CLASS, EMPTY_HINT_PLACEHOLDER_CLASS)}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={onKeyDown}
      onBlur={commit}
    />
  );
};
