import { describe, expect, it, vi } from 'vitest';
import type { GridMenuEntry } from './GridMenu';
import { conditionEntriesOf, type RuleMenuLabels } from './ruleMenuEntries';
import type { SentenceBand, SentenceRule } from './sentenceTypes';

const LABELS = {
  addInput: 'Add input column',
  outcomeOf: (decision: string) => `The outcome of ${decision}`,
} as RuleMenuLabels;

const RULE: SentenceRule = { rowId: 'r1', heading: [], lead: ['in every case'], lines: [] };

const BANDS: SentenceBand[] = [
  {
    id: 'inputs',
    label: 'Inputs',
    columns: [
      { id: 'age', name: 'age', icon: null },
      { id: 'income', name: 'income', icon: null, outcomeOf: 'Net income' },
    ],
  },
];

const entriesOf = () =>
  conditionEntriesOf(
    { inputIds: ['age', 'income'], onDeleteRule: vi.fn() },
    LABELS,
    RULE,
    BANDS,
    vi.fn()
  );

const itemOf = (entries: readonly GridMenuEntry[], label: string) =>
  entries.find((entry) => 'label' in entry && entry.label === label);

describe('conditionEntriesOf', () => {
  it('describes an input another decision produces by that decision', () => {
    expect(itemOf(entriesOf(), 'income')).toMatchObject({
      description: 'The outcome of Net income',
    });
  });

  it('gives no description to an input no decision produces', () => {
    expect(itemOf(entriesOf(), 'age')).not.toHaveProperty('description');
  });
});
