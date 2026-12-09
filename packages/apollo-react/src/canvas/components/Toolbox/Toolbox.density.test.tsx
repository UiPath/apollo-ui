import type { PropsWithChildren } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from '../../utils/testing';
import type { ListItem } from './ListView';
import { Toolbox } from './Toolbox';

vi.mock('@uipath/apollo-wind/components/ui/tooltip', () => ({
  Tooltip: ({ children }: PropsWithChildren) => <>{children}</>,
  TooltipContent: () => null,
  TooltipPortal: ({ children }: PropsWithChildren) => <>{children}</>,
  TooltipProvider: ({ children }: PropsWithChildren) => <>{children}</>,
  TooltipTrigger: ({ children }: PropsWithChildren) => <>{children}</>,
}));

const rowScales: Array<number | undefined> = [];
vi.mock('./ListView', async (importOriginal) => {
  const original = await importOriginal<typeof import('./ListView')>();
  const ListView = (props: Parameters<typeof original.ListView>[0]) => {
    rowScales.push(props.rowScale);
    return <original.ListView {...props} />;
  };
  return { ...original, ListView };
});

/**
 * The virtual list needs its row heights as numbers. The Toolbox reads the host row height
 * (`--apollo-row-height`) as a scale of the 32px row, and the scale is never more than 1.
 */
const items: ListItem[] = [{ id: 'a', name: 'Item A', data: {}, icon: { name: 'star' } }];

// The test DOM does not give an inherited custom property to `getComputedStyle`, so the host
// value comes from a stub.
const hostRowHeight = (value: string) => {
  const original = window.getComputedStyle;
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
    const style = original(element, pseudo);
    return new Proxy(style, {
      get: (target, key) =>
        key === 'getPropertyValue'
          ? (name: string) =>
              name === '--apollo-row-height' ? value : target.getPropertyValue(name)
          : Reflect.get(target, key, target),
    });
  });
};

const lastRowScale = () => {
  rowScales.length = 0;
  render(<Toolbox title="T" initialItems={items} onClose={vi.fn()} onItemSelect={vi.fn()} />);
  return rowScales.at(-1);
};

describe('Toolbox row height in a host profile', () => {
  afterEach(() => vi.restoreAllMocks());

  it('keeps the scale 1 without a host row height', () => {
    expect(lastRowScale()).toBe(1);
  });

  it('scales the 32px row to the host row height', () => {
    hostRowHeight('24px');
    expect(lastRowScale()).toBe(0.75);
  });

  it('does not make a row taller than 32px', () => {
    hostRowHeight('40px');
    expect(lastRowScale()).toBe(1);
  });
});
