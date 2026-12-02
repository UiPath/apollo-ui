import type { PropsWithChildren } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '../utils/testing';
import { CanvasTooltip, CanvasTooltipProviderMarker, getElementRef } from './CanvasTooltip';

vi.mock('@uipath/apollo-wind/components/ui/tooltip', () => ({
  Tooltip: ({ children, open }: PropsWithChildren<{ open?: boolean }>) => (
    <div data-testid="tooltip" data-open={open ? 'true' : 'false'}>
      {children}
    </div>
  ),
  TooltipContent: ({ children }: PropsWithChildren) => (
    <div data-testid="tooltip-content">{children}</div>
  ),
  TooltipPortal: ({ children }: PropsWithChildren) => <>{children}</>,
  TooltipProvider: ({ children }: PropsWithChildren) => (
    <div data-testid="tooltip-provider">{children}</div>
  ),
  TooltipTrigger: ({ children }: PropsWithChildren) => (
    <div data-testid="tooltip-trigger">{children}</div>
  ),
}));

describe('CanvasTooltip', () => {
  it('keeps the wrapper mounted but closed when content is empty whitespace', () => {
    render(
      <CanvasTooltip content=" ">
        <button type="button">Click me</button>
      </CanvasTooltip>
    );

    expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument();
    expect(screen.getByTestId('tooltip')).toHaveAttribute('data-open', 'false');
  });

  it('keeps the wrapper mounted but closed when content is false', () => {
    render(
      <CanvasTooltip content={false}>
        <button type="button">Click me</button>
      </CanvasTooltip>
    );

    expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument();
    expect(screen.getByTestId('tooltip')).toHaveAttribute('data-open', 'false');
  });

  it('keeps the wrapper mounted but closed when content is null', () => {
    render(
      <CanvasTooltip content={null}>
        <button type="button">Click me</button>
      </CanvasTooltip>
    );

    expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument();
    expect(screen.getByTestId('tooltip')).toHaveAttribute('data-open', 'false');
  });

  it('forces the popup closed when content is empty even with isOpen={true}', () => {
    render(
      <CanvasTooltip content="" isOpen={true}>
        <button type="button">Click me</button>
      </CanvasTooltip>
    );

    expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument();
    expect(screen.getByTestId('tooltip')).toHaveAttribute('data-open', 'false');
  });

  it('does not remount the wrapper when content transitions through empty', () => {
    const { rerender } = render(
      <CanvasTooltip content="Hello">
        <button type="button">Click me</button>
      </CanvasTooltip>
    );
    const initialWrapper = screen.getByTestId('tooltip');

    rerender(
      <CanvasTooltip content="">
        <button type="button">Click me</button>
      </CanvasTooltip>
    );
    expect(screen.getByTestId('tooltip')).toBe(initialWrapper);

    rerender(
      <CanvasTooltip content="Hello again">
        <button type="button">Click me</button>
      </CanvasTooltip>
    );
    expect(screen.getByTestId('tooltip')).toBe(initialWrapper);
  });

  it('renders tooltip without its own TooltipProvider when inside CanvasTooltipProviderMarker', () => {
    render(
      <CanvasTooltipProviderMarker>
        <CanvasTooltip content="Tooltip text">
          <button type="button">Hover me</button>
        </CanvasTooltip>
      </CanvasTooltipProviderMarker>
    );

    expect(screen.getByRole('button', { name: 'Hover me' })).toBeInTheDocument();
    expect(screen.getByTestId('tooltip')).toBeInTheDocument();
    expect(screen.getByTestId('tooltip-content')).toHaveTextContent('Tooltip text');
    expect(screen.queryByTestId('tooltip-provider')).not.toBeInTheDocument();
  });

  it('renders tooltip with its own TooltipProvider when no provider marker exists', () => {
    render(
      <CanvasTooltip content="Tooltip text">
        <button type="button">Hover me</button>
      </CanvasTooltip>
    );

    expect(screen.getByRole('button', { name: 'Hover me' })).toBeInTheDocument();
    expect(screen.getByTestId('tooltip')).toBeInTheDocument();
    expect(screen.getByTestId('tooltip-content')).toHaveTextContent('Tooltip text');
    expect(screen.getByTestId('tooltip-provider')).toBeInTheDocument();
  });
});

describe('getElementRef', () => {
  const ref = () => {};
  const warning = Object.assign(() => undefined, { isReactWarning: true });
  const withWarning = <T extends object>(target: T) =>
    Object.defineProperty(target, 'ref', { get: warning, enumerable: false });

  it("reads element.ref where props.ref is React 18's warning getter", () => {
    const element = { type: 'div', key: null, ref, props: withWarning({}) };
    expect(getElementRef(element as never)).toBe(ref);
  });

  it("reads props.ref where element.ref is React 19's warning getter", () => {
    const element = withWarning({ type: 'div', key: null, props: { ref } });
    expect(getElementRef(element as never)).toBe(ref);
  });

  it("reads a rendered element's ref on this React", () => {
    expect(getElementRef(<div ref={ref} />)).toBe(ref);
  });
});
