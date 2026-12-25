import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildJsonTree } from './buildJsonTree';
import { JsonTreeView, type JsonTreeViewHandle } from './JsonTree';
import type { JsonTreeNode, JsonTreeRowWrapperProps, PathSegment } from './JsonTree.types';
import { ROW_MIN_HEIGHT_PX } from './JsonTreeRow';

interface VirtualizerOptions {
  count: number;
  getItemKey?: (index: number) => string | number;
  scrollMargin?: number;
  getScrollElement: () => Element | null;
  estimateSize: (index: number) => number;
  measureElement?: (
    element: Element,
    entry: ResizeObserverEntry | undefined,
    instance: MeasureInstance
  ) => number;
}

/** The part of the virtualizer a custom `measureElement` reads. */
interface MeasureInstance {
  itemSizeCache: Map<string | number, number>;
  indexFromElement: (element: Element) => number;
  options: Pick<VirtualizerOptions, 'estimateSize'> & {
    getItemKey: (index: number) => string | number;
  };
}

const WINDOW_SIZE = 3;
const virtualizerCalls: VirtualizerOptions[] = [];
// What `getScrollElement` resolved to each time the virtualizer would have
// subscribed. See the mock below.
const attachedScrollElements: (Element | null)[] = [];
// Driven per test: where the window sits, and whether a scroll is in flight.
let windowStart = 0;
let isScrolling = false;
// What the library's default `measureElement` reads off a row. happy-dom lays nothing out.
let defaultRowSize = 0;
// Rows the virtualizer is observing, by key, as its `elementsCache` holds them. A test can drop
// one to stand in for the virtualizer letting go of a row it found out of the document.
const observedRows = new Map<string | number, Element>();
const measuredRows: Element[] = [];
let latestGetItemKey: (index: number) => string | number = (index) => index;
// Stable, as the real one is: rows pass it as their ref, and a new one each render would re-run it.
const measureRowRef = (row: Element | null) => {
  if (!row) return;
  measuredRows.push(row);
  observedRows.set(latestGetItemKey(Number((row as HTMLElement).dataset.index)), row);
};

// The virtualizer needs a laid-out scroll element, which happy-dom has none of.
// Standing in for it with a movable window exercises the tree's side of the
// contract: what it hands the virtualizer and what it does with the items back.
vi.mock('@tanstack/react-virtual', async () => {
  const { useLayoutEffect } = await import('react');
  return {
    useVirtualizer: (options: VirtualizerOptions) => {
      virtualizerCalls.push(options);
      // The real adapter resolves the scroll element in a layout effect after
      // every render and subscribes only when it changed, so an element that is
      // still null on the mount pass is never observed and no row is ever placed.
      useLayoutEffect(() => {
        attachedScrollElements.push(options.getScrollElement());
      });
      const scrollMargin = options.scrollMargin ?? 0;
      const measure = (index: number) => ({
        index,
        key: options.getItemKey?.(index) ?? index,
        start: scrollMargin + index * ROW_MIN_HEIGHT_PX,
        end: scrollMargin + (index + 1) * ROW_MIN_HEIGHT_PX,
        size: ROW_MIN_HEIGHT_PX,
        lane: 0,
      });
      const windowed = Array.from(
        { length: Math.max(0, Math.min(WINDOW_SIZE, options.count - windowStart)) },
        (_, offset) => measure(windowStart + offset)
      );
      const getItemKey = (index: number) => options.getItemKey?.(index) ?? index;
      latestGetItemKey = getItemKey;
      return {
        getVirtualItems: () => windowed,
        getTotalSize: () => options.count * ROW_MIN_HEIGHT_PX,
        measureElement: measureRowRef,
        indexFromElement: (row: Element) => Number((row as HTMLElement).dataset.index),
        elementsCache: observedRows,
        measurementsCache: Array.from({ length: options.count }, (_, index) => measure(index)),
        options: { scrollMargin, getItemKey },
        scrollElement: null,
        isScrolling,
      };
    },
    measureElement: () => defaultRowSize,
  };
});

/**
 * happy-dom reports every rect as zero and lays nothing out, so the offsets the effect reads are
 * stubbed in, and the container is given a box (a hidden one has no client rects).
 */
function stubOffsets(
  container: HTMLElement,
  scroller: HTMLElement,
  tops: { container: number; scroller: number; scrollTop: number }
) {
  container.getBoundingClientRect = () => ({ top: tops.container }) as DOMRect;
  container.getClientRects = () => [container.getBoundingClientRect()] as unknown as DOMRectList;
  scroller.getBoundingClientRect = () => ({ top: tops.scroller }) as DOMRect;
  Object.defineProperty(scroller, 'scrollTop', { value: tops.scrollTop, configurable: true });
}

const lastScrollMargin = () => virtualizerCalls.at(-1)?.scrollMargin;

const FIELD_COUNT = 40;
const value = Object.fromEntries(
  Array.from({ length: FIELD_COUNT }, (_, index) => [`field${index}`, `value${index}`])
);
const nodes = buildJsonTree({ value });

