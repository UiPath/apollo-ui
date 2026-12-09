import { describe, expect, it, vi } from 'vitest';

import { cn, composeRefs } from './utils';

describe('cn utility', () => {
  it('treats variable-reading utilities as the same group as plain ones', () => {
    // The chat primitives read density variables this way, so a host class replaces them.
    expect(cn('gap-(--markdown-gap,0.75rem)', 'gap-0')).toBe('gap-0');
    expect(
      cn(
        'text-(length:--markdown-font-size,0.875rem) leading-(--markdown-leading,1.625)',
        'text-xs leading-4'
      )
    ).toBe('text-xs leading-4');
    expect(cn('h-(--citation-size,1.125rem)', 'h-5')).toBe('h-5');
  });

  it('keeps the plain class and its density twin together', () => {
    expect(cn('h-9 h-control-9')).toBe('h-9 h-control-9');
    expect(cn('px-3 px-control-3 py-1.5 py-row-1.5')).toBe('px-3 px-control-3 py-1.5 py-row-1.5');
    expect(cn('text-base text-control-base')).toBe('text-base text-control-base');
    expect(cn('future:h-10 future:h-control-10', 'h-9 h-control-9')).toBe(
      'future:h-10 future:h-control-10 h-9 h-control-9'
    );
  });

  it('lets a later plain class replace a density pair', () => {
    expect(cn('h-9 h-control-9', 'h-12')).toBe('h-12');
    expect(cn('h-9 h-control-9', 'h-full')).toBe('h-full');
    expect(cn('h-9 h-control-9', 'size-10')).toBe('size-10');
    expect(cn('min-h-9 min-h-control-9', 'min-h-0')).toBe('min-h-0');
    expect(cn('px-3 px-control-3', 'px-5')).toBe('px-5');
    expect(cn('px-3 px-control-3', 'p-0')).toBe('p-0');
    expect(cn('py-1.5 py-row-1.5', 'py-0')).toBe('py-0');
    expect(cn('p-6 p-dialog-6', 'p-2')).toBe('p-2');
    expect(cn('size-4 size-list-icon-4', 'size-5')).toBe('size-5');
    expect(cn('[&_svg]:size-4 [&_svg]:size-list-icon-4', '[&_svg]:size-5')).toBe('[&_svg]:size-5');
    expect(cn('text-base text-control-base', 'text-sm')).toBe('text-sm');
    expect(cn('future:h-10 future:h-control-10', 'future:h-8')).toBe('future:h-8');
  });

  it('lets a later plain class replace a toolbar pair', () => {
    expect(cn('h-10 h-toolbar-10', 'h-6')).toBe('h-6');
    expect(cn('size-8 size-toolbar-8', 'size-6')).toBe('size-6');
    expect(cn('[&_svg]:size-4 [&_svg]:size-toolbar-icon-4', '[&_svg]:size-5')).toBe(
      '[&_svg]:size-5'
    );
    expect(
      cn('[&_svg]:size-4 [&_svg]:size-list-icon-4', '[&_svg]:size-4 [&_svg]:size-toolbar-icon-4')
    ).toBe('[&_svg]:size-4 [&_svg]:size-toolbar-icon-4');
  });

  it('lets a later plain class replace a button or row inset pair', () => {
    expect(cn('px-4 px-button-4', 'px-2')).toBe('px-2');
    expect(cn('px-2 px-row-2', 'p-0')).toBe('p-0');
    expect(cn('px-2 px-row-2', 'pl-8')).toBe('px-2 px-row-2 pl-8');
    expect(cn('pl-3 pl-row-3 pr-3 pr-row-3', 'pr-1')).toBe('pl-3 pl-row-3 pr-1');
    expect(cn('px-3 px-control-3', 'px-3 px-row-3')).toBe('px-3 px-row-3');
  });

  it('lets a caller height remove a host floor', () => {
    expect(cn('py-4 header-min', 'h-5')).toBe('py-4 h-5');
    expect(cn('row-min', 'size-6')).toBe('size-6');
    expect(cn('header-min', 'min-h-0')).toBe('min-h-0');
    expect(cn('min-h-10', 'row-min')).toBe('row-min');
  });

  it('lets a later density pair replace an earlier pair', () => {
    expect(cn('h-9 h-control-9', 'h-8 h-control-8')).toBe('h-8 h-control-8');
    expect(cn('h-9 h-control-9', 'h-7 h-row-7')).toBe('h-7 h-row-7');
  });

  it('keeps a density pair next to a class of a different kind', () => {
    expect(cn('h-9 h-control-9', 'md:h-12')).toBe('h-9 h-control-9 md:h-12');
    expect(cn('px-3 px-control-3', 'pl-1')).toBe('px-3 px-control-3 pl-1');
    expect(cn('text-base text-control-base', 'text-red-500 leading-5')).toBe(
      'text-base text-control-base text-red-500 leading-5'
    );
  });

  it('merges class names', () => {
    expect(cn('class1', 'class2')).toBe('class1 class2');
  });

  it('merges Tailwind classes correctly', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4');
  });

  it('handles conditional classes', () => {
    const isTrue = true;
    const isFalse = false;
    expect(cn('base', isTrue && 'conditional')).toBe('base conditional');
    expect(cn('base', isFalse && 'conditional')).toBe('base');
  });

  it('handles undefined and null values', () => {
    expect(cn('class1', undefined, 'class2', null)).toBe('class1 class2');
  });

  it('handles arrays', () => {
    expect(cn(['class1', 'class2'])).toBe('class1 class2');
  });

  it('handles objects', () => {
    expect(cn({ class1: true, class2: false, class3: true })).toBe('class1 class3');
  });

  it('deduplicates Tailwind utility classes', () => {
    expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500');
  });
});

describe('composeRefs', () => {
  it('sets object and callback refs', () => {
    const object = { current: null as string | null };
    const callback = vi.fn();
    composeRefs<string>(object, callback)('node');
    expect(object.current).toBe('node');
    expect(callback).toHaveBeenCalledWith('node');
  });

  it('returns nothing when no ref gives a cleanup, so React calls it again with null', () => {
    expect(composeRefs<string>({ current: null }, vi.fn())('node')).toBeUndefined();
  });

  it("runs a callback ref's cleanup and resets the other refs", () => {
    const object = { current: null as string | null };
    const cleanup = vi.fn();
    const plain = vi.fn();
    const dispose = composeRefs<string>(object, () => cleanup, plain)('node');
    expect(typeof dispose).toBe('function');
    (dispose as () => void)();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(object.current).toBeNull();
    expect(plain).toHaveBeenLastCalledWith(null);
  });
});
