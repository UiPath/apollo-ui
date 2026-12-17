import { selectionOf } from './sentenceSelection';
import type { SentenceCellId, SentenceSelection, SentenceValueId } from './sentenceTypes';

/** The rule row holding `element`. */
export const rowIdOf = (element: EventTarget | null): string | undefined =>
  element instanceof HTMLElement
    ? element.closest<HTMLElement>('li[data-row-id]')?.dataset.rowId
    : undefined;

/** A value chip under the pointer and the cell it stands for. */
export interface HoveredToken {
  chip: HTMLElement;
  cell: SentenceCellId;
}

/** The value token at `target`, as the cell it stands for. */
export const valueTokenAt = (target: EventTarget | null): HoveredToken | null => {
  const chip =
    target instanceof Element ? target.closest<HTMLElement>('[data-kind="value"]') : null;
  const rowId = chip?.closest<HTMLElement>('[data-row-id]')?.dataset.rowId;
  const columnId = chip?.dataset.columnId;
  return chip && rowId && columnId ? { chip, cell: { rowId, columnId } } : null;
};

export const conditionAt = (target: EventTarget | null): SentenceCellId | null => {
  const condition =
    target instanceof Element ? target.closest<HTMLElement>('[data-condition]') : null;
  const rowId = condition?.closest<HTMLElement>('li[data-row-id]')?.dataset.rowId;
  const columnId = condition?.dataset.condition;
  return rowId && columnId ? { rowId, columnId } : null;
};

/** The input token at `target` that stops for its cell, the rule wording no value for it. */
const inputStopAt = (target: EventTarget | null): SentenceCellId | null => {
  const stop =
    target instanceof Element
      ? target.closest<HTMLElement>('[data-kind="input"][data-stop]')
      : null;
  const rowId = stop?.closest<HTMLElement>('li[data-row-id]')?.dataset.rowId;
  const columnId = stop?.dataset.columnId;
  return rowId && columnId ? { rowId, columnId } : null;
};

/** The `+N more` count at `target`, which stands for its condition's hidden values. */
const moreValuesAt = (target: EventTarget | null): SentenceCellId | null => {
  const more = target instanceof Element ? target.closest<HTMLElement>('[data-more-values]') : null;
  const rowId = more?.closest<HTMLElement>('li[data-row-id]')?.dataset.rowId;
  const columnId = more?.dataset.columnId;
  return rowId && columnId ? { rowId, columnId } : null;
};

/** What a click on `target` selects: the cell of a value token, an input stop or a `+N more` count, else the rule of its row. */
export const clickedSelection = (target: EventTarget | null): SentenceSelection | null => {
  const element = target instanceof Element ? target : null;
  const rowId = element?.closest<HTMLElement>('li[data-row-id]')?.dataset.rowId;
  const columnId =
    valueTokenAt(target)?.cell.columnId ??
    inputStopAt(target)?.columnId ??
    conditionAt(target)?.columnId ??
    element?.closest<HTMLElement>('[data-more-values]')?.dataset.columnId;
  if (rowId === undefined) return null;
  return selectionOf(rowId, columnId);
};

/** The value a click on `target` hit: its cell and its place among the cell's values, the first for an input stop, its condition or a `+N more` count. */
export const clickedValue = (target: EventTarget | null): SentenceValueId | null => {
  const chip = target instanceof Element ? target.closest<HTMLElement>('[data-value-index]') : null;
  const hit = valueTokenAt(chip);
  const index = Number(chip?.dataset.valueIndex);
  if (hit && Number.isInteger(index)) return { ...hit.cell, index };
  const stop = inputStopAt(target) ?? conditionAt(target) ?? moreValuesAt(target);
  return stop ? { ...stop, index: 0 } : null;
};

/** The part of a condition a click hit: its input name, its operator wording, or one of its values. */
export type ConditionPart =
  | { kind: 'name' }
  | { kind: 'operator' }
  | { kind: 'value'; index: number };

