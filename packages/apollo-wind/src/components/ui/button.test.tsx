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
    expect(screen.getByRole('button')).toHaveClass('h-10 h-control-10', 'aspect-square', 'p-0');

    rerender(
      <Button size="lg" icon>
        Icon LG
      </Button>
    );
    expect(screen.getByRole('button')).toHaveClass('h-11 h-control-11', 'aspect-square', 'p-0');

    rerender(
      <Button size="sm" icon>
        Icon SM
      </Button>
    );
    expect(screen.getByRole('button')).toHaveClass('h-9 h-control-9', 'aspect-square', 'p-0');

    rerender(
      <Button size="xs" icon>
        Icon XS
      </Button>
    );
    expect(screen.getByRole('button')).toHaveClass('h-8 h-control-8', 'aspect-square', 'p-0');

    rerender(
      <Button size="2xs" icon>
        Icon 2XS
      </Button>
    );
    expect(screen.getByRole('button')).toHaveClass('h-7 h-control-7', 'aspect-square', 'p-0');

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
