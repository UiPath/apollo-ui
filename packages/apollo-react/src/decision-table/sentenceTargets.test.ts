import { afterEach, describe, expect, it } from 'vitest';
import { clickedPart } from './sentenceTargets';

const conditionMarkup = `
  <span data-condition="age">
    <span data-kind="input">age</span>
    <span data-words> is between </span>
    <span data-kind="value" data-value-index="0">18</span>
    and
    <span data-kind="value" data-value-index="1">30</span>
    <button data-rule-action="clear">×</button>
  </span>
  <span data-outside>else</span>
`;

const partOf = (selector: string) => clickedPart(document.querySelector(selector));

describe('clickedPart', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('names the part of a condition a click hit', () => {
    document.body.innerHTML = conditionMarkup;
    expect(partOf('[data-kind="input"]')).toEqual({ kind: 'name' });
    expect(partOf('[data-words]')).toEqual({ kind: 'operator' });
    expect(partOf('[data-value-index="1"]')).toEqual({ kind: 'value', index: 1 });
  });

  it('is null on a card action and outside a condition', () => {
    document.body.innerHTML = conditionMarkup;
    expect(partOf('[data-rule-action]')).toBeNull();
    expect(partOf('[data-outside]')).toBeNull();
    expect(clickedPart(null)).toBeNull();
  });
});
