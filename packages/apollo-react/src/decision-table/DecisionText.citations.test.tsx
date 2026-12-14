import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { useState } from 'react';
import { vi } from 'vitest';
import {
  DIFF_COLUMNS,
  DIFF_POLICY,
  DIFF_RULES,
  EVERY_STATE_DIFF,
} from './__fixtures__/diffSentences.fixtures';
import {
  GRID_SENTENCE_COLUMNS,
  GRID_SENTENCE_POLICY,
  GRID_SENTENCE_RULES,
  MULTI_SENTENCE_COLUMNS,
  MULTI_SENTENCE_POLICY,
  manySentenceRules,
} from './__fixtures__/sentences.fixtures';
import { type FixtureTextProps, textPropsOf } from './__fixtures__/textMode';
import { DecisionText } from './DecisionText';
import type { DecisionTextCitations, SentenceCitation, SentenceSelection } from './sentenceTypes';

/** A citation's accessible name: its visible text, then this action. */
const opening = (action: string) =>
  new RegExp(`, ${action.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);

const BOX = { x: 10, y: 20, width: 300, height: 40 };
const DECISION_CITATION: SentenceCitation = { kind: 'page', page: 1 };
const DECISION_BOX_CITATION: SentenceCitation = {
  kind: 'box',
  page: 2,
  box: BOX,
};
const RULE_CITATION: SentenceCitation = { kind: 'block', page: 3, blockId: 7, box: BOX };

const firstRowId = () => GRID_SENTENCE_RULES[0]?.rowId ?? '';
const secondRowId = () => GRID_SENTENCE_RULES[1]?.rowId ?? '';

const cited = (onOpenCitation = vi.fn()): DecisionTextCitations => ({
  kind: 'cited',
  decision: [DECISION_CITATION],
  rules: new Map([[firstRowId(), [RULE_CITATION]]]),
  onOpenCitation,
});

const renderView = (props: Partial<Parameters<typeof textPropsOf>[0]> = {}) =>
  render(
    <DecisionText
      name="Discount"
      {...(textPropsOf({
        rules: GRID_SENTENCE_RULES,
        ...GRID_SENTENCE_COLUMNS,
        hitPolicy: GRID_SENTENCE_POLICY,
        ariaLabel: 'Rules',
        dataTestId: 'nl',
        ...props,
      }) satisfies FixtureTextProps)}
    />
  );

const card = (rowId: string) => screen.getByTestId(`nl-row-${rowId}`);

describe('DecisionText citations', () => {
  afterEach(cleanup);

  it('shows no citation button without citations', () => {
    renderView();
    expect(screen.queryByTestId('nl-citation')).toBeNull();
    expect(screen.queryAllByRole('button', { name: /Open source/ })).toHaveLength(0);
  });

  it('puts the decision citation on the header and each cited rule on its card', () => {
    renderView({ citations: cited() });
    expect(
      within(screen.getByTestId('nl-header')).getByRole('button', {
        name: opening('Open source of this decision, page 1'),
      })
    ).toBeTruthy();
    expect(within(card(firstRowId())).getByTestId(`nl-citation-${firstRowId()}`)).toBeTruthy();
    expect(within(card(secondRowId())).queryByTestId(`nl-citation-${secondRowId()}`)).toBeNull();
  });

  it('shows no rule citation until the rule is selected, then a line in the tab order', () => {
    const view = renderView({ citations: cited(), selected: null, onSelect: vi.fn() });
    expect(screen.queryByTestId(`nl-citation-${firstRowId()}`)).toBeNull();

    view.rerender(
      <DecisionText
        name="Discount"
        {...textPropsOf({
          rules: GRID_SENTENCE_RULES,
          ...GRID_SENTENCE_COLUMNS,
          hitPolicy: GRID_SENTENCE_POLICY,
          ariaLabel: 'Rules',
          dataTestId: 'nl',
          citations: cited(),
          selected: { kind: 'rule', rowId: firstRowId() },
          onSelect: vi.fn(),
        })}
      />
    );
    const line = screen.getByTestId(`nl-citation-${firstRowId()}`);
    expect(line.closest('[data-rule-citations]')).not.toBeNull();
    expect(line.tabIndex).toBe(0);
  });

  it("opens the rule citation from the selected rule's line", async () => {
    const onOpenCitation = vi.fn();
    renderView({
      citations: cited(onOpenCitation),
      selected: { kind: 'rule', rowId: firstRowId() },
      onSelect: vi.fn(),
    });
    await userEvent.click(screen.getByTestId(`nl-citation-${firstRowId()}`));
    expect(onOpenCitation).toHaveBeenCalledTimes(1);
    expect(onOpenCitation).toHaveBeenCalledWith(RULE_CITATION);
  });

  it('opens the decision citation from the header', async () => {
    const onOpenCitation = vi.fn();
    renderView({ citations: cited(onOpenCitation) });
    await userEvent.click(
      screen.getByRole('button', { name: opening('Open source of this decision, page 1') })
    );
    expect(onOpenCitation).toHaveBeenCalledTimes(1);
    expect(onOpenCitation).toHaveBeenCalledWith(DECISION_CITATION);
  });

  it('opens a selected rule citation with Enter without moving the selection', async () => {
    const onOpenCitation = vi.fn();
    const onSelect = vi.fn();
    renderView({
      citations: cited(onOpenCitation),
      selected: { kind: 'rule', rowId: firstRowId() },
      onSelect,
    });
    const button = screen.getByTestId(`nl-citation-${firstRowId()}`);
    button.focus();
    await userEvent.keyboard('{Enter}');
    fireEvent.keyDown(button, { key: 'ArrowDown' });
    expect(onOpenCitation).toHaveBeenCalledTimes(1);
    expect(onOpenCitation).toHaveBeenCalledWith(RULE_CITATION);
    expect(onSelect).not.toHaveBeenCalledWith({ kind: 'rule', rowId: secondRowId() });
  });

  it('tells a read view with rule citations how to reach them', () => {
    renderView({ citations: cited() });
    const view = screen.getByRole('region', { name: 'Rules' });
    expect(view.getAttribute('aria-keyshortcuts')).toBe('Enter');
    expect(view.getAttribute('aria-description')).toBe("Press Enter to reach the rules' sources");
  });

  it.each([
    ['no citations', {}],
    ['a selectable view', { citations: cited(), selected: null, onSelect: vi.fn() }],
    [
      'only a decision citation',
      {
        citations: {
          kind: 'cited',
          decision: [DECISION_CITATION],
          rules: new Map(),
          onOpenCitation: vi.fn(),
        } satisfies DecisionTextCitations,
      },
    ],
  ] as const)('gives no citation key hint with %s', (_, props) => {
    renderView(props);
    const view = screen.getByRole('region', { name: 'Rules' });
    expect(view.hasAttribute('aria-keyshortcuts')).toBe(false);
    expect(view.hasAttribute('aria-description')).toBe(false);
  });

  it.each([
    ['no citations', {}, 'Control+K', 'Host hint'],
    [
      'rule citations',
      { citations: cited() },
      'Control+K Enter',
      "Host hint Press Enter to reach the rules' sources",
    ],
  ] as const)('keeps the host keys and description with %s', (_, props, keys, description) => {
    renderView({
      ...props,
      containerProps: { 'aria-keyshortcuts': 'Control+K', 'aria-description': 'Host hint' },
    });
    const view = screen.getByRole('region', { name: 'Rules' });
    expect(view.getAttribute('aria-keyshortcuts')).toBe(keys);
    expect(view.getAttribute('aria-description')).toBe(description);
  });

  it('keeps rule citations out of the tab order in read mode', () => {
    renderView({ citations: cited() });
    expect(screen.getByTestId(`nl-citation-${firstRowId()}`).tabIndex).toBe(-1);
  });

  it('reaches rule citations in read mode with Enter on the view, then the arrow keys', async () => {
    const second: SentenceCitation = { kind: 'page', page: 5 };
    renderView({
      citations: {
        kind: 'cited',
        decision: [],
        rules: new Map([
          [firstRowId(), [RULE_CITATION, second]],
          [secondRowId(), [RULE_CITATION]],
        ]),
        onOpenCitation: vi.fn(),
      },
    });
    const view = screen.getByRole('region', { name: 'Rules' });
    view.focus();
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(screen.getByTestId(`nl-citation-${firstRowId()}`));
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(screen.getByTestId(`nl-citation-${firstRowId()}-1`));
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(screen.getByTestId(`nl-citation-${secondRowId()}`));
    await userEvent.keyboard('{ArrowUp}');
    expect(document.activeElement).toBe(screen.getByTestId(`nl-citation-${firstRowId()}-1`));
    await userEvent.keyboard('{Escape}');
    expect(document.activeElement).toBe(view);
  });

  it.each([
    '{Control>}{Enter}{/Control}',
    '{Meta>}{Enter}{/Meta}',
    '{Shift>}{Enter}{/Shift}',
    '{Alt>}{Enter}{/Alt}',
  ])('leaves %s on a read view to the host', async (keys) => {
    const onKeyDown = vi.fn();
    renderView({ citations: cited(), containerProps: { onKeyDown } });
    const view = screen.getByRole('region', { name: 'Rules' });
    view.focus();
    await userEvent.keyboard(keys);
    expect(document.activeElement).toBe(view);
    expect(onKeyDown).toHaveBeenCalledWith(expect.objectContaining({ key: 'Enter' }));
  });

  it('leaves Control+Home on a read view citation to the host', async () => {
    const onKeyDown = vi.fn();
    renderView({ citations: cited(), containerProps: { onKeyDown } });
    const button = screen.getByTestId(`nl-citation-${firstRowId()}`);
    button.focus();
    await userEvent.keyboard('{Control>}{Home}{/Control}');
    expect(document.activeElement).toBe(button);
    expect(onKeyDown).toHaveBeenCalledWith(expect.objectContaining({ key: 'Home' }));
  });

  it.each([
    '{Enter}',
    '{Escape}',
  ])('still passes %s it moves focus with to the host, as Tab on the view does', async (key) => {
    const onKeyDown = vi.fn();
    renderView({ citations: cited(), containerProps: { onKeyDown } });
    const view = screen.getByRole('region', { name: 'Rules' });
    view.focus();
    if (key === '{Escape}') screen.getByTestId(`nl-citation-${firstRowId()}`).focus();
    await userEvent.keyboard(key);
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it('moves among the citations of a rule whose id is empty', async () => {
    const rules = GRID_SENTENCE_RULES.map((rule, index) =>
      index === 0 ? { ...rule, rowId: '' } : rule
    );
    renderView({
      rules,
      citations: {
        kind: 'cited',
        decision: [],
        rules: new Map([
          ['', [RULE_CITATION, { kind: 'page', page: 5 }]],
          [secondRowId(), [RULE_CITATION]],
        ]),
        onOpenCitation: vi.fn(),
      },
    });
    screen.getByRole('region', { name: 'Rules' }).focus();
    await userEvent.keyboard('{Enter}{ArrowDown}');
    expect(document.activeElement).toBe(screen.getByTestId('nl-citation--1'));
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(screen.getByTestId(`nl-citation-${secondRowId()}`));
  });

  it('names a diff card citation by the rule number the card shows', () => {
    render(
      <DecisionText
        name="Discount"
        {...textPropsOf({
          rules: DIFF_RULES,
          ...DIFF_COLUMNS,
          hitPolicy: DIFF_POLICY,
          numbered: true,
          ariaLabel: 'Rules',
          dataTestId: 'nl',
          diff: { ...EVERY_STATE_DIFF, mode: 'full' },
          citations: {
            kind: 'cited',
            decision: [],
            rules: new Map([['r13', [RULE_CITATION]]]),
            onOpenCitation: vi.fn(),
          },
        })}
      />
    );
    const card = screen.getByTestId('nl-row-r13');
    const shown = card.textContent?.match(/^\D*(\d+)/)?.[1];
    expect(screen.getByTestId('nl-citation-r13')).toHaveAccessibleName(
      opening(`Open source of rule ${shown}, page 3`)
    );
  });

  it('keeps a read view citation out of the tab order on a row the host highlights', () => {
    renderView({ citations: cited(), selected: { kind: 'rule', rowId: firstRowId() } });
    expect(screen.getByTestId(`nl-citation-${firstRowId()}`).tabIndex).toBe(-1);
  });

  describe('in a windowed read view', () => {
    const MANY = manySentenceRules(400);
    const far = (rowIds: readonly string[], onOpenCitation = vi.fn()): DecisionTextCitations => ({
      kind: 'cited',
      decision: [],
      rules: new Map(rowIds.map((rowId) => [rowId, [RULE_CITATION, { kind: 'page', page: 8 }]])),
      onOpenCitation,
    });
    const renderMany = (rowIds: readonly string[]) =>
      render(
        <DecisionText
          name="Discount"
          {...textPropsOf({
            rules: MANY,
            ...MULTI_SENTENCE_COLUMNS,
            hitPolicy: MULTI_SENTENCE_POLICY,
            ariaLabel: 'Rules',
            dataTestId: 'nl',
            citations: far(rowIds),
          })}
        />
      );
    const focusedRowId = () =>
      document.activeElement?.closest<HTMLElement>('li[data-row-id]')?.dataset.rowId;

    it('reaches a citation outside the window with Enter on the view', async () => {
      renderMany(['row-350']);
      expect(screen.queryByTestId('nl-row-row-350')).toBeNull();
      screen.getByRole('region', { name: 'Rules' }).focus();
      await userEvent.keyboard('{Enter}');
      expect(document.activeElement).toBe(screen.getByTestId('nl-citation-row-350'));
    });

    it('leaves focus outside when the host moves it there before an off-window citation mounts', async () => {
      const outside = document.createElement('button');
      document.body.append(outside);
      const citations = far(['row-350']);
      const view = (selected: SentenceSelection | null) => (
        <DecisionText
          name="Discount"
          {...textPropsOf({
            rules: MANY,
            ...MULTI_SENTENCE_COLUMNS,
            hitPolicy: MULTI_SENTENCE_POLICY,
            ariaLabel: 'Rules',
            dataTestId: 'nl',
            citations,
            selected,
            containerProps: { onKeyDown: () => outside.focus() },
          })}
        />
      );
      const { rerender } = render(view(null));
      screen.getByRole('region', { name: 'Rules' }).focus();
      await userEvent.keyboard('{Enter}');
      rerender(view({ kind: 'rule', rowId: 'row-350' }));
      expect(screen.getByTestId('nl-citation-row-350')).toBeTruthy();
      expect(document.activeElement).toBe(outside);
      outside.remove();
    });

    it('reveals a mounted citation the arrows reach the way the view reveals its stops', async () => {
      const Host = () => {
        const [container, setContainer] = useState<HTMLDivElement | null>(null);
        return (
          <div ref={setContainer} style={{ overflowY: 'auto', height: 600 }}>
            {container && (
              <DecisionText
                name="Discount"
                {...textPropsOf({
                  rules: MANY,
                  ...MULTI_SENTENCE_COLUMNS,
                  hitPolicy: MULTI_SENTENCE_POLICY,
                  ariaLabel: 'Rules',
                  dataTestId: 'nl',
                  citations: far(['row-0', 'row-1']),
                  scroll: { container },
                })}
              />
            )}
          </div>
        );
      };
      render(<Host />);
      screen.getByRole('region', { name: 'Rules' }).focus();
      await userEvent.keyboard('{Enter}');
      const target = screen.getByTestId('nl-citation-row-1');
      const reveal = vi.fn();
      target.scrollIntoView = reveal;
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      expect(document.activeElement).toBe(target);
      expect(reveal).toHaveBeenCalled();
    });

    it('crosses a gap wider than the window with the arrows, and Home and End reach the ends', async () => {
      renderMany(['row-1', 'row-350', 'row-399']);
      screen.getByRole('region', { name: 'Rules' }).focus();
      await userEvent.keyboard('{Enter}{ArrowDown}{ArrowDown}');
      expect(document.activeElement).toBe(screen.getByTestId('nl-citation-row-350'));
      await userEvent.keyboard('{ArrowUp}');
      expect(document.activeElement).toBe(screen.getByTestId('nl-citation-row-1-1'));
      await userEvent.keyboard('{End}');
      expect(document.activeElement).toBe(screen.getByTestId('nl-citation-row-399-1'));
      await userEvent.keyboard('{Home}');
      expect(focusedRowId()).toBe('row-1');
      expect(document.activeElement).toBe(screen.getByTestId('nl-citation-row-1'));
    });
  });

  it('shows the header citation as a line under the header row', () => {
    renderView({ citations: cited() });
    const line = screen.getByTestId('nl-citation');
    expect(within(line).getByText('Page 1')).toBeTruthy();
    expect(line.closest('ul')?.parentElement).toBe(screen.getByTestId('nl-header'));
  });

  it('names each citation by its rule, and numbers those sharing a page', () => {
    const box: SentenceCitation = { kind: 'box', page: 3, box: BOX };
    renderView({
      citations: {
        kind: 'cited',
        decision: [DECISION_CITATION],
        rules: new Map([
          [firstRowId(), [RULE_CITATION, box, { kind: 'page', page: 4 }]],
          [secondRowId(), [RULE_CITATION]],
        ]),
        onOpenCitation: vi.fn(),
      },
    });
    const names = (rowId: string) =>
      within(card(rowId))
        .getAllByRole('button', { name: /Open source/ })
        .map((button) => button.getAttribute('aria-label')?.replace(/^.*?, (?=Open)/, ''));
    expect(names(firstRowId())).toEqual([
      'Open source 1 of rule 1, page 3',
      'Open source 2 of rule 1, page 3',
      'Open source of rule 1, page 4',
    ]);
    expect(names(secondRowId())).toEqual(['Open source of rule 2, page 3']);
  });

  it('shows a rule citation only on its selected row', () => {
    renderView({
      citations: cited(),
      selected: { kind: 'rule', rowId: secondRowId() },
      onSelect: vi.fn(),
    });
    expect(screen.queryByTestId(`nl-citation-${firstRowId()}`)).toBeNull();
  });

  it.each(['{Enter}', ' '])('keeps focus on a rule citation after %s', async (key) => {
    const onOpenCitation = vi.fn();
    const Host = () => {
      const [selected, setSelected] = useState<SentenceSelection | null>({
        kind: 'rule',
        rowId: firstRowId(),
      });
      return (
        <DecisionText
          name="Discount"
          {...textPropsOf({
            rules: GRID_SENTENCE_RULES,
            ...GRID_SENTENCE_COLUMNS,
            hitPolicy: GRID_SENTENCE_POLICY,
            ariaLabel: 'Rules',
            dataTestId: 'nl',
            citations: cited(onOpenCitation),
            selected,
            onSelect: setSelected,
          })}
        />
      );
    };
    render(<Host />);
    const button = screen.getByTestId(`nl-citation-${firstRowId()}`);
    button.focus();
    await userEvent.keyboard(key);
    expect(onOpenCitation).toHaveBeenCalledWith(RULE_CITATION);
    expect(document.activeElement).toBe(button);
  });

  it.each(['{Enter}', ' '])('leaves focus where the host moved it on %s', async (key) => {
    const viewer = document.createElement('button');
    document.body.append(viewer);
    renderView({
      citations: cited(vi.fn(() => viewer.focus())),
      selected: { kind: 'rule', rowId: firstRowId() },
      onSelect: vi.fn(),
    });
    screen.getByTestId(`nl-citation-${firstRowId()}`).focus();
    await userEvent.keyboard(key);
    expect(document.activeElement).toBe(viewer);
    viewer.remove();
  });

  it('shows one button per citation of a rule and of the decision, each opening its own', async () => {
    const onOpenCitation = vi.fn();
    const second: SentenceCitation = { kind: 'page', page: 5 };
    renderView({
      citations: {
        kind: 'cited',
        decision: [DECISION_CITATION, DECISION_BOX_CITATION],
        rules: new Map([[firstRowId(), [RULE_CITATION, second]]]),
        onOpenCitation,
      },
    });
    const header = within(screen.getByTestId('nl-header'));
    expect(header.getAllByRole('button', { name: /Open source/ })).toHaveLength(2);
    await userEvent.click(
      header.getByRole('button', { name: opening('Open source of this decision, page 2') })
    );
    expect(onOpenCitation).toHaveBeenLastCalledWith(DECISION_BOX_CITATION);
    const rule = within(card(firstRowId()));
    expect(rule.getAllByRole('button', { name: /Open source/ })).toHaveLength(2);
    await userEvent.click(
      rule.getByRole('button', { name: opening('Open source of rule 1, page 5') })
    );
    expect(onOpenCitation).toHaveBeenLastCalledWith(second);
  });

  const sourced: SentenceCitation = {
    kind: 'page',
    page: 6,
    source: { id: 'um', name: 'UM policy' },
    quote: 'Prior authorization applies',
  };
  const sourcedCitations = (onOpenCitation = vi.fn()): DecisionTextCitations => ({
    kind: 'cited',
    decision: [],
    rules: new Map([
      [firstRowId(), [sourced]],
      [secondRowId(), [{ kind: 'page', page: 2, source: sourced.source }]],
    ]),
    onOpenCitation,
  });

  it('shows citation lines only on the selected rule and nothing on the others', () => {
    renderView({
      citations: sourcedCitations(),
      selected: { kind: 'rule', rowId: firstRowId() },
      onSelect: vi.fn(),
    });
    const selected = card(firstRowId());
    const lines = selected.querySelector('ul[data-rule-citations]');
    expect(lines).toHaveTextContent('"Prior authorization applies" · UM policy, p. 6');
    expect(lines?.closest('[data-row-selected]')).not.toBeNull();
    expect(selected.querySelectorAll('[data-rule-action="citation"]')).toHaveLength(1);
    const other = card(secondRowId());
    expect(other.querySelector('[data-rule-action="citation"]')).toBeNull();
  });

  it('shows citation lines on every rule in read mode, where no rule can be selected', () => {
    renderView({ citations: sourcedCitations() });
    const second = within(card(secondRowId())).getByTestId(`nl-citation-${secondRowId()}`);
    expect(second.closest('[data-rule-citations]')).not.toBeNull();
    expect(second).toHaveTextContent('UM policy, p. 2');
    expect(second).toHaveAccessibleName(opening('Open source of rule 2, UM policy, page 2'));
    expect(card(firstRowId()).querySelector('[data-rule-citations]')).not.toBeNull();
  });

  it('names the quote on a line by its title and the source in its accessible name', () => {
    renderView({
      citations: sourcedCitations(),
      selected: { kind: 'rule', rowId: firstRowId() },
      onSelect: vi.fn(),
    });
    const line = screen.getByTestId(`nl-citation-${firstRowId()}`);
    expect(line.getAttribute('title')).toBe('"Prior authorization applies" · UM policy, p. 6');
    expect(line).toHaveAccessibleName(opening('Open source of rule 1, UM policy, page 6'));
  });

  it('has no axe violations with citations', async () => {
    const { container } = renderView({
      citations: cited(),
      selected: { kind: 'rule', rowId: firstRowId() },
      onSelect: vi.fn(),
    });
    expect(await axe(container)).toHaveNoViolations();
  });
});