describe('JsonTreeView', () => {
  beforeEach(() => {
    virtualizerCalls.length = 0;
    attachedScrollElements.length = 0;
    windowStart = 0;
    isScrolling = false;
    defaultRowSize = 0;
    observedRows.clear();
    measuredRows.length = 0;
  });

  it('mounts every row by default', () => {
    render(<JsonTreeView nodes={nodes} readOnly />);

    expect(screen.getByText('field0')).toBeInTheDocument();
    expect(screen.getByText(`field${FIELD_COUNT - 1}`)).toBeInTheDocument();
  });

  it('mounts only the rows the virtualizer reports when virtualized', () => {
    render(<JsonTreeView nodes={nodes} readOnly virtualized />);

    expect(screen.getByText('field0')).toBeInTheDocument();
    expect(screen.getByText(`field${WINDOW_SIZE - 1}`)).toBeInTheDocument();
    expect(screen.queryByText(`field${WINDOW_SIZE}`)).not.toBeInTheDocument();
  });

  it('reserves the full height and positions each row at its offset', () => {
    render(<JsonTreeView nodes={nodes} readOnly virtualized />);

    const rowHost = screen.getByText('field1').closest('[data-index]') as HTMLElement;
    expect(rowHost.dataset.index).toBe('1');
    expect(rowHost.style.transform).toBe(`translateY(${ROW_MIN_HEIGHT_PX}px)`);
    expect((rowHost.parentElement as HTMLElement).style.height).toBe(
      `${FIELD_COUNT * ROW_MIN_HEIGHT_PX}px`
    );
  });

  // Rendered with no provider around it: an extra re-render (e.g. a provider
  // activating) would resolve the box by chance and hide the defect below.
  it('re-renders to hand the virtualizer its own scroll box on mount', () => {
    const { container } = render(<JsonTreeView nodes={nodes} readOnly virtualized />);

    // A parent's ref is assigned only after its children's layout effects have
    // run, so reading the box through a ref leaves it null for the whole mount
    // and the sequence below stops at the first entry. The virtualizer
    // subscribes only when the element changed, so it would then never observe
    // anything, keep a zero viewport, and window no rows at all — until some
    // unrelated re-render happened to come along. Remounting the tree (switching
    // a tab away and back) lands in exactly that state.
    expect(attachedScrollElements).toEqual([null, container.firstElementChild]);
  });

  describe('a row measured while hidden', () => {
    const measureHidden = (cachedSize?: number) => {
      render(<JsonTreeView nodes={nodes} readOnly virtualized />);
      const options = virtualizerCalls.at(-1) as VirtualizerOptions;
      const row = screen.getByText('field1').closest('[data-index]') as HTMLElement;
      const instance: MeasureInstance = {
        itemSizeCache: new Map(
          cachedSize === undefined ? [] : [[options.getItemKey?.(1) ?? 1, cachedSize]]
        ),
        indexFromElement: (element) => Number((element as HTMLElement).dataset.index),
        options: {
          estimateSize: options.estimateSize,
          getItemKey: (i) => options.getItemKey?.(i) ?? i,
        },
      };
      return options.measureElement?.(row, undefined, instance);
    };

    // Hidden reads 0 for every row; taking it would draw the next row over this one.
    it('keeps the last real size instead of 0', () => {
      expect(measureHidden(41)).toBe(41);
    });

    it('falls back to the estimate when the row was never measured', () => {
      expect(measureHidden()).toBe(ROW_MIN_HEIGHT_PX);
    });

    it('takes a real measurement as is', () => {
      defaultRowSize = 52;
      expect(measureHidden(41)).toBe(52);
    });
  });

  // A host that moves the tree out of the document and back in one commit makes the virtualizer
  // drop rows that stay mounted; their refs never fire again, so the tree hands them back.
  it('observes again a rendered row the virtualizer stopped observing', () => {
    const { rerender } = render(<JsonTreeView nodes={nodes} readOnly virtualized />);
    const row = screen.getByText('field0').closest('[data-index]') as HTMLElement;
    observedRows.clear();
    measuredRows.length = 0;

    rerender(<JsonTreeView nodes={nodes} readOnly virtualized />);

    expect(measuredRows).toContain(row);
    expect(measuredRows).toHaveLength(WINDOW_SIZE);
  });

  // A host can put the tree back from an ancestor's layout effect, which runs after the tree's own.
  it('observes dropped rows once the tree is back in the document later in the commit', async () => {
    const { container, rerender } = render(<JsonTreeView nodes={nodes} readOnly virtualized />);
    observedRows.clear();
    measuredRows.length = 0;
    container.remove();

    rerender(<JsonTreeView nodes={nodes} readOnly virtualized />);
    expect(measuredRows).toEqual([]);
    document.body.append(container);
    await Promise.resolve();

    expect(measuredRows).toHaveLength(WINDOW_SIZE);
  });

  it('leaves rows the virtualizer still observes alone', () => {
    const { rerender } = render(<JsonTreeView nodes={nodes} readOnly virtualized />);
    measuredRows.length = 0;

    rerender(<JsonTreeView nodes={nodes} readOnly virtualized />);

    expect(measuredRows).toEqual([]);
  });

  it('caps its own scroll box at the viewport so rows out of view never mount', () => {
    const { container: plain } = render(<JsonTreeView nodes={nodes} readOnly />);
    const { container: virtual } = render(<JsonTreeView nodes={nodes} readOnly virtualized />);

    expect((plain.querySelector('.overflow-y-auto') as HTMLElement).className).not.toContain(
      'max-h-screen'
    );
    const scrollBox = virtual.querySelector('.overflow-y-auto') as HTMLElement;
    expect(scrollBox.className).toContain('max-h-screen');
    expect(scrollBox.className).toContain('[overflow-anchor:none]');
  });

  it('grows to its content and scrolls with the given ancestor instead of its own box', () => {
    const scroller = document.createElement('div');
    const { container } = render(
      <JsonTreeView nodes={nodes} readOnly virtualized scrollElement={scroller} />
    );

    // Nothing here may scroll or be capped, or the ancestor's scrollbar would be the second one
    // and the virtualizer would listen to an element the user is not scrolling.
    const treeBox = container.firstElementChild as HTMLElement;
    expect(treeBox.className).not.toContain('overflow-y-auto');
    expect(treeBox.className).not.toContain('h-full');
    expect(treeBox.className).not.toContain('max-h-screen');
    // Offsets stay relative to the tree: the virtualizer's start includes the scroll margin, the row subtracts it.
    const rowHost = screen.getByText('field1').closest('[data-index]') as HTMLElement;
    expect(rowHost.style.transform).toBe(`translateY(${ROW_MIN_HEIGHT_PX}px)`);
  });

  it('measures how far it sits down the ancestor scroller and passes that as the margin', () => {
    const scroller = document.createElement('div');
    // A fresh element each time: React skips re-rendering a referentially identical one.
    const view = () => <JsonTreeView nodes={nodes} readOnly virtualized scrollElement={scroller} />;
    const { container, rerender } = render(view());
    expect(lastScrollMargin()).toBe(0);

    stubOffsets(container.firstElementChild as HTMLElement, scroller, {
      container: 200,
      scroller: 50,
      scrollTop: 10,
    });
    rerender(view());

    // 200 - 50 + 10: the tree's top within the scroller's content.
    expect(lastScrollMargin()).toBe(160);
  });

  it('drops the margin when the ancestor scroller goes away', () => {
    const scroller = document.createElement('div');
    const { container, rerender } = render(
      <JsonTreeView nodes={nodes} readOnly virtualized scrollElement={scroller} />
    );
    stubOffsets(container.firstElementChild as HTMLElement, scroller, {
      container: 200,
      scroller: 50,
      scrollTop: 10,
    });
    rerender(<JsonTreeView nodes={nodes} readOnly virtualized scrollElement={scroller} />);
    expect(lastScrollMargin()).toBe(160);

    // A stale margin here would shift every measurement while the offset restarts at 0.
    rerender(<JsonTreeView nodes={nodes} readOnly virtualized scrollElement={null} />);

    expect(lastScrollMargin()).toBe(0);
  });

  // Showing the tree again need not re-render, so a margin read while hidden could stick.
  it('keeps its margin while hidden', () => {
    const scroller = document.createElement('div');
    const view = () => <JsonTreeView nodes={nodes} readOnly virtualized scrollElement={scroller} />;
    const { container, rerender } = render(view());
    const tree = container.firstElementChild as HTMLElement;
    stubOffsets(tree, scroller, { container: 200, scroller: 50, scrollTop: 10 });
    rerender(view());
    expect(lastScrollMargin()).toBe(160);

    // Hidden: no box, and the rect reads 0.
    tree.getBoundingClientRect = () => ({ top: 0 }) as DOMRect;
    tree.getClientRects = () => [] as unknown as DOMRectList;
    rerender(view());

    expect(lastScrollMargin()).toBe(160);
  });

  it('does not re-measure mid-scroll', () => {
    const scroller = document.createElement('div');
    const view = () => <JsonTreeView nodes={nodes} readOnly virtualized scrollElement={scroller} />;
    const { container, rerender } = render(view());
    stubOffsets(container.firstElementChild as HTMLElement, scroller, {
      container: 200,
      scroller: 50,
      scrollTop: 10,
    });
    isScrolling = true;
    rerender(view());

    // Reading rects on every tick would force layout, and the offset cannot change while scrolling.
    expect(lastScrollMargin()).toBe(0);
  });

  it('keeps the row being edited mounted after the window moves past it', async () => {
    const onEdit = vi.fn();
    const view = () => <JsonTreeView nodes={nodes} virtualized onEdit={onEdit} />;
    const { rerender } = render(view());

    await userEvent.click(screen.getByRole('button', { name: 'Edit value of field0' }));
    expect(screen.getByDisplayValue('value0')).toBeInTheDocument();

    windowStart = 20;
    rerender(view());

    // The window really moved: field0's neighbours are gone and the new range is mounted.
    expect(screen.getByText('field20')).toBeInTheDocument();
    expect(screen.queryByText('field1')).not.toBeInTheDocument();
    // An editor commits on blur, and React fires no focusout for a removed node, so unmounting
    // the row would silently drop what was typed.
    expect(screen.getByDisplayValue('value0')).toBeInTheDocument();

    // Pinned, it still sits at its own offset rather than inside the window, and stays ahead of
    // the window in the DOM so it tabs and reads in list order.
    const hosts = [...document.querySelectorAll('[data-index]')] as HTMLElement[];
    const indices = hosts.map((host) => Number(host.dataset.index));
    expect(indices).toEqual([...indices].sort((a, b) => a - b));
    const pinned = hosts.find((host) => host.dataset.index === '0') as HTMLElement;
    expect(pinned.style.transform).toBe('translateY(0px)');
  });

  it('renders the pinned row once, with its draft intact, when the window returns to it', async () => {
    const onEdit = vi.fn();
    const view = () => <JsonTreeView nodes={nodes} virtualized onEdit={onEdit} />;
    const { rerender } = render(view());

    await userEvent.click(screen.getByRole('button', { name: 'Edit value of field0' }));
    await userEvent.clear(screen.getByDisplayValue('value0'));
    await userEvent.type(screen.getByRole('textbox'), 'typed while scrolling');

    windowStart = 20;
    rerender(view());
    windowStart = 0;
    rerender(view());

    // Back in the window it is an ordinary row again, not a second copy of itself, and the
    // draft survived both transitions because the row is keyed by path.
    expect(screen.getAllByText('field0')).toHaveLength(1);
    expect(screen.getByDisplayValue('typed while scrolling')).toBeInTheDocument();
    expect(onEdit).not.toHaveBeenCalled();
  });

  it('renders each row once when a value is refreshed under an open editor', async () => {
    const onEdit = vi.fn();
    const view = (tree: typeof nodes) => <JsonTreeView nodes={tree} virtualized onEdit={onEdit} />;
    const { rerender } = render(view(nodes));
    await userEvent.click(screen.getByRole('button', { name: 'Edit value of field0' }));
    windowStart = 20;
    rerender(view(nodes));

    // A poll rebuilds the nodes while the row stays pinned: same paths, new objects.
    rerender(view(buildJsonTree({ value })));

    expect(screen.getAllByText('field0')).toHaveLength(1);
    expect(screen.getByDisplayValue('value0')).toBeInTheDocument();
  });

  it('keys rows by their new path after the rows reorder', () => {
    const reordered = buildJsonTree({ value: { later: 'x', ...value } });
    const { rerender } = render(<JsonTreeView nodes={nodes} readOnly virtualized />);
    expect(virtualizerCalls.at(-1)?.getItemKey?.(0)).toBe('field0');

    rerender(<JsonTreeView nodes={reordered} readOnly virtualized />);

    expect(virtualizerCalls.at(-1)?.getItemKey?.(0)).toBe('later');
  });

  it('keys rows by path so row state survives the window moving', () => {
    render(<JsonTreeView nodes={nodes} readOnly virtualized />);

    const options = virtualizerCalls.at(-1);
    expect(options?.count).toBe(FIELD_COUNT);
    expect(options?.getItemKey?.(1)).toBe('field1');
  });
});

