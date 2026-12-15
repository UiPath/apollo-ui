import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createFormControl, type FieldValues, type UseFormReturn } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';
import { MaestroHeader } from './custom/global-header';
import { DelegatePanel } from './custom/panel-delegate';
import { defaultFlowNavItems, FlowPanel } from './custom/panel-flow';
import { FormStateViewer } from './forms/form-state-viewer';
import { Badge } from './ui/badge';
import { ButtonGroupText } from './ui/button-group';
import { FieldMenu } from './ui/field-addons/field-menu';
import { Input } from './ui/input';
import { InputGroup, InputGroupInput } from './ui/input-group';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from './ui/message-scroller/message-scroller';
import { MultiSelect } from './ui/multi-select';
import { PaginationNext, PaginationPrevious } from './ui/pagination';
import { PromptSuggestions } from './ui/prompt-suggestions';
import { Sources } from './ui/sources';
import { Stepper } from './ui/stepper';

/**
 * Compact density (MST-15066). A size reads the host variable with the old size as the fallback,
 * so it is the old size without a host. `resolve` gives an arbitrary Tailwind value in px with
 * each `var()` at its fallback (no host) or at the Studio Desktop value.
 */
const STUDIO_DESKTOP: Record<string, number> = {
  '--apollo-control-height': 24,
  '--apollo-control-trim': 4,
  '--apollo-header-height': 28,
  '--apollo-host-font-m-line-height': 18,
  '--apollo-toolbar-button-size': 24,
};

/** Replaces each `var(--name, fallback)`, innermost first, with the host value or the fallback. */
const substituteVars = (value: string, host: boolean): string => {
  let text = value;
  for (;;) {
    const start = text.lastIndexOf('var(');
    if (start < 0) return text;
    let depth = 0;
    let end = start + 3;
    for (; end < text.length; end++) {
      if (text[end] === '(') depth++;
      if (text[end] === ')' && --depth === 0) break;
    }
    const body = text.slice(start + 4, end);
    const comma = body.indexOf(',');
    const name = (comma < 0 ? body : body.slice(0, comma)).trim();
    const fallback = comma < 0 ? '' : body.slice(comma + 1).trim();
    const replacement = host && name in STUDIO_DESKTOP ? `${STUDIO_DESKTOP[name]}px` : fallback;
    text = text.slice(0, start) + replacement + text.slice(end + 1);
  }
};

/** Evaluates the px arithmetic of `calc()`, `min()` and `max()` (a small recursive descent parser). */
const evaluate = (expression: string): number => {
  const tokens = expression.match(/\d+(?:\.\d+)?|calc|min|max|[-+*/(),]/g) ?? [];
  let index = 0;
  const peek = () => tokens[index];
  const take = () => tokens[index++];
  const primary = (): number => {
    const token = take();
    if (token === '(') {
      const value = sum();
      take();
      return value;
    }
    if (token === 'calc' || token === 'min' || token === 'max') {
      take();
      const values = [sum()];
      while (peek() === ',') {
        take();
        values.push(sum());
      }
      take();
      if (token === 'min') return Math.min(...values);
      if (token === 'max') return Math.max(...values);
      return values[0];
    }
    if (token === '-') return -primary();
    if (token !== undefined && /^\d/.test(token)) return Number(token);
    throw new Error(`cannot resolve ${expression}`);
  };
  const product = (): number => {
    let value = primary();
    while (peek() === '*' || peek() === '/')
      value = take() === '*' ? value * primary() : value / primary();
    return value;
  };
  function sum(): number {
    let value = product();
    while (peek() === '+' || peek() === '-')
      value = take() === '+' ? value + product() : value - product();
    return value;
  }
  const value = sum();
  if (index !== tokens.length) throw new Error(`cannot resolve ${expression}`);
  return value;
};

