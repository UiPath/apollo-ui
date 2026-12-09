import { MULTI_SENTENCE_RULES } from './__fixtures__/sentences.fixtures';
import { sentenceRuleOffsets } from './sentenceRuleHeights';

describe('sentenceRuleOffsets', () => {
  it('sums the heights in order', () => {
    expect(sentenceRuleOffsets(MULTI_SENTENCE_RULES)).toEqual([0, 176, 304, 358, 412, 466]);
  });

  it('adds a line for a named rule and none for a blank name', () => {
    const names = ['Prime', ' '];
    const rules = MULTI_SENTENCE_RULES.slice(0, 2).map((rule, index) => ({
      ...rule,
      name: names[index],
    }));
    expect(sentenceRuleOffsets(rules)).toEqual([0, 200, 328]);
  });

  it('adds a line for every note with text', () => {
    const [first, second] = MULTI_SENTENCE_RULES;
    if (!first || !second) throw new Error('fixture rules missing');
    const rules = [
      {
        ...first,
        notes: [
          { id: '1', label: 'Requirement', text: 'R-1' },
          { id: '2', label: 'Source', text: 'p. 4' },
        ],
      },
      { ...second, notes: [{ id: '1', label: 'Requirement', text: ' ' }] },
    ];
    expect(sentenceRuleOffsets(rules)).toEqual([0, 226, 354]);
  });

  it('adds a line for a blank note when notes are editable', () => {
    const [first] = MULTI_SENTENCE_RULES;
    if (!first) throw new Error('fixture rule missing');
    const rules = [{ ...first, notes: [{ id: '1', label: 'Requirement', text: ' ' }] }];
    expect(sentenceRuleOffsets(rules)).toEqual([0, 176]);
    expect(sentenceRuleOffsets(rules, undefined, true)).toEqual([0, 202]);
  });
});