describe('JsonTreeView pathForCopy', () => {
  // A flattened key with dots is bracket-quoted in `path`; `segments` keeps it whole.
  const dottedNodes = buildJsonTree({ value: { 'agent1.output.day': { name: 'Monday' } } });

  it('receives the unquoted segments alongside the path', async () => {
    const pathForCopy = vi.fn((_path: string, segments: PathSegment[]) => segments.join(' > '));
    const onCopy = vi.fn();
    const user = userEvent.setup();
    render(<JsonTreeView nodes={dottedNodes} readOnly pathForCopy={pathForCopy} onCopy={onCopy} />);

    expect(pathForCopy).toHaveBeenCalledWith('["agent1.output.day"].name', [
      'agent1.output.day',
      'name',
    ]);

    // The copy affordance and the clipboard text both use the transformed path.
    await user.click(
      screen.getByRole('button', { name: 'Copy path for agent1.output.day > name' })
    );
    await waitFor(() =>
      expect(onCopy).toHaveBeenCalledWith({
        kind: 'path',
        path: '["agent1.output.day"].name',
        text: 'agent1.output.day > name',
      })
    );
  });

  it('toggles from the chevron only when the host lets it', async () => {
    const nodes = buildJsonTree({ value: { config: { region: 'us-east' } } });
    const onToggleCollapsed = vi.fn();
    const { rerender } = render(<JsonTreeView nodes={nodes} />);
    await userEvent.click(screen.getByTitle('Collapse config'));
    expect(document.querySelector('[data-path="config"]')).toHaveAttribute('aria-expanded', 'true');

    rerender(<JsonTreeView nodes={nodes} onToggleCollapsed={onToggleCollapsed} />);
    await userEvent.click(screen.getByTitle('Collapse config'));
    expect(onToggleCollapsed).toHaveBeenCalledWith('config');
  });
});