/** The part a click on `target` hit: an input name, a value, or a condition's words; null elsewhere and on card actions. Only a condition's cell reads it. */
export const clickedPart = (target: EventTarget | null): ConditionPart | null => {
  if (!(target instanceof Element)) return null;
  if (target.closest('[data-rule-action]')) return null;
  if (target.closest('[data-kind="input"]')) return { kind: 'name' };
  const chip = target.closest<HTMLElement>('[data-value-index]');
  const index = Number(chip?.dataset.valueIndex);
  if (chip && Number.isInteger(index)) return { kind: 'value', index };
  return target.closest('[data-condition]') ? { kind: 'operator' } : null;
};

/** The mounted card of a row. */
export const cardOf = (container: HTMLElement, rowId: string): HTMLElement | undefined =>
  [...container.querySelectorAll<HTMLElement>('li[data-row-id]')].find(
    (card) => card.dataset.rowId === rowId
  );

/** A card's stop of a cell: its first value chip, else its input when the card shows no value for it. */
export const cellOf = (card: HTMLElement, columnId: string): HTMLElement | undefined => {
  const ofCell = (kind: string) =>
    [...card.querySelectorAll<HTMLElement>(`[data-kind="${kind}"]`)].find(
      (token) => token.dataset.columnId === columnId
    );
  return ofCell('value') ?? ofCell('input');
};

/** A card's chip of one value of a cell. */
export const valueChipOf = (card: HTMLElement, value: SentenceValueId): HTMLElement | undefined =>
  [...card.querySelectorAll<HTMLElement>('[data-value-index]')].find(
    (token) =>
      token.dataset.columnId === value.columnId && token.dataset.valueIndex === String(value.index)
  );

/** A condition's remove action: the cell it clears. */
interface RuleClearAction {
  action: 'clear';
  cell: SentenceCellId;
}

/** A card action that opens a menu, and the button it hangs from. */
interface RuleMenuAction {
  action: 'conditions' | 'rule';
  rowId: string;
  trigger: HTMLElement;
}

/** Which of a card's menus: its add-condition or its rule actions. */
export type RuleMenuKind = RuleMenuAction['action'];

/** A card's own action, as its `data-rule-action` button names it. */
export type RuleAction = RuleClearAction | RuleMenuAction;

/** The card action a click on `target` hit. */
export const clickedAction = (target: EventTarget | null): RuleAction | null => {
  const button =
    target instanceof Element ? target.closest<HTMLElement>('[data-rule-action]') : null;
  const rowId = button?.closest<HTMLElement>('li[data-row-id]')?.dataset.rowId;
  const columnId = button?.dataset.columnId;
  if (!button || !rowId) return null;
  if (button.dataset.ruleAction === 'clear') {
    return columnId ? { action: 'clear', cell: { rowId, columnId } } : null;
  }
  const action = button.dataset.ruleAction;
  return action === 'conditions' || action === 'rule' ? { action, rowId, trigger: button } : null;
};

/** The rule whose drag handle a press on `target` hit. */
export const pressedDragHandle = (target: EventTarget | null): string | undefined =>
  target instanceof Element
    ? target.closest('[data-rule-action="drag"]')?.closest<HTMLElement>('li[data-row-id]')?.dataset
        .rowId
    : undefined;

/** The decision a click on `target` opens: its linked input's. */
export const clickedDecision = (target: EventTarget | null): string | undefined =>
  target instanceof Element
    ? target.closest<HTMLElement>('[data-rule-action="decision"]')?.dataset.decisionId
    : undefined;

/** The decision a cell stop opens: the one its input links to in the same card. */
export const stopDecisionOf = (target: EventTarget | null): string | undefined => {
  const stop = target instanceof Element ? target.closest<HTMLElement>('[data-kind]') : null;
  const card = stop?.closest<HTMLElement>('li[data-row-id]');
  const links = card?.querySelectorAll<HTMLElement>('[data-decision-id]') ?? [];
  return [...links].find((link) => link.dataset.columnId === stop?.dataset.columnId)?.dataset
    .decisionId;
};

/** Whether a click on `target` hit the add-rule action after the rules. */
export const clickedAddRule = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest('[data-add-rule] button') !== null;

/** A card's add-condition button. */
export const addConditionOf = (card: HTMLElement): HTMLElement | null =>
  card.querySelector<HTMLElement>('[data-rule-action="conditions"]');
