import { act, renderHook } from '@testing-library/react';
import { onTestFinished, vi } from 'vitest';
import { manySentenceRules } from './__fixtures__/sentences.fixtures';
import { READ_RULE_ROWS, sentenceRuleOffsets } from './sentenceRuleHeights';
import { SENTENCE_RULE_OVERSCAN, useRuleWindow } from './useRuleWindow';
import type { AxisSegment } from './useVirtualizedAxis';

const rules = manySentenceRules(400);
const offsets = sentenceRuleOffsets(rules);

interface Props {
  selectedRowId: string | undefined;
  retained: readonly (string | undefined)[];
}

const mounted = (segments: readonly AxisSegment[]): number[] =>
  segments
    .flatMap((segment) =>
      segment.type === 'items'
        ? Array.from({ length: segment.to - segment.from }, (_, step) => segment.from + step)
        : []
    )
    .sort((left, right) => left - right);

const spacers = (segments: readonly AxisSegment[]): number[] =>
  segments.flatMap((segment) => (segment.type === 'spacer' ? [segment.sizePx] : []));

const indexAt = (px: number): number => offsets.filter((offset) => offset <= px).length - 1;

const windowEnd = Math.min(400, indexAt(799) + 1 + SENTENCE_RULE_OVERSCAN);

let section: HTMLDivElement;

beforeEach(() => {
  section = document.createElement('div');
  document.body.append(section);
});

afterEach(() => {
  section.remove();
});

const setup = (props: Props = { selectedRowId: undefined, retained: [] }) => {
  const hook = renderHook(
    (current: Props) => useRuleWindow(rules, current.selectedRowId, current.retained, 'self'),
    { initialProps: props }
  );
  act(() => hook.result.current.attachSection(section));
  return hook;
};

const scrollTo = (scrollTop: number) =>
  Object.defineProperty(section, 'scrollTop', { value: scrollTop, configurable: true });

const withHeight = (offsetHeight: number, rowId?: string): HTMLLIElement => {
  const item = document.createElement('li');
  if (rowId !== undefined) item.dataset.rowId = rowId;
  Object.defineProperty(item, 'offsetHeight', { value: offsetHeight });
  return item;
};

let observed: Element[] = [];

const stubResizeObserver = (): ResizeObserverCallback[] => {
  const callbacks: ResizeObserverCallback[] = [];
  observed = [];
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: ResizeObserverCallback) {
        callbacks.push(callback);
      }
      observe(target: Element) {
        observed.push(target);
      }
      unobserve() {}
      disconnect() {}
    }
  );
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  return callbacks;
};

const fire = (callbacks: ResizeObserverCallback[], targets: HTMLElement[]) =>
  act(() => {
    for (const callback of callbacks) {
      callback(
        targets.map((target) => ({ target }) as unknown as ResizeObserverEntry),
        {} as ResizeObserver
      );
    }
  });