const resolve = (value: string, host: boolean): number => {
  const text = substituteVars(value.replace(/_/g, ' ').replace(/var\(--spacing\)/g, '4px'), host);
  return evaluate(text.replace(/px/g, ''));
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

  it('keeps the Input padding without a host, and gives the text line the full height with the host', () => {
    render(<Input aria-label="Name" />);
    const input = screen.getByRole('textbox', { name: 'Name' });
    expect(input).toHaveClass('h-9', 'h-control-9');
    expectDensity(input, 'py', 4, 0);
    expectDensity(input, 'future:py', 8, 0);
  });

  it('keeps the InputGroup padding without a host, and removes it with the host', () => {
    render(
      <InputGroup>
        <InputGroupInput aria-label="Value" />
      </InputGroup>
    );
    const input = screen.getByRole('textbox', { name: 'Value' });
    const group = input.closest('[data-slot="input-group"]') as HTMLElement;
    expectDensity(group, 'py', 4, 0);
    expectDensity(group, 'future:py', 8, 0);
    // The input fills the content box of the group, so its text line has the room of the box.
    expect(input.parentElement).toHaveClass('self-stretch');
    expect(input).toHaveClass('h-full');
  });

  it('keeps the MultiSelect trigger padding without a host, and removes it with the host', () => {
    render(
      <MultiSelect
        options={[
          { label: 'React', value: 'react' },
          { label: 'Vue', value: 'vue' },
        ]}
        selected={['react', 'vue']}
        onChange={vi.fn()}
      />
    );
    const trigger = screen.getByRole('combobox', { name: '2 items selected' });
    expect(trigger).toHaveClass('min-h-10', 'min-h-control-10');
    expectDensity(trigger, 'py', 8, 0);
  });

  it('gives the Stepper step buttons the toolbar size, and starts the line at their middle', () => {
    render(<Stepper steps={[{ title: 'Account' }, { title: 'Profile' }]} currentStep={1} />);
    const done = screen.getByRole('button', { name: 'Step 1 completed: Account' });
    expect(done).toHaveClass('size-10', 'size-toolbar-10');
    expect(done.querySelector('svg')).toHaveClass('size-5', 'size-toolbar-icon-5');
    const line = document.querySelector('[data-slot="stepper"] [class*="mt-["]') as HTMLElement;
    expectDensity(line, 'mt', 20, 12);
  });

  it('starts the line of a vertical Stepper at the middle of the step button', () => {
    render(
      <Stepper
        orientation="vertical"
        steps={[{ title: 'Account' }, { title: 'Profile' }]}
        currentStep={0}
      />
    );
    const line = document.querySelector('[data-slot="stepper"] [class*="ml-["]') as HTMLElement;
    expectDensity(line, 'ml', 20, 12);
  });

  it('gives the global header icon buttons the toolbar button and icon sizes', () => {
    render(<MaestroHeader />);
    for (const name of ['App launcher', 'Search', 'AI', 'Notifications', 'Help']) {
      const button = screen.getByRole('button', { name });
      expect(button).toHaveClass('size-8', 'size-toolbar-8');
      expect(button.querySelector('svg')).toHaveClass('size-5', 'size-toolbar-icon-5');
    }
    // The tenant picker is a text button: 28px without a host, and 2px less padding on each side with the host.
    const tenant = screen.getByText(/Tenant:/).closest('button') as HTMLElement;
    expectDensity(tenant, 'py', 4, 2);
  });

  it('gives the panel header icon buttons the toolbar button and icon sizes', () => {
    const { unmount } = render(<FlowPanel open navItems={defaultFlowNavItems} />);
    const close = screen.getByRole('button', { name: 'Close panel' });
    expect(close).toHaveClass('size-8', 'size-toolbar-8');
    expect(close.querySelector('svg')).toHaveClass('size-5', 'size-toolbar-icon-5');
    unmount();
    render(<DelegatePanel navItems={[]} />);
    for (const name of ['New conversation', 'Picture in picture', 'Collapse panel']) {
      const button = screen.getByRole('button', { name });
      expect(button).toHaveClass('size-8', 'size-toolbar-8');
      expect(button.querySelector('svg')).toHaveClass('size-5', 'size-toolbar-icon-5');
    }
  });
});
