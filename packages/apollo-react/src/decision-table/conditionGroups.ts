import type { SentencePart, SentenceToken } from './sentenceTypes';

export interface ConditionGroup {
  kind: 'condition';
  columnId: string;
  parts: readonly SentencePart[];
}

export type ConditionPiece = SentencePart | ConditionGroup;

const isToken = (part: SentencePart | undefined): part is SentenceToken =>
  part !== undefined && typeof part !== 'string';

/** A condition with no value, such as "is empty", takes the words right after its input as its operator, unless an input follows them: then they join two conditions. */
const groupEnd = (parts: readonly SentencePart[], start: number, columnId: string): number => {
  let last = start;
  for (let index = start + 1; index < parts.length; index += 1) {
    const part = parts[index];
    if (isToken(part)) {
      if (part.kind !== 'value' || part.columnId !== columnId) break;
      last = index;
    }
  }
  const following = parts[start + 2];
  const joinsNext = isToken(following) && following.kind === 'input';
  return last === start && typeof parts[start + 1] === 'string' && !joinsNext ? start + 1 : last;
};

export const conditionGroupsOf = (parts: readonly SentencePart[]): ConditionPiece[] => {
  const pieces: ConditionPiece[] = [];
  let index = 0;
  while (index < parts.length) {
    const part = parts[index];
    if (!isToken(part) || part.kind !== 'input') {
      if (part !== undefined) pieces.push(part);
      index += 1;
      continue;
    }
    const end = groupEnd(parts, index, part.columnId);
    pieces.push({ kind: 'condition', columnId: part.columnId, parts: parts.slice(index, end + 1) });
    index = end + 1;
  }
  return pieces;
};
