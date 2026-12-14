import { useLayoutEffect, useRef } from 'react';
import type { AddRuleButtonProps } from './AddRuleButton';
import { activeElementOf, hasLostFocus } from './gridEvents';
import type { SentenceRule, SentenceSelection } from './sentenceTypes';
import type { SentenceNavigation } from './useSentenceNavigation';
import type { RuleWindow } from './useRuleWindow';

export interface AddRuleParams extends Pick<RuleWindow, 'container'> {
  addRule: AddRuleButtonProps | undefined;
  rules: readonly SentenceRule[];
  selected: SentenceSelection | null | undefined;
  select: SentenceNavigation['select'];
  refocus: SentenceNavigation['refocus'];
}

/** The add-rule action, which selects the rule the host adds and moves focus to it, unless focus went elsewhere meanwhile. */
export const useAddRule = ({
  addRule,
  rules,
  selected,
  select,
  refocus,
  container,
}: AddRuleParams): AddRuleButtonProps | undefined => {
  const addedFromRef = useRef<{
    rules: readonly SentenceRule[];
    rowIds: ReadonlySet<string>;
    from: Element | null;
  } | null>(null);
  useLayoutEffect(() => {
    const addedFrom = addedFromRef.current;
    if (addedFrom === null || rules === addedFrom.rules) return;
    addedFromRef.current = null;
    // The host's next rules answer the add; when they hold no new rule it refused, and a later add is not this one.
    if (rules.length <= addedFrom.rowIds.size) return;
    const view = container();
    if (!view || !(hasLostFocus(view) || activeElementOf(view) === addedFrom.from)) return;
    const added = rules.find((rule) => !addedFrom.rowIds.has(rule.rowId));
    if (!added) return;
    if (selected?.rowId === added.rowId) refocus();
    else select({ kind: 'rule', rowId: added.rowId });
  });
  return (
    addRule && {
      ...addRule,
      onAdd: () => {
        const view = container();
        addedFromRef.current = {
          rules,
          rowIds: new Set(rules.map((rule) => rule.rowId)),
          from: view && activeElementOf(view),
        };
        addRule.onAdd();
      },
    }
  );
};