describe('JsonTreeView row decorations and actions', () => {
  const nodes = buildJsonTree({ value: { node1: { output: 'done' } } });

  it('keeps a persistent action visible at rest, and others revealed on hover', () => {
    render(
      <JsonTreeView
        nodes={nodes}
        readOnly
        nodeActions={(node) =>
          node.path === 'node1'
            ? [
                { id: 'add', icon: <span />, label: 'Add', onSelect: () => {} },
                {
                  id: 'focus',
                  icon: <span />,
                  label: 'Focus',
                  persistent: true,
                  onSelect: () => {},
                },
              ]
            : undefined
        }
      />
    );

    expect(screen.getByRole('button', { name: 'Focus' })).toHaveClass('opacity-100');
    expect(screen.getByRole('button', { name: 'Add' })).not.toHaveClass('opacity-100');
    // Also revealed while the row, or anything in it, holds focus.
    expect(screen.getByRole('button', { name: 'Add' })).toHaveClass(
      'group-hover/row:opacity-100',
      'group-focus-within/row:opacity-100'
    );
  });

  it('floats hover-only actions over the row, keeping visible ones in the row', () => {
    render(
      <JsonTreeView
        nodes={nodes}
        readOnly
        nodeActions={(node) => [
          {
            id: 'act',
            icon: <span />,
            label: `Act on ${node.path}`,
            persistent: node.path === 'node1',
            onSelect: () => {},
          },
        ]}
      />
    );
    const actionsCell = (name: string) =>
      screen.getByRole('button', { name }).closest('[data-cell="actions"]');

    // Hover-only: overlays the value instead of taking width from it, letting clicks through at rest.
    expect(actionsCell('Act on node1.output')).toHaveClass('absolute', 'pointer-events-none');
    // Always visible: keeps its width, so it never covers the value at rest.
    expect(actionsCell('Act on node1')).not.toHaveClass('absolute');
  });

  it('keeps empty actions cells out of the overlay', () => {
    const { container } = render(<JsonTreeView nodes={nodes} readOnly nodeActions={() => []} />);
    const cells = container.querySelectorAll('[data-cell="actions"]');
    expect(cells.length).toBeGreaterThan(0);
    for (const cell of cells) expect(cell).not.toHaveClass('absolute');
  });

  it('keeps the actions cell out of the overlay during a leaf edit', async () => {
    const user = userEvent.setup();
    render(<JsonTreeView nodes={nodes} onEdit={vi.fn()} />);
    const edit = screen.getByRole('button', { name: 'Edit value of output' });
    const row = edit.closest('[role="row"]')!;
    await user.click(edit);
    expect(row.querySelector('[data-cell="actions"]')).not.toHaveClass('absolute');
  });

  it('floats persistent actions too once they move into the overflow menu', () => {
    render(
      <JsonTreeView
        nodes={nodes}
        readOnly
        maxInlineActions={0}
        nodeActions={() => [
          { id: 'act', icon: <span />, label: 'Act', persistent: true, onSelect: () => {} },
        ]}
      />
    );
    const cells = screen
      .getAllByRole('button', { name: 'More actions' })
      .map((button) => button.closest('[data-cell="actions"]'));
    expect(cells.length).toBeGreaterThan(0);
    for (const cell of cells) expect(cell).toHaveClass('absolute');
  });

  it("doesn't toggle a row when an item in its actions menu is clicked", async () => {
    const user = userEvent.setup();
    const onToggleCollapsed = vi.fn();
    const onSelect = vi.fn();
    render(
      <JsonTreeView
        nodes={nodes}
        readOnly
        onToggleCollapsed={onToggleCollapsed}
        maxInlineActions={0}
        nodeActions={(node) =>
          node.path === 'node1' ? [{ id: 'act', icon: <span />, label: 'Act', onSelect }] : []
        }
      />
    );

    await user.click(screen.getByRole('button', { name: 'More actions' }));
    // The menu is portaled, but React still bubbles its clicks to the row.
    await user.click(await screen.findByRole('menuitem', { name: 'Act' }));

    expect(onSelect).toHaveBeenCalledOnce();
    expect(onToggleCollapsed).not.toHaveBeenCalled();
  });

  it('orders the trailing cluster as start actions, meta, then end actions', () => {
    render(
      <JsonTreeView
        nodes={nodes}
        readOnly
        decorateNode={(node) =>
          node.path === 'node1' ? { meta: <span data-testid="meta">(1)</span> } : undefined
        }
        nodeActions={(node) =>
          node.path === 'node1'
            ? [
                { id: 'add', icon: <span />, label: 'Add', onSelect: () => {} },
                {
                  id: 'focus',
                  icon: <span />,
                  label: 'Focus',
                  placement: 'start',
                  onSelect: () => {},
                },
              ]
            : undefined
        }
      />
    );

    const focus = screen.getByRole('button', { name: 'Focus' });
    const meta = screen.getByTestId('meta');
    const add = screen.getByRole('button', { name: 'Add' });
    expect(focus.compareDocumentPosition(meta) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(meta.compareDocumentPosition(add) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('hides the value cell of a scalar row with hideValue', () => {
    render(
      <JsonTreeView
        nodes={buildJsonTree({ value: { trigger1: null } })}
        readOnly
        decorateNode={() => ({ hideValue: true })}
      />
    );

    expect(screen.queryByText('=')).toBeNull();
    expect(screen.queryByText('null')).toBeNull();
  });

  it('marks required fields unless showRequired is off', () => {
    const required = buildJsonTree({
      schema: { type: 'object', required: ['id'], properties: { id: { type: 'string' } } },
    });
    const { rerender } = render(<JsonTreeView nodes={required} readOnly />);
    expect(screen.getByText('required')).toBeInTheDocument();

    rerender(<JsonTreeView nodes={required} readOnly showRequired={false} />);
    expect(screen.queryByText('required')).toBeNull();
  });

  it('reveals a hover-only sublabel on row hover or focus', () => {
    render(
      <JsonTreeView
        nodes={nodes}
        readOnly
        decorateNode={(node) =>
          node.path === 'node1' ? { sublabel: 'node-id', sublabelOnHover: true } : undefined
        }
      />
    );

    expect(screen.getByText('node-id')).toHaveClass(
      'hidden',
      'group-hover:block',
      'group-focus-within/row:block'
    );
  });

  it('caps the name cell only beside a value', () => {
    render(
      <JsonTreeView
        nodes={buildJsonTree({
          value: { status: 'done', config: { region: 'us-east' } },
          schema: { type: 'object', properties: { pending: { type: 'string' } } },
        })}
        readOnly
      />
    );

    const nameCell = (key: string) =>
      screen.getByRole('button', { name: `Copy path for ${key}` }).closest('[data-cell="name"]');
    expect(nameCell('status')).toHaveClass('max-w-1/2');
    // A container shows only its count, and an unset read-only scalar shows nothing.
    expect(nameCell('config')).not.toHaveClass('max-w-1/2');
    expect(nameCell('pending')).not.toHaveClass('max-w-1/2');
  });

  it('hides the item count of an array with no value', () => {
    render(
      <JsonTreeView
        nodes={buildJsonTree({
          schema: {
            type: 'object',
            properties: {
              planned: { type: 'array', items: { type: 'string' } },
              empty: { type: 'array', items: { type: 'string' } },
            },
          },
          value: { empty: [] },
        })}
        readOnly
      />
    );

    expect(screen.getAllByText('0 items')).toHaveLength(1);
    const plannedRow = screen
      .getAllByRole('row')
      .find((row) => row.dataset.path === 'planned') as HTMLElement;
    expect(within(plannedRow).queryByText(/items?$/)).toBeNull();
  });

  it('hands the row wrapper and the row element the path as copied', () => {
    const wrapped: string[] = [];
    const Wrapper = ({ node, displayPath, className, children }: JsonTreeRowWrapperProps) => {
      wrapped.push(`${node.path} -> ${displayPath}`);
      return <div className={className}>{children}</div>;
    };
    render(
      <JsonTreeView
        nodes={nodes}
        readOnly
        rowWrapper={Wrapper}
        pathForCopy={(path) => `$vars.${path}`}
      />
    );

    expect(wrapped).toContain('node1.output -> $vars.node1.output');
    const row = screen.getAllByRole('row').find((element) => element.dataset.path === 'node1');
    expect(row).toHaveAttribute('data-reference', '$vars.node1');
  });

  it('shows the name as plain text where canCopyPath returns false, keeping its tooltip', async () => {
    const user = userEvent.setup();
    render(
      <JsonTreeView nodes={nodes} readOnly canCopyPath={(node) => node.path !== 'node1.output'} />
    );

    expect(screen.getByRole('button', { name: 'Copy path for node1' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Copy path for node1.output' })).toBeNull();
    await user.hover(screen.getByText('output'));
    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('node1.output');
    expect(tooltip).not.toHaveTextContent('Click to copy this path');
  });

  it('names a display label in full in the key tooltip', async () => {
    const user = userEvent.setup();
    render(
      <JsonTreeView
        nodes={nodes}
        readOnly
        decorateNode={(node) => (node.path === 'node1' ? { label: 'Message received' } : undefined)}
      />
    );

    await user.hover(screen.getByRole('button', { name: 'Copy path for node1' }));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Message received');
  });

  it('names an icon-only chip by its string tooltip', async () => {
    const user = userEvent.setup();
    render(
      <JsonTreeView
        nodes={nodes}
        readOnly
        decorateNode={(node) =>
          node.path === 'node1'
            ? { chip: { icon: <svg />, tooltip: 'Node output is mocked' } }
            : undefined
        }
      />
    );

    const chip = screen.getByRole('img', { name: 'Node output is mocked' });
    await user.hover(chip);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Node output is mocked');
  });

  it('renders a rich chip tooltip as given and names the chip by ariaLabel', async () => {
    const user = userEvent.setup();
    render(
      <JsonTreeView
        nodes={nodes}
        readOnly
        decorateNode={(node) =>
          node.path === 'node1'
            ? {
                chip: {
                  icon: <svg />,
                  ariaLabel: 'Two values are missing',
                  tooltip: (
                    <ul>
                      <li>
                        <code>node1.output.id</code>
                      </li>
                      <li>
                        <code>node1.output.email</code>
                      </li>
                    </ul>
                  ),
                },
              }
            : undefined
        }
      />
    );

    await user.hover(screen.getByRole('img', { name: 'Two values are missing' }));
    const tooltip = await screen.findByRole('tooltip');
    expect(within(tooltip).getAllByRole('listitem')).toHaveLength(2);
    expect(within(tooltip).getByText('node1.output.email').tagName).toBe('CODE');
  });

  it('leaves an icon-only chip unnamed when a rich tooltip has no ariaLabel', () => {
    render(
      <JsonTreeView
        nodes={nodes}
        readOnly
        decorateNode={(node) =>
          node.path === 'node1'
            ? { chip: { icon: <svg data-testid="chip-icon" />, tooltip: <b>Missing</b> } }
            : undefined
        }
      />
    );

    expect(screen.getByTestId('chip-icon').closest('[role="img"]')).toBeNull();
  });

  it('keeps a labelled chip named by its label, not ariaLabel', () => {
    render(
      <JsonTreeView
        nodes={nodes}
        readOnly
        decorateNode={(node) =>
          node.path === 'node1'
            ? { chip: { label: 'mocked', ariaLabel: 'ignored', tooltip: 'Mocked output' } }
            : undefined
        }
      />
    );

    expect(screen.getByText('mocked')).toBeInTheDocument();
    expect(screen.queryByLabelText('ignored')).not.toBeInTheDocument();
  });
});

describe('JsonTreeView keyboard (treegrid)', () => {
  const treeValue = { config: { region: 'us-east', retries: 3 }, mode: 'fast', tags: ['a'] };
  const treeNodes = buildJsonTree({ value: treeValue });

  /** Holds collapse state like a host would, so the arrow keys can expand and collapse. */
  function Harness(props: Partial<Parameters<typeof JsonTreeView>[0]>) {
    const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
    return (
      <JsonTreeView
        nodes={treeNodes}
        collapsed={collapsed}
        onToggleCollapsed={(path) => setCollapsed((prev) => ({ ...prev, [path]: !prev[path] }))}
        {...props}
      />
    );
  }

  const row = (path: string) =>
    screen.getAllByRole('row').find((element) => element.dataset.path === path) as HTMLElement;

  it('exposes the rows as a named tree grid with their level, position, and state', () => {
    render(<Harness readOnly />);

    const grid = screen.getByRole('treegrid', { name: 'JSON fields' });
    expect(grid).toHaveAttribute('aria-readonly', 'true');
    expect(grid).toHaveAttribute('aria-rowcount', '6');
    expect(row('config')).toHaveAttribute('aria-expanded', 'true');
    expect(row('config')).toHaveAttribute('aria-level', '1');
    expect(row('config.retries')).toHaveAttribute('aria-level', '2');
    expect(row('config.retries')).toHaveAttribute('aria-posinset', '2');
    expect(row('config.retries')).toHaveAttribute('aria-setsize', '2');
    expect(row('config.retries')).toHaveAttribute('aria-rowindex', '3');
    expect(row('mode')).not.toHaveAttribute('aria-expanded');
  });

  it('keeps the chevron out of the accessibility tree, leaving the row as the only stop', () => {
    render(<Harness />);
    expect(screen.getByTitle('Collapse config')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('button', { name: 'Collapse config' })).not.toBeInTheDocument();
  });

  it('toggles from a chevron click and leaves focus on the row', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByTitle('Collapse config'));
    expect(row('config')).toHaveFocus();
    expect(row('config')).toHaveAttribute('aria-expanded', 'false');
  });

  it('does not toggle on a click in the open JSON editor area', async () => {
    const onToggleCollapsed = vi.fn();
    render(
      <JsonTreeView
        nodes={buildJsonTree({ value: { config: { x: 1 } } })}
        onEdit={() => {}}
        onToggleCollapsed={onToggleCollapsed}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Edit config as JSON' }));
    const editor = screen.getByRole('textbox', { name: 'Edit JSON of config' });
    await userEvent.click(editor.closest('[data-cell="detail"]') as HTMLElement);
    expect(onToggleCollapsed).not.toHaveBeenCalled();
  });

  it('toggles when a screen reader activates the row element itself', async () => {
    render(<Harness />);
    // TalkBack's double-tap clicks the focused row, not a descendant.
    await userEvent.click(row('config'));
    expect(row('config')).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(row('config'));
    expect(row('config')).toHaveAttribute('aria-expanded', 'true');
  });

  it('takes a host label over the default name', () => {
    render(<Harness aria-label="Output" />);
    expect(screen.getByRole('treegrid', { name: 'Output' })).toBeInTheDocument();
  });

  it('is a single Tab stop that starts on the first row', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.tab();
    expect(row('config')).toHaveFocus();
    // Every other row, and every control in it, is out of the Tab order.
    expect(row('mode')).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('button', { name: 'Copy path for mode' })).toHaveAttribute(
      'tabindex',
      '-1'
    );
  });

  it('re-renders only the two rows a Tab stop move is between', async () => {
    const user = userEvent.setup();
    const rendered = new Set<string>();
    // Called once per row render, so it records which rows rendered.
    const renderValue = (node: JsonTreeNode) => {
      rendered.add(node.path);
      return undefined;
    };
    render(<Harness renderValue={renderValue} />);

    await user.tab();
    rendered.clear();
    await user.keyboard('{ArrowDown}');
    expect(row('config.region')).toHaveFocus();
    expect([...rendered].sort()).toEqual(['config', 'config.region']);
  });

  it('walks the rows with Up, Down, Home, and End', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(row('config.region')).toHaveFocus();
    expect(row('config.region')).toHaveAttribute('tabindex', '0');
    expect(row('config')).toHaveAttribute('tabindex', '-1');

    await user.keyboard('{End}');
    expect(row('tags[0]')).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(row('tags')).toHaveFocus();
    await user.keyboard('{Home}');
    expect(row('config')).toHaveFocus();
  });

  it('collapses and expands with Left and Right, and climbs to the parent', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.tab();
    await user.keyboard('{ArrowDown}{ArrowLeft}');
    expect(row('config')).toHaveFocus();

    await user.keyboard('{ArrowLeft}');
    expect(row('config')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('region')).not.toBeInTheDocument();

    await user.keyboard('{ArrowRight}');
    expect(row('config')).toHaveAttribute('aria-expanded', 'true');
    expect(row('config')).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(row('config')).toHaveAttribute('aria-expanded', 'false');
  });

  it('moves across a row with Left and Right, and keeps the cell on Up and Down', async () => {
    const user = userEvent.setup();
    render(<Harness onEdit={() => {}} />);

    await user.tab();
    await user.keyboard('{ArrowDown}{ArrowRight}');
    expect(screen.getByRole('button', { name: 'Copy path for config.region' })).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    const regionValue = screen.getByRole('button', { name: 'Edit value of region' });
    expect(regionValue).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'Edit value of retries' })).toHaveFocus();

    await user.keyboard('{ArrowUp}{Home}');
    expect(screen.getByRole('button', { name: 'Copy path for config.region' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(row('config.region')).toHaveFocus();
  });

  it('lets Tab walk the focused row and then leave the tree', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Harness readOnly />
        <button type="button">after</button>
      </>
    );

    await user.tab();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Copy path for config' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Copy value of config' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'after' })).toHaveFocus();
  });

  it('returns focus to the value after a keyboard commit or cancel', async () => {
    const onEdit = vi.fn();
    const user = userEvent.setup();
    render(<Harness onEdit={onEdit} />);

    await user.tab();
    await user.keyboard('{ArrowDown}{ArrowRight}{ArrowRight}{Enter}');
    expect(screen.getByDisplayValue('us-east')).toHaveFocus();

    // Arrow keys move the caret while editing, not the row.
    await user.keyboard('{ArrowDown}{ArrowLeft}');
    expect(screen.getByDisplayValue('us-east')).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Edit value of region' })).toHaveFocus();

    await user.keyboard('{Enter}');
    await user.clear(screen.getByDisplayValue('us-east'));
    await user.keyboard('eu-west{Enter}');
    expect(onEdit).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'config.region' }),
      'eu-west'
    );
    expect(screen.getByRole('button', { name: 'Edit value of region' })).toHaveFocus();
  });

  it('returns focus to the control that opened the JSON editor', async () => {
    const user = userEvent.setup();
    render(<Harness onEdit={() => {}} />);

    await user.tab();
    await user.keyboard('{End}{ArrowUp}{ArrowRight}{End}{ArrowLeft}');
    const editJson = screen.getByRole('button', { name: 'Edit tags as JSON' });
    expect(editJson).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(screen.getByRole('textbox', { name: 'Edit JSON of tags' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(editJson).toHaveFocus();
  });

  it('moves rows with Down on a menu trigger instead of opening its menu', async () => {
    const enumNodes = buildJsonTree({
      value: { level: 'info', next: 'x' },
      schema: {
        type: 'object',
        properties: { level: { type: 'string', enum: ['info', 'warn'] }, next: { type: 'string' } },
      },
    });
    const user = userEvent.setup();
    render(<JsonTreeView nodes={enumNodes} onEdit={() => {}} />);

    await user.tab();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(screen.getByRole('button', { name: 'Edit value of level' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit value of next' })).toHaveFocus();
  });

  it('hands focus to the nearest visible ancestor when its row is collapsed away', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<JsonTreeView nodes={treeNodes} onToggleCollapsed={() => {}} />);

    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(row('config.region')).toHaveFocus();

    rerender(
      <JsonTreeView nodes={treeNodes} collapsed={{ config: true }} onToggleCollapsed={() => {}} />
    );
    expect(row('config')).toHaveFocus();
    expect(row('config')).toHaveAttribute('tabindex', '0');
  });

  it('mounts and focuses a row outside the virtual window', async () => {
    const user = userEvent.setup();
    render(<JsonTreeView nodes={nodes} readOnly virtualized />);

    await user.tab();
    await user.keyboard('{End}');
    // The window still sits at the top; the focused row is pinned at its own offset.
    expect(screen.getByText('field0')).toBeInTheDocument();
    expect(row(`field${FIELD_COUNT - 1}`)).toHaveFocus();
    expect(row(`field${FIELD_COUNT - 1}`)).toHaveAttribute('aria-rowindex', String(FIELD_COUNT));
  });
});

describe('JsonTreeView host navigation', () => {
  const nodes = buildJsonTree({ value: { config: { region: 'us-east' }, mode: 'fast' } });
  const row = (path: string) =>
    screen.getAllByRole('row').find((element) => element.dataset.path === path) as HTMLElement;

  it('reports Up, Down, and Left that would leave the tree', async () => {
    const user = userEvent.setup();
    const onNavigateOut = vi.fn();
    render(
      <JsonTreeView
        nodes={nodes}
        collapsed={{ config: true }}
        onToggleCollapsed={() => {}}
        onNavigateOut={onNavigateOut}
      />
    );

    await user.tab();
    await user.keyboard('{ArrowUp}');
    expect(onNavigateOut).toHaveBeenLastCalledWith('before');
    await user.keyboard('{ArrowLeft}');
    expect(onNavigateOut).toHaveBeenLastCalledWith('parent');
    await user.keyboard('{End}{ArrowDown}');
    expect(onNavigateOut).toHaveBeenLastCalledWith('after');
    expect(row('mode')).toHaveFocus();
  });

  it('keeps focus in the tree at its edges without onNavigateOut', async () => {
    const user = userEvent.setup();
    render(<JsonTreeView nodes={nodes} readOnly />);

    await user.tab();
    await user.keyboard('{ArrowUp}');
    expect(row('config')).toHaveFocus();
  });

  it('leaves every row out of the Tab order while not tabbable', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<JsonTreeView nodes={nodes} readOnly tabbable={false} />);
    for (const element of screen.getAllByRole('row')) {
      expect(element).toHaveAttribute('tabindex', '-1');
    }

    rerender(<JsonTreeView nodes={nodes} readOnly />);
    await user.tab();
    expect(row('config')).toHaveFocus();
  });

  it('moves focus and the Tab stop through its ref', () => {
    const ref = createRef<JsonTreeViewHandle>();
    render(<JsonTreeView ref={ref} nodes={nodes} readOnly />);

    act(() => ref.current?.focusLast());
    expect(row('mode')).toHaveFocus();
    act(() => ref.current?.focusFirst());
    expect(row('config')).toHaveFocus();

    let found = false;
    act(() => {
      found = ref.current?.focusPath('mode', { focus: false }) ?? false;
    });
    expect(found).toBe(true);
    expect(row('config')).toHaveFocus();
    expect(row('mode')).toHaveAttribute('tabindex', '0');
    expect(ref.current?.focusPath('missing')).toBe(false);
  });

  it('moves the Tab stop back to a row that already has focus', () => {
    const ref = createRef<JsonTreeViewHandle>();
    render(<JsonTreeView ref={ref} nodes={nodes} readOnly />);

    act(() => ref.current?.focusFirst());
    act(() => {
      ref.current?.focusPath('mode', { focus: false });
    });
    act(() => {
      ref.current?.focusPath('config');
    });
    expect(row('config')).toHaveFocus();
    expect(row('config')).toHaveAttribute('tabindex', '0');
    expect(row('mode')).toHaveAttribute('tabindex', '-1');
  });

  it("finds a row's parent under a base path, to climb to it or recover focus to it", async () => {
    const user = userEvent.setup();
    const based = buildJsonTree({
      basePath: 'node',
      value: { config: { region: 'us-east' }, mode: 'fast' },
    });
    const { rerender } = render(<JsonTreeView nodes={based} onToggleCollapsed={() => {}} />);

    await user.tab();
    await user.keyboard('{ArrowDown}{ArrowLeft}');
    expect(row('node.config')).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    rerender(
      <JsonTreeView
        nodes={based}
        collapsed={{ 'node.config': true }}
        onToggleCollapsed={() => {}}
      />
    );
    expect(row('node.config')).toHaveFocus();
  });

  it('hands focus to the row that takes the place of a removed one', async () => {
    const user = userEvent.setup();
    const three = buildJsonTree({ value: { a: 1, b: 2, c: 3 } });
    const { rerender } = render(<JsonTreeView nodes={three} readOnly />);

    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(row('b')).toHaveFocus();

    rerender(<JsonTreeView nodes={buildJsonTree({ value: { a: 1, c: 3 } })} readOnly />);
    expect(row('c')).toHaveFocus();

    rerender(<JsonTreeView nodes={buildJsonTree({ value: { a: 1 } })} readOnly />);
    expect(row('a')).toHaveFocus();
  });
});

