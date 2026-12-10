import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createFormControl, type FieldValues, type UseFormReturn } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';
import { FormStateViewer } from './forms/form-state-viewer';
import { Badge } from './ui/badge';
import { ButtonGroupText } from './ui/button-group';
import { FieldMenu } from './ui/field-addons/field-menu';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from './ui/message-scroller/message-scroller';
import { PaginationNext, PaginationPrevious } from './ui/pagination';
import { PromptSuggestions } from './ui/prompt-suggestions';
import { Sources } from './ui/sources';

/**
 * Compact density (MST-15066). A size reads the host variable with the old size as the fallback,
 * so it is the old size without a host. `resolve` gives an arbitrary Tailwind value in px with
 * each `var()` at its fallback (no host) or at the Studio Desktop value.
 */
const STUDIO_DESKTOP: Record<string, number> = {
  '--apollo-control-trim': 4,
  '--apollo-header-height': 28,
  '--apollo-host-font-m-line-height': 18,
};

const resolve = (value: string, host: boolean): number => {
  let text = value.replace(/_/g, ' ').replace(/var\(--spacing\)/g, '4px');
  text = text.replace(/var\((--[\w-]+),\s*([^()]*)\)/g, (_m, name: string, fallback: string) =>
    host && name in STUDIO_DESKTOP ? `${STUDIO_DESKTOP[name]}px` : fallback
  );
  // Only `calc(a*n - [k *] b)` and `min(a, b)` forms are in this file.
  const min = /^min\((\d+(?:\.\d+)?)px,\s*(\d+(?:\.\d+)?)px\)$/.exec(text);
  if (min) return Math.min(Number(min[1]), Number(min[2]));
  const calc = /^calc\((\d+)px\*(\d+(?:\.\d+)?) - (?:(\d+) \* )?(\d+(?:\.\d+)?)px\)$/.exec(text);
  if (calc) return Number(calc[1]) * Number(calc[2]) - Number(calc[3] ?? 1) * Number(calc[4]);
  throw new Error(`cannot resolve ${value}`);
};

const arbitrary = (element: Element, prefix: string): string => {
  const name = [...element.classList].find((c) => c.startsWith(`${prefix}-[`));
  if (!name) throw new Error(`no ${prefix}-[...] class on ${element.outerHTML.slice(0, 80)}`);
  return name.slice(prefix.length + 2, -1);
};

const expectDensity = (element: Element, prefix: string, old: number, compact: number) => {
  const value = arbitrary(element, prefix);
  expect(resolve(value, false)).toBe(old);
  expect(resolve(value, true)).toBe(compact);
};

describe('apollo-wind compact density', () => {
  it('gives a Badge the control inset twin', () => {
    render(<Badge>New</Badge>);
    expect(screen.getByText('New')).toHaveClass('px-2.5', 'px-control-2.5');
  });

  it('lets a caller inset win on a Badge', () => {
    render(<Badge className="px-1">New</Badge>);
    expect(screen.getByText('New')).toHaveClass('px-1');
    expect(screen.getByText('New')).not.toHaveClass('px-control-2.5');
  });

  it('gives a ButtonGroupText the control inset twin', () => {
    render(<ButtonGroupText>Text</ButtonGroupText>);
    expect(screen.getByText('Text')).toHaveClass('px-3', 'px-control-3');
  });

  it('gives the pagination text buttons the control inset twin on the icon side', () => {
    render(
      <>
        <PaginationPrevious href="#" />
        <PaginationNext href="#" />
      </>
    );
    expect(screen.getByLabelText('Go to previous page')).toHaveClass('pl-2.5', 'pl-control-2.5');
    expect(screen.getByLabelText('Go to next page')).toHaveClass('pr-2.5', 'pr-control-2.5');
  });

  it('keeps a comfortable prompt suggestion without a host, and makes it compact with the host', () => {
    render(<PromptSuggestions suggestions={[{ id: 'a', label: 'Ask' }]} onSelect={vi.fn()} />);
    const chip = screen.getByRole('button', { name: 'Ask' });
    expect(chip).toHaveClass('px-4', 'px-control-4');
    expectDensity(chip, 'py', 8, 4);
    expectDensity(chip, 'leading', 20, 18);
  });

  it('gives the Sources trigger the control height and the button inset twins', () => {
    render(
      <Sources count={2}>
        <span>a</span>
      </Sources>
    );
    const trigger = document.querySelector('[data-slot="sources-trigger"]') as HTMLElement;
    expect(trigger).toHaveClass('h-7', 'h-control-7', 'px-2.5', 'px-button-2.5');
  });

  it('keeps the scroll button padding without a host, and trims it with the host', () => {
    render(
      <MessageScrollerProvider>
        <MessageScroller>
          <MessageScrollerViewport aria-label="Conversation">
            <MessageScrollerContent />
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
    );
    const button = document.querySelector('[data-slot="message-scroller-button"]') as HTMLElement;
    expect(button).toHaveClass('px-3', 'px-button-3');
    expectDensity(button, 'py', 6, 2);
  });

  it('gives a described FieldMenu row the host row padding twin', async () => {
    render(<FieldMenu mode="literal" onSelect={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Fixed value' }));
    const row = (await screen.findAllByRole('menuitemradio'))[0];
    expect(row).toHaveClass('py-2', 'py-row-2');
  });

  it('keeps the FormStateViewer header padding without a host, and trims it with the host', () => {
    const form = {
      ...createFormControl<FieldValues>({ defaultValues: {} }),
      formState: { isValid: true, errors: {}, dirtyFields: {}, touchedFields: {} },
    } as unknown as UseFormReturn<FieldValues>;
    render(<FormStateViewer form={form} title="Live form state" />);
    const header = screen.getByText('Live form state').closest('.border-b') as HTMLElement;
    expect(header).toHaveClass('px-4');
    expectDensity(header, 'py', 16, 8);
  });
});
