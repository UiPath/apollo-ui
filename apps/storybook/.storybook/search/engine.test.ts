import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createSearch,
  type IndexPage,
  type IndexSection,
  libraryFor,
  loadSearchIndex,
} from './engine';

const pages: IndexPage[] = [
  { id: 'wind-modal--docs', type: 'docs', title: 'Apollo Wind/Components/Modal', name: 'Docs' },
  {
    id: 'material-dialog--docs',
    type: 'docs',
    title: 'Apollo React/Material (Maintenance Only)/Dialog',
    name: 'Docs',
  },
  {
    id: 'wind-tooltip--docs',
    type: 'docs',
    title: 'Apollo Wind/Components/Tooltip',
    name: 'Docs',
    props: 'asChild delayDuration',
  },
  {
    id: 'core-css-variables--all',
    type: 'story',
    title: 'Apollo Core/Theme/CSS Variables',
    name: 'All',
  },
  {
    id: 'writing-error-message',
    type: 'story',
    title: 'Writing/Content Patterns',
    name: 'Error Message',
  },
  {
    id: 'writing-notification',
    type: 'story',
    title: 'Writing/Content Patterns',
    name: 'Notification',
  },
];

const sections: IndexSection[] = [
  { p: 0, h: 'Usage', t: 'Use a modal to confirm a destructive action.', a: 'usage' },
  { p: 1, h: 'Usage', t: 'Legacy dialog built on Material UI.' },
  { p: 2, h: 'Triggers', t: 'Show tooltips on hover and focus.' },
  // One long section indexed as two chunks with the same heading and anchor.
  { p: 3, h: 'CSS Custom Properties', t: '--color-primary --color-background', a: 'vars' },
  { p: 3, h: 'CSS Custom Properties', t: '--tw-translate-z --tw-space-x-reverse', a: 'vars' },
  // The same heading on two stories that share a title, in a documentation tab.
  { p: 4, h: 'Rules', t: 'Say what went wrong and how to fix it.', tb: ['Rules'] },
  { p: 5, h: 'Rules', t: 'Keep notifications short.', tb: ['Rules'] },
];

const search = createSearch(pages, sections);
const titles = (query: string) => search(query).map((group) => group.title);
const labels = (query: string) => search(query).flatMap((group) => group.hits.map((h) => h.label));

describe('createSearch', () => {
  it('matches synonyms, so "modal" finds Dialog pages too', () => {
    expect(titles('modal')).toEqual(
      expect.arrayContaining([
        'Apollo Wind/Components/Modal',
        'Apollo React/Material (Maintenance Only)/Dialog',
      ])
    );
  });

  it('lists Material results after every other library', () => {
    const results = search('dialog');
    const libraries = results.map((group) => group.library.key);
    expect(libraries.at(-1)).toBe('material');
    expect(libraries.indexOf('material')).toBe(libraries.length - 1);
  });

  it('falls back to typo matching only when exact matching finds nothing', () => {
    expect(titles('tooltp')).toContain('Apollo Wind/Components/Tooltip');
  });

  it('matches prop names from the args table', () => {
    expect(titles('asChild')).toContain('Apollo Wind/Components/Tooltip');
  });

  it('shows one row for a section indexed in several chunks', () => {
    const group = search('CSS Custom Properties').find(
      (g) => g.title === 'Apollo Core/Theme/CSS Variables'
    );
    expect(group?.hits.filter((hit) => hit.kind === 'section')).toHaveLength(1);
    expect(search('color-primary')[0]?.hits[0]?.anchor).toBe('vars');
  });

  it('names the story and carries the tab path for tabbed sections', () => {
    const hits = search('notifications short').flatMap((group) => group.hits);
    const hit = hits.find((h) => h.kind === 'section');
    expect(hit?.label).toBe('Notification › Rules');
    expect(hit?.tabs).toEqual(['Rules']);
  });

  it('keeps distinct story rows under a title with no docs page', () => {
    expect(labels('content patterns')).toEqual(
      expect.arrayContaining(['Error Message', 'Notification'])
    );
  });

  it('returns nothing for an empty query', () => {
    expect(search('   ')).toEqual([]);
  });
});

describe('libraryFor', () => {
  it('maps titles to libraries, checking Material before Apollo React', () => {
    expect(libraryFor('Apollo Wind/Components/Button').key).toBe('wind');
    expect(libraryFor('Apollo React/Canvas/BaseNode').key).toBe('react');
    expect(libraryFor('Apollo React/Material (Maintenance Only)/Button').key).toBe('material');
    expect(libraryFor('Apollo Core/Theme/Colors').key).toBe('core');
    expect(libraryFor('Writing/Overview')).toMatchObject({ key: 'other', label: 'Writing' });
  });
});

describe('loadSearchIndex', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('falls back to the title-only index when the full-text request fails', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url === './search-index.json') throw new DOMException('timed out', 'TimeoutError');
      return {
        ok: true,
        json: async () => ({
          entries: {
            a: {
              id: 'wind-modal--docs',
              type: 'docs',
              title: 'Apollo Wind/Components/Modal',
              name: 'Docs',
            },
          },
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);
    const index = await loadSearchIndex();
    expect(index.fullText).toBe(false);
    expect(index.pageCount).toBe(1);
    // Both requests are bounded so a stalled server can't hang the dialog.
    for (const [, init] of fetchMock.mock.calls as unknown as [string, RequestInit][]) {
      expect(init?.signal).toBeInstanceOf(AbortSignal);
    }
  });
});