describe('JsonTreeView tab order', () => {
  const rowIn = (scope: HTMLElement, path: string) =>
    within(scope)
      .getAllByRole('row')
      .find((element) => element.dataset.path === path) as HTMLElement;

  it('keeps an open editor out of the Tab order once another row takes the stop', async () => {
    const user = userEvent.setup();
    render(
      <>
        <JsonTreeView
          nodes={buildJsonTree({ value: { a: 'x', config: { x: 1 }, b: 'y' } })}
          onEdit={() => {}}
        />
        <button type="button">after</button>
      </>
    );

    await user.click(screen.getByRole('button', { name: 'Edit config as JSON' }));
    const editor = screen.getByRole('textbox', { name: 'Edit JSON of config' });
    expect(editor).toHaveFocus();

    await user.click(rowIn(document.body, 'a'));
    expect(editor).toHaveAttribute('tabindex', '-1');
    const visited: Element[] = [];
    const after = screen.getByRole('button', { name: 'after' });
    for (let step = 0; step < 15 && document.activeElement !== after; step += 1) {
      await user.tab();
      if (document.activeElement) visited.push(document.activeElement);
    }
    expect(after).toHaveFocus();
    expect(visited).not.toContain(editor);
  });

  it('takes a control a custom cell adds later out of the Tab order', async () => {
    let reveal: () => void = () => {};
    function LateButton() {
      const [shown, setShown] = useState(false);
      reveal = () => setShown(true);
      return shown ? <button type="button">late</button> : <span>loading</span>;
    }
    const user = userEvent.setup();
    render(
      <JsonTreeView
        nodes={buildJsonTree({ value: { a: 'x', b: 'y' } })}
        readOnly
        renderValue={(node) => (node.path === 'b' ? <LateButton /> : undefined)}
      />
    );

    await user.tab();
    act(() => reveal());
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'late' })).toHaveAttribute('tabindex', '-1')
    );
  });

  it("restores a consumer control's own tabindex when its row takes the stop", async () => {
    const user = userEvent.setup();
    render(
      <JsonTreeView
        nodes={buildJsonTree({ value: { a: 'x', b: 'y' } })}
        readOnly
        renderValue={(node) =>
          node.path === 'b' ? (
            // biome-ignore lint/a11y/noNoninteractiveTabindex: Stands in for a consumer's focusable cell.
            <span tabIndex={0}>custom</span>
          ) : undefined
        }
      />
    );
    const custom = screen.getByText('custom');
    expect(custom).toHaveAttribute('tabindex', '-1');

    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(custom).toHaveAttribute('tabindex', '0');
    await user.keyboard('{ArrowUp}');
    expect(custom).toHaveAttribute('tabindex', '-1');
  });

  it('returns to the last focused row when Tab comes back into the tree', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">before</button>
        <JsonTreeView nodes={nodes} readOnly />
      </>
    );

    await user.tab();
    await user.tab();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(rowIn(document.body, 'field2')).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'before' })).toHaveFocus();
    await user.tab();
    expect(rowIn(document.body, 'field2')).toHaveFocus();
  });

  it('keeps the focused row mounted when only the Tab stop moves away from it', async () => {
    const user = userEvent.setup();
    const ref = createRef<JsonTreeViewHandle>();
    const { rerender } = render(<JsonTreeView ref={ref} nodes={nodes} readOnly virtualized />);

    await user.tab();
    await user.keyboard('{ArrowDown}');
    windowStart = 20;
    rerender(<JsonTreeView ref={ref} nodes={nodes} readOnly virtualized />);
    act(() => {
      ref.current?.focusPath('field21', { focus: false });
    });

    expect(rowIn(document.body, 'field1')).toHaveFocus();
    expect(rowIn(document.body, 'field21')).toHaveAttribute('tabindex', '0');
  });

  it('renders rows pinned outside the window in row order', async () => {
    const user = userEvent.setup();
    const ref = createRef<JsonTreeViewHandle>();
    const { rerender } = render(<JsonTreeView ref={ref} nodes={nodes} readOnly virtualized />);

    await user.tab();
    await user.keyboard('{ArrowDown}');
    windowStart = 20;
    rerender(<JsonTreeView ref={ref} nodes={nodes} readOnly virtualized />);
    act(() => {
      ref.current?.focusPath('field10', { focus: false });
    });

    const paths = screen.getAllByRole('row').map((element) => element.dataset.path);
    expect(paths.slice(0, 3)).toEqual(['field1', 'field10', 'field20']);
  });

  it('keeps the Tab stop row mounted and tabbable after it scrolls out of the window', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<JsonTreeView nodes={nodes} readOnly virtualized />);

    await user.tab();
    await user.keyboard('{ArrowDown}');
    windowStart = 20;
    rerender(<JsonTreeView nodes={nodes} readOnly virtualized />);

    expect(screen.queryByText('field2')).not.toBeInTheDocument();
    expect(rowIn(document.body, 'field1')).toHaveAttribute('tabindex', '0');
  });

  describe('revealPath', () => {
    // jsdom implements neither.
    const scrollIntoView = vi.fn();
    const animate = vi.fn();
    beforeEach(() => {
      scrollIntoView.mockClear();
      animate.mockClear();
      Object.assign(HTMLElement.prototype, { scrollIntoView, animate });
      return () => {
        const prototype = HTMLElement.prototype as Partial<HTMLElement>;
        delete prototype.scrollIntoView;
        delete prototype.animate;
      };
    });

    it('scrolls to and highlights a row outside the window, without taking focus', () => {
      const ref = createRef<JsonTreeViewHandle>();
      render(
        <>
          <button type="button">Outside</button>
          <JsonTreeView ref={ref} nodes={nodes} readOnly virtualized />
        </>
      );
      const outside = screen.getByRole('button', { name: 'Outside' });
      act(() => outside.focus());

      let found = false;
      act(() => {
        found = ref.current?.revealPath('field30') ?? false;
      });

      expect(found).toBe(true);
      const revealed = rowIn(document.body, 'field30');
      expect(revealed).toHaveAttribute('tabindex', '0');
      expect(scrollIntoView.mock.contexts).toEqual([revealed]);
      expect(animate.mock.contexts).toEqual([revealed]);
      expect(outside).toHaveFocus();
      expect(ref.current?.revealPath('missing')).toBe(false);
    });

    it('focuses the revealed row when asked, and highlights it again on a repeat', () => {
      const ref = createRef<JsonTreeViewHandle>();
      render(<JsonTreeView ref={ref} nodes={nodes} readOnly virtualized />);

      act(() => {
        ref.current?.revealPath('field30', { focus: true });
      });
      act(() => {
        ref.current?.revealPath('field30', { focus: true });
      });

      expect(rowIn(document.body, 'field30')).toHaveFocus();
      expect(animate).toHaveBeenCalledTimes(2);
    });
  });

  // Nested trees aren't supported, but the outer tree must not take the inner one's keys or rows.
  describe('a tree nested in a cell', () => {
    const innerNodes = buildJsonTree({ value: { b: 'inner b', z: 'inner z' } });
    function Nested() {
      return (
        <JsonTreeView
          aria-label="Outer"
          nodes={buildJsonTree({ value: { a: 'x', b: 'y', c: 'w' } })}
          readOnly
          renderValue={(node) =>
            node.path === 'a' ? (
              <JsonTreeView aria-label="Inner" nodes={innerNodes} readOnly />
            ) : undefined
          }
        />
      );
    }
    const outer = () => screen.getByRole('treegrid', { name: 'Outer' });
    const inner = () => screen.getByRole('treegrid', { name: 'Inner' });
    const outerRow = (path: string) =>
      within(outer())
        .getAllByRole('row')
        .find(
          (row) => row.dataset.path === path && row.closest('[role="treegrid"]') === outer()
        ) as HTMLElement;

    it('keeps its own arrow keys when its paths overlap the outer tree', async () => {
      const user = userEvent.setup();
      render(<Nested />);

      rowIn(inner(), 'b').focus();
      await user.keyboard('{ArrowDown}');
      expect(rowIn(inner(), 'z')).toHaveFocus();

      outerRow('a').focus();
      await user.keyboard('{ArrowDown}');
      expect(outerRow('b')).toHaveFocus();
    });
  });
});

