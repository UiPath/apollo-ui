import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { GRID_SENTENCE_RULES } from './__fixtures__/sentences.fixtures';
import type { RuleDiff } from './decisionTextDiff';
import { RuleCard, type RuleCardMode } from './RuleCard';
import type { SentenceRule } from './sentenceTypes';
import { useDecisionTextEditLabels, useDecisionTextLabels } from './useDecisionTextStrings';

afterEach(cleanup);

const rule = GRID_SENTENCE_RULES[1] as SentenceRule;

const UPDATE: RuleDiff = {
  change: 'update',
  number: 2,
  movedFrom: undefined,
  tokens: new Map(),
  removedOutcomes: [],
  removedLines: [],
};

type CardKind = 'read' | 'edit' | 'diff';

const Card = ({ changed, kind = 'read' }: { changed: boolean; kind?: CardKind }) => {
  const labels = useDecisionTextLabels();
  const editLabels = useDecisionTextEditLabels();
  const mode: RuleCardMode =
    kind === 'diff'
      ? { kind: 'diff', diff: UPDATE }
      : kind === 'edit'
        ? {
            kind: 'edit',
            editLabels,
            openMenu: undefined,
            pendingColumnId: undefined,
            onRenameRule: undefined,
            draggable: true,
          }
        : { kind: 'read' };
  return (
    <ul>
      <RuleCard
        rule={rule}
        position={2}
        setSize={3}
        numbered
        mark={undefined}
        hint={undefined}
        changed={changed}
        selectedColumnId={undefined}
        selectable={false}
        decisionLinks={false}
        citations={{ kind: 'none' }}
        idPrefix="p"
        dataTestId="card"
        labels={labels}
        {...mode}
      />
    </ul>
  );
};

const badge = () => document.querySelector<HTMLElement>('[data-changed-badge]');

describe('RuleCard', () => {
  it('marks a changed rule with a pencil and reads it as Changed', () => {
    render(<Card changed />);
    const shown = badge();
    expect(shown).not.toBeNull();
    expect(shown?.getAttribute('title')).toBe('Changed');
    expect(shown?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByRole('listitem').getAttribute('aria-label')).toMatch(/^Changed 2 /);
  });

  it('marks no pencil on a rule the host does not call changed', () => {
    render(<Card changed={false} />);
    expect(badge()).toBeNull();
    expect(screen.getByRole('listitem').getAttribute('aria-label')).not.toMatch(/Changed/);
  });

  it('shows no pencil in a diff', () => {
    render(<Card changed kind="diff" />);
    expect(badge()).toBeNull();
    expect(screen.getByRole('listitem').getAttribute('aria-label')).toMatch(/^Changed 2 /);
  });

  it('keeps the pencil while the grip replaces the number', () => {
    render(<Card changed kind="edit" />);
    const shown = badge();
    const grip = document.querySelector('[data-rule-action="drag"]');
    const number = shown?.parentElement?.querySelector('.group-hover\\/row\\:invisible');
    expect(grip).not.toBeNull();
    expect(number?.textContent).toBe('2');
    expect(shown).not.toBeNull();
    expect(number?.contains(shown)).toBe(false);
  });
});
