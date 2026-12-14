import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { SHARED_DEPENDENCY, tableOf } from './__fixtures__/decisionGraph.fixtures';
import { tableColumns, wordedRules } from './__fixtures__/editableSentences.fixtures';
import {
  COLUMN_TYPES,
  GRID_SENTENCE_POLICY,
  HIT_POLICIES,
} from './__fixtures__/sentences.fixtures';
import type { FixtureGraphProps } from './__fixtures__/textMode';
import { DecisionGraphText } from './DecisionGraphText';
import type { SentenceCitation } from './sentenceTypes';

/** A citation's accessible name: its visible text, then this action. */
const opening = (action: string) =>
  new RegExp(`, ${action.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);

const CITATION: SentenceCitation = {
  kind: 'box',
  page: 4,
  box: { x: 1, y: 2, width: 3, height: 4 },
};

const firstId = () => SHARED_DEPENDENCY.nodes[0]?.id ?? '';
const firstLabel = () => {
  const node = SHARED_DEPENDENCY.nodes[0];
  return node?.kind === 'decision' ? node.label : '';
};

const open = () => ({ expanded: new Set([firstId()]), onChange: vi.fn() });

const graph = (props: Partial<FixtureGraphProps> = {}) => (
  <DecisionGraphText
    nodes={SHARED_DEPENDENCY.nodes}
    renderBody={() => ({ kind: 'other', content: null })}
    mode={{ kind: 'read', selected: null }}
    dataTestId="graph"
    {...props}
  />
);

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('DecisionGraphText citations', () => {
  afterEach(cleanup);

  it('shows no citation without citations', () => {
    render(graph());
    expect(screen.queryAllByRole('button', { name: /Open source/ })).toHaveLength(0);
  });

  it('puts a cited decision citation as the first line of its open card body', () => {
    render(
      graph({
        expansion: open(),
        renderBody: () => ({ kind: 'other', content: <p data-testid="body-text">Rules</p> }),
        citations: {
          kind: 'cited',
          decisions: new Map([[firstId(), [CITATION]]]),
          onOpenCitation: vi.fn(),
        },
      })
    );
    const card = within(screen.getByTestId(`graph-decision-${firstId()}`));
    const line = card.getByTestId(`graph-citation-${firstId()}`);
    expect(line).toHaveAccessibleName(opening(`Open source of ${firstLabel()}, page 4`));
    expect(line).toHaveTextContent('Page 4');
    expect(line.getAttribute('title')).toBe('Page 4');
    expect(line.className).not.toContain('opacity-0');
    const body = card.getByTestId(`graph-body-${firstId()}`);
    expect(body.firstElementChild?.contains(line)).toBe(true);
    expect(body.firstElementChild?.nextElementSibling).toBe(card.getByTestId('body-text'));
  });

  it('leaves an open card far from the scrollport to its placeholder, which already holds its citations', () => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    render(
      graph({
        expansion: open(),
        citations: {
          kind: 'cited',
          decisions: new Map([[firstId(), [CITATION]]]),
          onOpenCitation: vi.fn(),
        },
      })
    );
    const body = screen.getByTestId(`graph-body-${firstId()}`);
    expect(body.querySelector('[data-graph-placeholder]')).not.toBeNull();
    expect(screen.queryByTestId(`graph-citation-${firstId()}`)).toBeNull();
  });

  it('shows a folded decision no citation', () => {
    render(
      graph({
        citations: {
          kind: 'cited',
          decisions: new Map([[firstId(), [CITATION]]]),
          onOpenCitation: vi.fn(),
        },
      })
    );
    expect(screen.queryAllByRole('button', { name: /Open source/ })).toHaveLength(0);
  });

  it('shows the source and page of a decision citation, and opens it on click', async () => {
    const onOpenCitation = vi.fn();
    const onToggle = vi.fn();
    const sourced: SentenceCitation = {
      kind: 'page',
      page: 9,
      source: { id: 'um', name: 'UM policy' },
    };
    render(
      graph({
        mode: { kind: 'read', selected: firstId() },
        expansion: { expanded: new Set([firstId()]), onChange: onToggle },
        citations: {
          kind: 'cited',
          decisions: new Map([[firstId(), [sourced]]]),
          onOpenCitation,
        },
      })
    );
    const button = screen.getByTestId(`graph-citation-${firstId()}`);
    expect(within(button).getByText('UM policy, p. 9')).toBeTruthy();
    expect(button).toHaveAccessibleName(
      opening(`Open source of ${firstLabel()}, UM policy, page 9`)
    );
    await userEvent.click(button);
    expect(onOpenCitation).toHaveBeenCalledTimes(1);
    expect(onOpenCitation.mock.calls[0]?.[0]).toBe(sourced);
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('leaves focus where the host moved it on Enter', async () => {
    const viewer = document.createElement('button');
    document.body.append(viewer);
    render(
      graph({
        mode: { kind: 'read', selected: firstId() },
        expansion: open(),
        citations: {
          kind: 'cited',
          decisions: new Map([[firstId(), [CITATION]]]),
          onOpenCitation: () => viewer.focus(),
        },
      })
    );
    screen.getByTestId(`graph-citation-${firstId()}`).focus();
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(viewer);
    viewer.remove();
  });

  it('shows one button per citation of a decision', async () => {
    const onOpenCitation = vi.fn();
    const other: SentenceCitation = { kind: 'page', page: 9 };
    render(
      graph({
        expansion: open(),
        citations: {
          kind: 'cited',
          decisions: new Map([[firstId(), [CITATION, other]]]),
          onOpenCitation,
        },
      })
    );
    const heading = within(screen.getByTestId(`graph-decision-${firstId()}`));
    expect(heading.getAllByRole('button', { name: /Open source/ })).toHaveLength(2);
    await userEvent.click(
      heading.getByRole('button', { name: opening(`Open source of ${firstLabel()}, page 9`) })
    );
    expect(onOpenCitation).toHaveBeenCalledWith(other);
  });

  it('puts the table body citations in its card body and the mark on its heading, after the name', () => {
    const table = tableOf(2);
    render(
      graph({
        expansion: open(),
        renderBody: (id) => ({
          kind: 'table',
          text: {
            table: {
              rules: wordedRules(table),
              ...tableColumns(table),
              hitPolicy: GRID_SENTENCE_POLICY,
            },
            hitPolicies: HIT_POLICIES,
            columnTypes: COLUMN_TYPES,
            ariaLabel: `Rules of ${id}`,
            dataTestId: `text-${id}`,
            mode: { kind: 'read', selected: null },
            citations: {
              kind: 'cited',
              decision: [CITATION],
              rules: new Map(),
              onOpenCitation: vi.fn(),
            },
            headerMark: { tone: 'error', title: 'Broken', glyph: true },
          },
        }),
      })
    );
    expect(
      within(screen.getByTestId(`graph-decision-${firstId()}`)).getByTestId(
        `graph-citation-${firstId()}`
      )
    ).toBeTruthy();
    expect(screen.getByTestId(`graph-toggle-${firstId()}`).nextElementSibling).toBe(
      screen.getByTestId(`graph-mark-${firstId()}`)
    );
  });

  it.each([
    ['warning', 'error', 'Broken', { kind: 'decision' }],
    ['error', 'warning', 'Overlap', { kind: 'rule', rowId: 'r1' }],
  ] as const)('heads a card with a %s node mark and a %s table mark by the more severe one, and reveals what it shows', async (nodeTone, tableTone, shown, target) => {
    const onReveal = vi.fn();
    const table = tableOf(2);
    const nodes = SHARED_DEPENDENCY.nodes.map((node, index) =>
      index === 0 && node.kind === 'decision'
        ? {
            ...node,
            mark: {
              kind: 'rule' as const,
              rowId: 'r1',
              mark: { tone: nodeTone, title: 'Overlap', glyph: true as const },
            },
          }
        : node
    );
    render(
      graph({
        nodes,
        renderBody: () => ({
          kind: 'table',
          text: {
            table: {
              rules: wordedRules(table),
              ...tableColumns(table),
              hitPolicy: GRID_SENTENCE_POLICY,
            },
            hitPolicies: HIT_POLICIES,
            columnTypes: COLUMN_TYPES,
            ariaLabel: 'Rules',
            dataTestId: 'text',
            mode: { kind: 'read', selected: null },
            headerMark: { tone: tableTone, title: 'Broken', glyph: true },
          },
        }),
        mode: { kind: 'select', selected: null, onReveal },
      })
    );
    expect(screen.getByTestId(`graph-mark-${firstId()}`)).toHaveAttribute('data-mark-title', shown);
    screen.getByTestId(`graph-mark-${firstId()}`).focus();
    await userEvent.keyboard('{Enter}');
    expect(onReveal).toHaveBeenCalledWith({ ...target, decisionId: firstId() });
  });

  it('draws no second frame around a table body inside its card', async () => {
    const table = tableOf(2);
    render(
      graph({
        mode: { kind: 'read', selected: firstId() },
        expansion: { expanded: new Set([firstId()]), onChange: vi.fn() },
        renderBody: (id) => ({
          kind: 'table',
          text: {
            table: {
              rules: wordedRules(table),
              ...tableColumns(table),
              hitPolicy: GRID_SENTENCE_POLICY,
            },
            hitPolicies: HIT_POLICIES,
            columnTypes: COLUMN_TYPES,
            ariaLabel: `Rules of ${id}`,
            dataTestId: `text-${id}`,
            mode: { kind: 'read', selected: null },
          },
        }),
      })
    );
    expect((await screen.findByTestId(`text-${firstId()}-column`)).className).not.toMatch(
      /\bborder\b/
    );
  });
});