describe('JsonTreeView keyboard edge cases', () => {
  const row = (path: string) =>
    screen.getAllByRole('row').find((element) => element.dataset.path === path) as HTMLElement;

  it('treats empty objects and arrays as end rows', async () => {
    const onToggleCollapsed = vi.fn();
    const user = userEvent.setup();
    render(
      <JsonTreeView
        nodes={buildJsonTree({ value: { obj: {}, arr: [], list: ['x'] } })}
        onToggleCollapsed={onToggleCollapsed}
      />
    );

    expect(row('obj')).not.toHaveAttribute('aria-expanded');
    expect(row('arr')).not.toHaveAttribute('aria-expanded');
    expect(row('list')).toHaveAttribute('aria-expanded', 'true');

    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: 'Copy path for obj' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}{Enter}');
    expect(onToggleCollapsed).not.toHaveBeenCalled();
  });

  it('pages ten rows and keeps the cell on Ctrl+Home and Ctrl+End', async () => {
    const user = userEvent.setup();
    render(<JsonTreeView nodes={nodes} readOnly />);

    await user.tab();
    await user.keyboard('{PageDown}');
    expect(row('field10')).toHaveFocus();
    await user.keyboard('{PageUp}');
    expect(row('field0')).toHaveFocus();

    await user.keyboard('{ArrowDown}{ArrowRight}{Control>}{End}{/Control}');
    expect(
      screen.getByRole('button', { name: `Copy path for field${FIELD_COUNT - 1}` })
    ).toHaveFocus();
    await user.keyboard('{Control>}{Home}{/Control}');
    expect(screen.getByRole('button', { name: 'Copy path for field0' })).toHaveFocus();
  });

  it('moves instead of toggling when the host fixes expansion', async () => {
    const user = userEvent.setup();
    render(
      <JsonTreeView nodes={buildJsonTree({ value: { config: { region: 'us' } } })} readOnly />
    );

    await user.tab();
    await user.keyboard('{Enter}');
    expect(row('config')).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: 'Copy path for config' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}{ArrowDown}{ArrowLeft}');
    expect(row('config')).toHaveFocus();
  });

  it('prefers aria-labelledby over aria-label', () => {
    render(
      <>
        <h2 id="payload-heading">Payload</h2>
        <JsonTreeView
          nodes={nodes}
          readOnly
          aria-label="Ignored"
          aria-labelledby="payload-heading"
        />
      </>
    );
    expect(screen.getByRole('treegrid', { name: 'Payload' })).not.toHaveAttribute('aria-label');
  });

  it('recovers focus when an edit removes its own row', async () => {
    // A host that drops a field once it is cleared.
    function Host() {
      const [value, setValue] = useState<Record<string, string>>({ a: 'x', b: 'y' });
      return (
        <JsonTreeView
          nodes={buildJsonTree({ value })}
          onEdit={(node, next) =>
            setValue((prev) =>
              next === ''
                ? Object.fromEntries(Object.entries(prev).filter(([key]) => key !== node.key))
                : { ...prev, [node.key]: String(next) }
            )
          }
        />
      );
    }
    const user = userEvent.setup();
    render(<Host />);

    await user.tab();
    await user.keyboard('{ArrowRight}{ArrowRight}{Enter}');
    await user.clear(screen.getByDisplayValue('x'));
    await user.keyboard('{Enter}');

    expect(screen.queryByText('a')).not.toBeInTheDocument();
    expect(row('b')).toHaveFocus();
  });

  it('returns focus to a wrapped value after Ctrl+Enter applies it', async () => {
    const onEdit = vi.fn();
    const user = userEvent.setup();
    render(<JsonTreeView nodes={buildJsonTree({ value: { note: 'hello' } })} onEdit={onEdit} />);

    await user.click(screen.getByRole('button', { name: 'Wrap value of note' }));
    await user.click(screen.getByRole('button', { name: 'Edit value of note' }));
    await user.clear(screen.getByRole('textbox', { name: 'Edit value of note' }));
    await user.keyboard('hello there{Control>}{Enter}{/Control}');

    expect(onEdit).toHaveBeenCalledWith(expect.objectContaining({ path: 'note' }), 'hello there');
    expect(screen.getByRole('button', { name: 'Edit value of note' })).toHaveFocus();
  });
});

