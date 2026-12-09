import { render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { describe, expect, it } from 'vitest';
import { Button } from './button';

describe('Button', () => {
  it('renders button with text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByRole('button', { name: /click me/i })).toBeInTheDocument();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<Button>Accessible Button</Button>);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('applies default variant classes', () => {
    render(<Button>Default</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('bg-primary');
    expect(button).not.toHaveClass('w-full');
  });

  it('applies destructive variant classes', () => {
    render(<Button variant="destructive">Delete</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('bg-destructive');
  });

  it('applies outline variant classes', () => {
    render(<Button variant="outline">Outline</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('border');
  });

  it('applies text variant classes', () => {
    render(<Button variant="text">Text</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('text-primary hover:text-primary-hover');
  });

  it('applies text size classes', () => {
    const { rerender } = render(<Button size="lg">Large</Button>);
    expect(screen.getByRole('button')).toHaveClass('h-11 h-control-11');

    rerender(<Button size="sm">Small</Button>);
    expect(screen.getByRole('button')).toHaveClass('h-9 h-control-9');

    rerender(<Button size="xs">Extra Small</Button>);
    expect(screen.getByRole('button')).toHaveClass('h-8 h-control-8');

    rerender(<Button size="2xs">2XS</Button>);
    expect(screen.getByRole('button')).toHaveClass('h-7 h-control-7');

    rerender(<Button size="3xs">3XS</Button>);
    expect(screen.getByRole('button')).toHaveClass('h-6');

    rerender(<Button size="4xs">4XS</Button>);
    expect(screen.getByRole('button')).toHaveClass('h-5');
  });

  it('applies icon prop for square buttons', () => {
    const { rerender } = render(<Button icon>Icon</Button>);
    expect(screen.getByRole('button')).toHaveClass('h-10 h-toolbar-10', 'aspect-square', 'p-0');

    rerender(
      <Button size="lg" icon>
        Icon LG
      </Button>
    );
    expect(screen.getByRole('button')).toHaveClass('h-11 h-toolbar-11', 'aspect-square', 'p-0');

    rerender(
      <Button size="sm" icon>
        Icon SM
      </Button>
    );
    expect(screen.getByRole('button')).toHaveClass('h-9 h-toolbar-9', 'aspect-square', 'p-0');

    rerender(
      <Button size="xs" icon>
        Icon XS
      </Button>
    );
    expect(screen.getByRole('button')).toHaveClass('h-8 h-toolbar-8', 'aspect-square', 'p-0');

    rerender(
      <Button size="2xs" icon>
        Icon 2XS
      </Button>
    );
    expect(screen.getByRole('button')).toHaveClass('h-7 h-toolbar-7', 'aspect-square', 'p-0');

    rerender(
      <Button size="3xs" icon>
        Icon 3XS
      </Button>
    );
    expect(screen.getByRole('button')).toHaveClass('h-6', 'aspect-square', 'p-0');

    rerender(
      <Button size="4xs" icon>
        Icon 4XS
      </Button>
    );
    expect(screen.getByRole('button')).toHaveClass('h-5', 'aspect-square', 'p-0');
  });

  it('gives a text button the host button text inset, and an icon-only button none', () => {
    const { rerender } = render(<Button>Text</Button>);
    expect(screen.getByRole('button')).toHaveClass('px-4 px-button-4');
    rerender(<Button size="2xs">Text</Button>);
    expect(screen.getByRole('button')).toHaveClass('px-2 px-button-2');
    rerender(<Button size="sm" icon aria-label="a" />);
    expect(screen.getByRole('button')).toHaveClass('p-0');
    expect(screen.getByRole('button')).not.toHaveClass('px-3', 'px-button-3');
    rerender(<Button className="px-6">Text</Button>);
    expect(screen.getByRole('button')).toHaveClass('px-6');
    expect(screen.getByRole('button')).not.toHaveClass('px-4', 'px-button-4');
  });

  it('gives the icon of a text button the host icon size', () => {
    render(<Button>Text</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('[&_svg]:size-4 [&_svg]:size-list-icon-4');
    expect(button).not.toHaveClass('[&_svg]:size-toolbar-icon-4');
  });

  it('gives an icon-only button the toolbar button size and the toolbar icon size', () => {
    const { rerender } = render(<Button size="icon" aria-label="a" />);
    let button = screen.getByRole('button');
    expect(button).toHaveClass('h-10 h-toolbar-10', '[&_svg]:size-4 [&_svg]:size-toolbar-icon-4');
    expect(button).not.toHaveClass('h-control-10', '[&_svg]:size-list-icon-4');

    rerender(<Button size="sm" icon aria-label="a" />);
    button = screen.getByRole('button');
    expect(button).toHaveClass('h-9 h-toolbar-9', '[&_svg]:size-4 [&_svg]:size-toolbar-icon-4');
    expect(button).not.toHaveClass('h-control-9', '[&_svg]:size-list-icon-4');
  });

  it('keeps the 12px icon of a 4xs icon-only button', () => {
    render(<Button size="4xs" icon aria-label="a" />);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('[&_svg]:size-3');
    expect(button).not.toHaveClass('[&_svg]:size-4', '[&_svg]:size-toolbar-icon-4');
  });

  it('lets a caller icon size and a caller height win', () => {
    render(<Button size="icon" aria-label="a" className="h-6 [&_svg]:size-5" />);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('h-6', '[&_svg]:size-5');
    expect(button).not.toHaveClass(
      'h-10',
      'h-toolbar-10',
      '[&_svg]:size-4',
      '[&_svg]:size-toolbar-icon-4'
    );
  });

  it('handles disabled state', () => {
    render(<Button disabled>Disabled</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('accepts custom className', () => {
    render(<Button className="custom-class">Custom</Button>);
    expect(screen.getByRole('button')).toHaveClass('custom-class');
  });

  it('forwards ref correctly', () => {
    const ref = { current: null };
    render(<Button ref={ref}>Button</Button>);
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });
});

describe('Button invalid state', () => {
  it('gives the outline variant the shared field error stroke', () => {
    render(
      <Button variant="outline" aria-invalid>
        Pick one
      </Button>
    );
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-invalid', 'true');
    expect(button).toHaveClass(
      'aria-invalid:border-error',
      'future:aria-invalid:ring-1',
      'future:aria-invalid:ring-error/40'
    );
  });
});
