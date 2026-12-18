import type { SentencePart, SentenceRule } from './sentenceTypes';

/** How many rules have a condition on each input, by the input's column id. A rule with an `any` cell has no condition for it, and its sentences leave it out. */
export const readersOf = (rules: readonly SentenceRule[]): ReadonlyMap<string, number> => {
  const counts = new Map<string, number>();
  for (const rule of rules) {
    const read = new Set(rule.lines.map((line) => line.columnId));
    const parts: readonly SentencePart[] = [
      ...rule.heading,
      ...rule.lead,
      ...rule.lines.flatMap((line) => line.parts),
    ];
    for (const part of parts) {
      if (typeof part !== 'string' && part.kind === 'input') read.add(part.columnId);
    }
    for (const columnId of read) counts.set(columnId, (counts.get(columnId) ?? 0) + 1);
  }
  return counts;
};

/** How many rules set each output, by the output's column id. A rule sets an output when its heading words a value for it; an empty or blank value is an outcome the rule has not set yet. */
export const settersOf = (rules: readonly SentenceRule[]): ReadonlyMap<string, number> => {
  const counts = new Map<string, number>();
  for (const rule of rules) {
    const set = new Set<string>();
    for (const part of rule.heading) {
      if (typeof part !== 'string' && part.kind === 'value' && part.text.trim() !== '')
        set.add(part.columnId);
    }
    for (const columnId of set) counts.set(columnId, (counts.get(columnId) ?? 0) + 1);
  }
  return counts;
};