describe('JsonTreeView copy announcements', () => {
  it('announces copies politely and keeps the inline check out of the accessibility tree', async () => {
    const user = userEvent.setup();
    render(<JsonTreeView nodes={buildJsonTree({ value: { name: 'Ada' } })} readOnly />);

    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();

    await user.click(screen.getByRole('button', { name: 'Copy path for name' }));
    await waitFor(() => expect(status).toHaveTextContent('Path copied'));
    expect(screen.queryByRole('img', { name: 'Path copied' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Copy value of name' }));
    await waitFor(() => expect(status).toHaveTextContent('Value copied'));
  });

  it('keeps the copy confirmation until focus or the pointer leaves the row', async () => {
    const user = userEvent.setup();
    render(<JsonTreeView nodes={buildJsonTree({ value: { name: 'Ada', age: 36 } })} readOnly />);
    const status = screen.getByRole('status');

    await user.click(screen.getByRole('button', { name: 'Copy path for name' }));
    await waitFor(() => expect(status).toHaveTextContent('Path copied'));
    // Longer than the 1.5 seconds the confirmation used to last.
    await new Promise((resolve) => setTimeout(resolve, 1600));
    expect(status).toHaveTextContent('Path copied');

    // Moves inside the same row keep it.
    // fireEvent: user-event sends mouseout with no relatedTarget.
    const copyValue = screen.getByRole('button', { name: 'Copy value of name' });
    fireEvent.mouseOut(screen.getByRole('button', { name: 'Copy path for name' }), {
      relatedTarget: copyValue,
    });
    expect(status).toHaveTextContent('Path copied');
    act(() => copyValue.focus());
    expect(copyValue).toHaveFocus();
    expect(status).toHaveTextContent('Path copied');

    await user.hover(screen.getByRole('button', { name: 'Copy path for age' }));
    expect(status).toBeEmptyDOMElement();

    await user.click(screen.getByRole('button', { name: 'Copy path for name' }));
    await waitFor(() => expect(status).toHaveTextContent('Path copied'));
    fireEvent.blur(screen.getByRole('button', { name: 'Copy path for name' }));
    expect(status).toBeEmptyDOMElement();
  });

  it('shows no confirmation when the pointer left the row before the copy ended', async () => {
    const onCopy = vi.fn();
    const user = userEvent.setup();
    // After setup: user-event installs its own clipboard.
    let finishCopy: () => void = () => {};
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finishCopy = resolve;
        })
    );
    render(
      <JsonTreeView
        nodes={buildJsonTree({ value: { name: 'Ada', age: 36 } })}
        readOnly
        onCopy={onCopy}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Copy path for name' }));
    await user.hover(screen.getByRole('button', { name: 'Copy path for age' }));
    expect(writeText).toHaveBeenCalledWith('name');
    expect(onCopy).not.toHaveBeenCalled();
    await act(async () => finishCopy());

    await waitFor(() => expect(onCopy).toHaveBeenCalled());
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    writeText.mockRestore();
  });

  it('clears the confirmation when its row is removed', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <JsonTreeView nodes={buildJsonTree({ value: { name: 'Ada', age: 36 } })} readOnly />
    );
    const status = screen.getByRole('status');

    await user.click(screen.getByRole('button', { name: 'Copy path for name' }));
    await waitFor(() => expect(status).toHaveTextContent('Path copied'));

    rerender(<JsonTreeView nodes={buildJsonTree({ value: { age: 36 } })} readOnly />);
    expect(status).toBeEmptyDOMElement();
  });

  it('re-announces a repeated copy', async () => {
    const user = userEvent.setup();
    render(<JsonTreeView nodes={buildJsonTree({ value: { name: 'Ada' } })} readOnly />);
    const copyPath = screen.getByRole('button', { name: 'Copy path for name' });

    await user.click(copyPath);
    const first = await screen.findByText('Path copied');
    await user.click(copyPath);
    await waitFor(() => expect(screen.getByText('Path copied')).not.toBe(first));
  });
});
