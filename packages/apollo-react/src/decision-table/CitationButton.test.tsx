import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { CitationLines, citationText } from './CitationButton';
import type { SentenceCitation } from './sentenceTypes';

const labels = {
  openCitation: (_owner: unknown, page: number, _index: number | null, source?: string) =>
    `Open ${source ? `${source}, ` : ''}page ${page}`,
  citationPage: (page: number) => `Page ${page}`,
  citationSourcePage: (source: string, page: number) => `${source}, p. ${page}`,
  citationQuote: (quote: string, place: string) => `"${quote}" · ${place}`,
};

const source = { id: 'um', name: 'UM policy' };
const box = { x: 1, y: 2, width: 3, height: 4 };

describe('citationText', () => {
  it.each<[string, SentenceCitation, string]>([
    [
      'a quote and a source',
      { kind: 'page', page: 6, source, quote: 'Prior authorization applies' },
      '"Prior authorization applies" · UM policy, p. 6',
    ],
    ['a source', { kind: 'page', page: 6, source }, 'UM policy, p. 6'],
    [
      'a quote',
      { kind: 'page', page: 3, quote: 'Prior authorization applies' },
      '"Prior authorization applies" · Page 3',
    ],
    ['neither', { kind: 'page', page: 4 }, 'Page 4'],
    [
      'several boxes on a page',
      { kind: 'boxes', page: 5, boxes: [box, box], source },
      'UM policy, p. 5',
    ],
  ])('shows %s', (_name, citation, text) => {
    expect(citationText(citation, labels)).toBe(text);
  });
});

describe('CitationLines', () => {
  afterEach(cleanup);

  it.each([
    ['a click', (): Promise<void> => userEvent.click(screen.getByRole('button'))],
    [
      'Enter',
      async () => {
        screen.getByRole('button').focus();
        await userEvent.keyboard('{Enter}');
      },
    ],
    [
      'Space',
      async () => {
        screen.getByRole('button').focus();
        await userEvent.keyboard(' ');
      },
    ],
  ])('opens the full citation it was given on %s', async (_name, act) => {
    const citation: SentenceCitation = { kind: 'boxes', page: 5, boxes: [box, box], source };
    const onOpen = vi.fn();
    render(
      <CitationLines
        citations={[citation]}
        owner={{ kind: 'table' }}
        onOpen={onOpen}
        tabIndex={0}
        labels={labels}
        dataTestId="line"
      />
    );
    await act();
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen.mock.calls[0]?.[0]).toBe(citation);
  });

  it('shows one line of text with its place as the title and the source in its name', () => {
    render(
      <CitationLines
        citations={[{ kind: 'page', page: 6, source, quote: 'Prior authorization applies' }]}
        owner={{ kind: 'table' }}
        onOpen={vi.fn()}
        tabIndex={-1}
        labels={labels}
        dataTestId="line"
      />
    );
    const line = screen.getByTestId('line');
    expect(line).toHaveTextContent('"Prior authorization applies" · UM policy, p. 6');
    expect(line).toHaveAttribute('title', '"Prior authorization applies" · UM policy, p. 6');
    expect(line).toHaveAccessibleName(
      '"Prior authorization applies" · UM policy, p. 6, Open UM policy, page 6'
    );
    expect(line).toHaveAttribute('tabindex', '-1');
    expect(line).toHaveAttribute('data-rule-action', 'citation');
  });

  it('shows no quote marks for a blank quote and no source for a blank name', () => {
    render(
      <CitationLines
        citations={[
          { kind: 'page', page: 3, quote: '   ' },
          { kind: 'page', page: 4, source: { id: 'blank', name: ' ' } },
        ]}
        owner={{ kind: 'table' }}
        onOpen={vi.fn()}
        tabIndex={-1}
        labels={labels}
        dataTestId="line"
      />
    );
    expect(screen.getByTestId('line')).toHaveTextContent(/^Page 3$/);
    expect(screen.getByTestId('line').querySelector('.lucide-quote')).toBeNull();
    expect(screen.getByTestId('line-1')).toHaveTextContent(/^Page 4$/);
    expect(screen.getByTestId('line-1')).toHaveAccessibleName('Page 4, Open page 4');
  });
});