describe('useRuleWindow', () => {
  it('mounts the rules that fill the fallback viewport, then the overscan', () => {
    const { result } = setup();
    const [first, second] = result.current.segments;
    expect(first).toEqual({ type: 'items', from: 0, to: windowEnd });
    expect(second).toEqual({
      type: 'spacer',
      sizePx: (offsets[400] ?? 0) - (offsets[windowEnd] ?? 0),
    });
  });

  it('sizes the rules it does not mount with the name row a mode adds', () => {
    const rows = { ...READ_RULE_ROWS, nameRowFor: 'row-350' };
    const { result } = renderHook(() => useRuleWindow(rules, undefined, [], 'self', rows));
    act(() => result.current.attachSection(section));
    expect(mounted(result.current.segments)).not.toContain(350);
    expect(spacers(result.current.segments)[0]).toBe(
      (offsets[400] ?? 0) - (offsets[windowEnd] ?? 0) + 24
    );
  });

  it('drops a measured height once the rule no longer draws the rows it was measured with', () => {
    const callbacks = stubResizeObserver();
    const named = (rowId: string) => ({ ...READ_RULE_ROWS, nameRowFor: rowId });
    const { result, rerender } = renderHook(
      ({ rows }) => useRuleWindow(rules, undefined, [], 'self', rows),
      { initialProps: { rows: named('row-2') } }
    );
    act(() => result.current.attachSection(section));
    const list = document.createElement('ul');
    const estimate = (offsets[3] ?? 0) - (offsets[2] ?? 0);
    const wrapped = withHeight(estimate + 24, 'row-2');
    list.append(wrapped);
    act(() => result.current.attachList(list));
    fire(callbacks, [wrapped]);
    scrollTo(offsets[5] ?? 0);
    expect(result.current.firstVisibleRow()).toBe(4);
    rerender({ rows: named('row-9') });
    expect(result.current.firstVisibleRow()).toBe(5);
  });

  it('drops a measured height once a diff strikes out lines under the rule', () => {
    const callbacks = stubResizeObserver();
    const struck = (count: number) => ({
      ...READ_RULE_ROWS,
      removedLines: (rule: { rowId: string }) => (rule.rowId === 'row-2' ? count : 0),
    });
    const { result, rerender } = renderHook(
      ({ rows }) => useRuleWindow(rules, undefined, [], 'self', rows),
      { initialProps: { rows: struck(0) } }
    );
    act(() => result.current.attachSection(section));
    const list = document.createElement('ul');
    const estimate = (offsets[3] ?? 0) - (offsets[2] ?? 0);
    const wrapped = withHeight(estimate + 24, 'row-2');
    list.append(wrapped);
    act(() => result.current.attachList(list));
    fire(callbacks, [wrapped]);
    scrollTo((offsets[5] ?? 0) + 30);
    expect(result.current.firstVisibleRow()).toBe(5);
    rerender({ rows: struck(2) });
    expect(result.current.firstVisibleRow()).toBe(4);
  });

  it('mounts a selected rule far from the window only when it is retained, at its own offset', () => {
    const selectedOnly = setup({ selectedRowId: 'row-350', retained: [] });
    expect(mounted(selectedOnly.result.current.segments)).not.toContain(350);
    expect(selectedOnly.result.current.selectedRow).toBe(350);
    selectedOnly.unmount();
    const { result } = setup({ selectedRowId: 'row-350', retained: ['row-350'] });
    expect(mounted(result.current.segments)).toContain(350);
    expect(spacers(result.current.segments)[0]).toBe(
      (offsets[350] ?? 0) - (offsets[windowEnd] ?? 0)
    );
    expect(result.current.selectedRow).toBe(350);
  });

  it('keeps each retained rule mounted and skips a retained id the rules lack', () => {
    const baseline = setup({ selectedRowId: undefined, retained: ['row-200'] });
    const baselineCount = baseline.result.current.segments.length;
    baseline.unmount();
    const { result } = setup({
      selectedRowId: undefined,
      retained: ['row-200', 'gone', undefined],
    });
    expect(mounted(result.current.segments)).toContain(200);
    expect(result.current.segments).toHaveLength(baselineCount);
  });

  it('reports no selected row for an id outside the rules', () => {
    const { result } = setup({ selectedRowId: 'gone', retained: [] });
    expect(result.current.selectedRow).toBeNull();
  });

  it('lays out later rules at a measured height', () => {
    const callbacks = stubResizeObserver();
    const { result } = setup();
    const list = document.createElement('ul');
    const estimate = (offsets[3] ?? 0) - (offsets[2] ?? 0);
    const wrapped = withHeight(estimate + 24, 'row-2');
    list.append(wrapped);
    act(() => result.current.attachList(list));
    expect(observed).toContain(wrapped);
    scrollTo(offsets[5] ?? 0);
    expect(result.current.firstVisibleRow()).toBe(5);
    fire(callbacks, [wrapped]);
    expect(result.current.firstVisibleRow()).toBe(4);
  });

  it('ignores a measured height of 0, keeping the estimate in the spacer after the window', () => {
    const callbacks = stubResizeObserver();
    const { result } = setup();
    const before = spacers(result.current.segments);
    const list = document.createElement('ul');
    const empty = withHeight(0, 'row-350');
    list.append(empty);
    act(() => result.current.attachList(list));
    fire(callbacks, [empty]);
    expect(spacers(result.current.segments)).toEqual(before);
    expect(before).toEqual([(offsets[400] ?? 0) - (offsets[windowEnd] ?? 0)]);
  });

  it('watches only the cards with a row id', () => {
    stubResizeObserver();
    const { result } = setup();
    const list = document.createElement('ul');
    const card = withHeight(60, 'row-2');
    const anonymous = withHeight(500);
    list.append(card, anonymous);
    act(() => result.current.attachList(list));
    expect(observed).toContain(card);
    expect(observed).not.toContain(anonymous);
  });

  it('finds the first visible rule below the sticky header', () => {
    const { result } = setup();
    const header = document.createElement('div');
    Object.defineProperty(header, 'offsetHeight', { value: 54 });
    result.current.headerRef.current = header;
    scrollTo((offsets[10] ?? 0) - 54);
    expect(result.current.firstVisibleRow()).toBe(10);
  });

  it('gives the last rule as the first visible one when scrolled past the end', () => {
    const { result } = setup();
    scrollTo((offsets[400] ?? 0) + 100);
    expect(result.current.firstVisibleRow()).toBe(399);
  });
});
