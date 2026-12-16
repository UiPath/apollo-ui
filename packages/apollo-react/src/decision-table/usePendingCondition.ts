import { useMemo } from 'react';
import type { ViewEdit } from './decisionTextTypes';
import { bandColumnNameOf, hasStop } from './sentenceParts';
import type { SentenceBand, SentenceRule, SentenceValueId } from './sentenceTypes';

export interface PendingConditionParams {
  edit: ViewEdit | undefined;
  rules: readonly SentenceRule[];
  bands: readonly SentenceBand[];
}

export interface PendingCondition {
  /** The rules as the cards show them: the edited rule ends with the pending line. */
  rules: readonly SentenceRule[];
  /** The condition the open editor adds, which the rule does not have yet, or null. */
  pending: SentenceValueId | null;
}

/** A condition added from + reads as a line of its rule, its input, its operator's words and a placeholder value, while its editor is open; nothing reaches the host until it commits. */
export const usePendingCondition = ({
  edit,
  rules,
  bands,
}: PendingConditionParams): PendingCondition => {
  const target = edit?.editing ?? null;
  const rule = target ? rules.find((candidate) => candidate.rowId === target.rowId) : undefined;
  const pending = target && rule && !hasStop(rule, target.columnId) ? target : null;
  const columnId = pending?.columnId;
  const index = pending?.index ?? 0;
  const column = columnId ? bandColumnNameOf(bands, columnId) : '';
  const placeholder = edit?.labels.setValue ?? '';
  const shown = useMemo(
    () =>
      rule && columnId
        ? rules.map((candidate) =>
            candidate === rule
              ? {
                  ...candidate,
                  lines: [
                    ...candidate.lines,
                    {
                      columnId,
                      parts: [
                        { kind: 'input' as const, columnId, text: column },
                        ' ',
                        { kind: 'value' as const, columnId, index, text: placeholder },
                      ],
                    },
                  ],
                }
              : candidate
          )
        : rules,
    [rules, rule, columnId, index, column, placeholder]
  );
  return { rules: shown, pending };
};
