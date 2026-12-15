import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ValidationErrorSeverity } from '../../types/validation';
import { BaseContainer } from './BaseNodeContainer';
import { pathFor } from './BaseNodeOutline';

describe('BaseContainer status border hover treatment', () => {
  it('preserves a resolved status border while hovered', () => {
    render(
      <BaseContainer isHovered executionStatus="Completed">
        <span>content</span>
      </BaseContainer>
    );

    const container = screen.getByTestId('base-container');

    expect(container).toHaveClass('border-success');
    expect(container).toHaveClass('shadow-(--canvas-node-shadow-hover)');
    expect(container).not.toHaveClass('border-border-hover');
  });

  it('keeps the hover border for neutral statuses without a resolved status border', () => {
    render(
      <BaseContainer isHovered executionStatus="NotExecuted">
        <span>content</span>
      </BaseContainer>
    );

    const container = screen.getByTestId('base-container');

    expect(container).toHaveClass('border-border-hover');
    expect(container).toHaveClass('shadow-(--canvas-node-shadow-hover)');
  });
});

describe('BaseContainer shadow opt-out', () => {
  it('renders the rest shadow by default', () => {
    render(
      <BaseContainer>
        <span>content</span>
      </BaseContainer>
    );

    expect(screen.getByTestId('base-container')).toHaveClass('shadow-(--canvas-node-shadow-rest)');
  });

  it('omits every shadow utility class when shadow is disabled', () => {
    render(
      <BaseContainer shadow={false} shadowType="dense" isHovered interactionState="drag">
        <span>content</span>
      </BaseContainer>
    );

    const container = screen.getByTestId('base-container');

    // None of the rest/hover/drag elevation classes should be present, even
    // though both the hover and drag states that normally add a shadow are active.
    expect(container).not.toHaveClass('shadow-(--canvas-node-shadow-rest)');
    expect(container).not.toHaveClass('shadow-(--canvas-node-shadow-hover)');
    expect(container).not.toHaveClass('shadow-(--canvas-node-shadow-lifted)');
    // Nor the `shadowType` ones: the type is ignored without a shadow.
    expect(container.className).not.toMatch(/canvas-node-shadow/);
    // Non-shadow drag styling still applies.
    expect(container).toHaveClass('cursor-grabbing');
  });

  it("uses the dense tokens at rest and on hover with shadowType 'dense'", () => {
    const { rerender } = render(
      <BaseContainer shadowType="dense">
        <span>content</span>
      </BaseContainer>
    );
    const container = screen.getByTestId('base-container');
    expect(container).toHaveClass('shadow-(--canvas-node-shadow-dense-rest)');
    expect(container).not.toHaveClass('shadow-(--canvas-node-shadow-rest)');

    rerender(
      <BaseContainer shadowType="dense" isHovered>
        <span>content</span>
      </BaseContainer>
    );
    expect(container).toHaveClass('shadow-(--canvas-node-shadow-dense-hover)');
    expect(container).not.toHaveClass('shadow-(--canvas-node-shadow-hover)');
  });

  it("keeps the lifted shadow while dragging with shadowType 'dense'", () => {
    render(
      <BaseContainer shadowType="dense" interactionState="drag">
        <span>content</span>
      </BaseContainer>
    );
    expect(screen.getByTestId('base-container')).toHaveClass(
      'shadow-(--canvas-node-shadow-lifted)'
    );
  });
});

describe('DMN shapes', () => {
  it('rounds a pill fully, rather than by the node radius', () => {
    render(
      <BaseContainer shape="pill">
        <span>content</span>
      </BaseContainer>
    );

    const container = screen.getByTestId('base-container');

    expect(container).toHaveClass('rounded-full');
    expect(container).not.toHaveClass('rounded-(--node-radius)');
    expect(screen.queryByTestId('base-node-outline')).not.toBeInTheDocument();
  });

  it.each([
    'clipped',
    'document',
  ] as const)('draws %s as a outline instead of a bordered box', (shape) => {
    render(
      <BaseContainer shape={shape}>
        <span>content</span>
      </BaseContainer>
    );

    const container = screen.getByTestId('base-container');

    // The outline carries the fill and outline, so the container must not draw a second one.
    expect(container).toHaveClass('border-0');
    expect(container).not.toHaveClass('border-border');
    expect(screen.getByTestId('base-node-outline')).toBeInTheDocument();
  });

  it.each([
    'pill',
    'clipped',
    'document',
  ] as const)('lays %s out as a wide card, like a rectangle', (shape) => {
    render(
      <BaseContainer shape={shape}>
        <span>content</span>
      </BaseContainer>
    );

    expect(screen.getByTestId('base-container')).toHaveClass('flex-row');
  });

  it('leaves the existing shapes alone', () => {
    render(
      <BaseContainer shape="rectangle">
        <span>content</span>
      </BaseContainer>
    );

    const container = screen.getByTestId('base-container');

    expect(container).toHaveClass('rounded-(--node-radius)');
    expect(container).toHaveClass('border-border');
    expect(screen.queryByTestId('base-node-outline')).not.toBeInTheDocument();
  });
});

describe('outline shapes carry their own state', () => {
  // The last path: a pulsing status draws its glow ring as a path behind the outline.
  const outline = () => screen.getByTestId('base-node-outline').querySelector('path:last-child');

  it('does not draw a rectangular selection ring around a non-rectangular shape', () => {
    render(
      <BaseContainer shape="document" isSelected>
        <span>content</span>
      </BaseContainer>
    );

    expect(screen.getByTestId('base-container')).not.toHaveClass('outline-2');
    expect(outline()).toHaveClass('stroke-foreground-accent-muted');
  });

  it('shows hover on the outline, since a borderless container cannot', () => {
    render(
      <BaseContainer shape="clipped" isHovered>
        <span>content</span>
      </BaseContainer>
    );

    expect(outline()).toHaveClass('stroke-border-hover');
  });

  // The container's glow ring is a box-shadow, which the borderless box of an outline shape would
  // paint as a rectangle and an SVG path does not paint at all, so the ring follows the path.
  it.each([
    ['an execution failure', { executionStatus: 'Failed' as const }],
    ['a validation error', { validationStatus: ValidationErrorSeverity.ERROR }],
  ])('paints %s on the outline, with a glow ring along it, rather than a border that is not there', (_name, status) => {
    render(
      <BaseContainer shape="clipped" {...status}>
        <span>content</span>
      </BaseContainer>
    );

    expect(screen.getByTestId('base-container')).not.toHaveClass('border-error');
    expect(screen.getByTestId('base-container')).not.toHaveClass('animate-glow-ring');
    expect(outline()).toHaveClass('stroke-error');
    const glow = screen.getByTestId('base-node-outline-glow');
    expect(glow).toHaveClass('animate-glow-stroke', '[--glow-color:var(--error)]');
    expect(glow.getAttribute('d')).toBe(outline()?.getAttribute('d'));
  });

  it('draws no glow for a status that does not pulse', () => {
    render(
      <BaseContainer shape="document" executionStatus="Completed">
        <span>content</span>
      </BaseContainer>
    );

    expect(outline()).toHaveClass('stroke-success');
    expect(screen.queryByTestId('base-node-outline-glow')).not.toBeInTheDocument();
  });

  it('still draws the rectangular ring for shapes that have a border', () => {
    render(
      <BaseContainer shape="pill" isSelected>
        <span>content</span>
      </BaseContainer>
    );

    // tailwind-merge folds the bare `outline` utility into `outline-2`.
    expect(screen.getByTestId('base-container')).toHaveClass('outline-2');
  });
});

describe('an outlined node is lifted like every other node', () => {
  const outline = () => screen.getByTestId('base-node-outline');

  it.each([
    ['rest', {}, 'rest'],
    ['hover', { isHovered: true }, 'hover'],
    ['drag', { interactionState: 'drag' as const }, 'lifted'],
  ])('uses the canvas elevation token on %s', (_name, props, token) => {
    render(
      <BaseContainer shape="document" {...props}>
        <span>content</span>
      </BaseContainer>
    );

    // The canvas tokens, not tailwind's generic drop-shadows: those are a few percent black and
    // are invisible against a dark canvas, while every other node is lifted by these.
    expect(outline()).toHaveClass(`[filter:var(--canvas-node-filter-${token})]`);
  });

  it.each([
    ['rest', {}, 'dense-rest'],
    ['hover', { isHovered: true }, 'dense-hover'],
    ['drag', { interactionState: 'drag' as const }, 'lifted'],
  ])("picks the outline filter on %s with shadowType 'dense'", (_name, props, token) => {
    render(
      <BaseContainer shape="clipped" shadowType="dense" {...props}>
        <span>content</span>
      </BaseContainer>
    );
    expect(outline()).toHaveClass(`[filter:var(--canvas-node-filter-${token})]`);
  });

  it('casts nothing when the node is asked not to', () => {
    render(
      <BaseContainer shape="document" shadow={false} shadowType="dense">
        <span>content</span>
      </BaseContainer>
    );

    expect(outline().className).not.toMatch(/canvas-node-filter/);
  });
});

describe('outline geometry stays inside the node box', () => {
  const [WIDTH, HEIGHT] = [288, 96];

  /**
   * Coordinate pairs from a path, read by each command's own arity.
   *
   * A flat number list cannot be split into x/y pairs: `H` carries one x, `V` one y, and `C`
   * three pairs. Assuming alternation checks the wrong axis and lets an out-of-bounds y through.
   */
  const pointsOf = (path: string) => {
    const points: { x?: number; y?: number }[] = [];
    for (const [, command, rawArgs] of path.matchAll(/([MLHVC])([^A-Za-z]*)/g)) {
      const args = rawArgs
        .trim()
        .split(/[\s,]+/)
        .filter(Boolean)
        .map(Number);
      if (command === 'H') points.push(...args.map((x) => ({ x })));
      else if (command === 'V') points.push(...args.map((y) => ({ y })));
      else for (let i = 0; i + 1 < args.length; i += 2) points.push({ x: args[i], y: args[i + 1] });
    }
    return points;
  };

  it('reads H, V and C coordinates by their own arity', () => {
    expect(pointsOf('M1 2 H10 V20 C3 4 5 6 7 8')).toEqual([
      { x: 1, y: 2 },
      { x: 10 },
      { y: 20 },
      { x: 3, y: 4 },
      { x: 5, y: 6 },
      { x: 7, y: 8 },
    ]);
  });

  it.each(['clipped', 'document'] as const)('keeps every %s coordinate within the box', (shape) => {
    const points = pointsOf(pathFor(shape, WIDTH, HEIGHT));

    expect(points.length).toBeGreaterThan(0);
    for (const { x, y } of points) {
      if (x !== undefined) expect(x).toBeGreaterThanOrEqual(0);
      if (x !== undefined) expect(x).toBeLessThanOrEqual(WIDTH);
      if (y !== undefined) expect(y).toBeGreaterThanOrEqual(0);
      // The wave once reached past `bottom`, where it was clipped and cast a lobe of shadow.
      if (y !== undefined) expect(y).toBeLessThanOrEqual(HEIGHT);
    }
  });

  it('catches a y that escapes the bottom edge', () => {
    const escaping = pointsOf('M0 0 H288 V84 C216 108 72 72 0 84 Z');

    expect(Math.max(...escaping.flatMap(({ y }) => (y === undefined ? [] : [y])))).toBeGreaterThan(
      HEIGHT
    );
  });
});

it('paints the outline behind the node content, not over it', () => {
  render(
    <BaseContainer shape="document">
      <span>content</span>
    </BaseContainer>
  );

  // An absolutely positioned element paints above in-flow content whatever the DOM order, so
  // without a negative z-index the fill hides the icon and label underneath it.
  expect(screen.getByTestId('base-node-outline')).toHaveClass('-z-10');
});

describe('BaseContainer cancel status treatment', () => {
  // Both cancel variants get the same border + glow the other statuses get, in muted gray
  // rather than error red. --color-icon-default is declared outside apollo-wind's
  // `@theme inline` block, so unlike --color-foreground-muted it resolves at runtime.
  it.each([
    'Cancelled',
    'UserCancelled',
  ] as const)('gives %s a muted glowing border rather than the error one', (status) => {
    render(
      <BaseContainer executionStatus={status}>
        <span>content</span>
      </BaseContainer>
    );

    const container = screen.getByTestId('base-container');

    expect(container).toHaveClass('border-icon-default');
    expect(container).toHaveClass('animate-glow-ring');
    expect(container).toHaveClass('[--glow-color:var(--color-icon-default)]');
    expect(container).not.toHaveClass('border-error');
  });

  it.each([
    'Cancelled',
    'UserCancelled',
  ] as const)('gives %s the same muted glow on an outlined shape', (status) => {
    render(
      <BaseContainer shape="clipped" executionStatus={status}>
        <span>content</span>
      </BaseContainer>
    );

    const outline = screen.getByTestId('base-node-outline').querySelector('path:last-child');
    const glow = screen.getByTestId('base-node-outline-glow');

    expect(outline).toHaveClass('stroke-icon-default');
    expect(outline).not.toHaveClass('stroke-error');
    expect(glow).toHaveClass('animate-glow-stroke');
    expect(glow).toHaveClass('[--glow-color:var(--color-icon-default)]');
    expect(glow.getAttribute('d')).toBe(outline?.getAttribute('d'));
  });
});

describe('host-drawn outlines and border style', () => {
  it('draws the host path as the outline instead of a bordered box', () => {
    const outlinePath = (width: number, height: number) => `M0,0 L${width},${height}`;
    render(
      <BaseContainer shape="square" outlinePath={outlinePath}>
        <span>content</span>
      </BaseContainer>
    );

    const path = screen.getByTestId('base-node-outline').querySelector('path');
    expect(path?.getAttribute('d')).toMatch(/^M0,0 L/);
    expect(screen.getByTestId('base-container')).not.toHaveClass('border');
  });

  it('dashes the border for borderStyle="dashed" and leaves it solid by default', () => {
    const { rerender } = render(
      <BaseContainer borderStyle="dashed">
        <span>content</span>
      </BaseContainer>
    );
    expect(screen.getByTestId('base-container')).toHaveClass('border-dashed');

    rerender(
      <BaseContainer>
        <span>content</span>
      </BaseContainer>
    );
    expect(screen.getByTestId('base-container')).not.toHaveClass('border-dashed');
  });
});

describe('border tone and overlay', () => {
  it('draws a full-strength border at rest and on hover for borderTone="strong"', () => {
    const { rerender } = render(
      <BaseContainer borderTone="strong">
        <span>content</span>
      </BaseContainer>
    );
    expect(screen.getByTestId('base-container')).toHaveClass('border-foreground-muted');

    rerender(
      <BaseContainer borderTone="strong" isHovered>
        <span>content</span>
      </BaseContainer>
    );
    expect(screen.getByTestId('base-container')).toHaveClass('border-foreground');
  });

  it('keeps the default border when no tone is given', () => {
    render(
      <BaseContainer>
        <span>content</span>
      </BaseContainer>
    );

    expect(screen.getByTestId('base-container')).toHaveClass('border-border');
    expect(screen.getByTestId('base-container')).not.toHaveClass('border-border-hover');
  });

  it('strengthens a host-drawn outline stroke too', () => {
    render(
      <BaseContainer borderTone="strong" outlinePath={() => 'M0,0 L1,1'}>
        <span>content</span>
      </BaseContainer>
    );

    expect(screen.getByTestId('base-node-outline').querySelector('path')).toHaveClass(
      'stroke-foreground-muted'
    );
  });

  it('lays host content over the node without catching the pointer', () => {
    render(
      <BaseContainer overlay={<button type="button">View</button>}>
        <span>content</span>
      </BaseContainer>
    );

    const layer = screen.getByTestId('base-container-overlay');
    expect(layer).toContainElement(screen.getByRole('button', { name: 'View' }));
    expect(layer).toHaveClass('pointer-events-none', 'absolute', 'inset-0');
  });

  it('renders no overlay layer when none is passed', () => {
    render(
      <BaseContainer>
        <span>content</span>
      </BaseContainer>
    );

    expect(screen.queryByTestId('base-container-overlay')).not.toBeInTheDocument();
  });
});

describe('custom background', () => {
  it('paints the container of a bordered node', () => {
    render(
      <BaseContainer background="rgb(1, 2, 3)">
        <span>content</span>
      </BaseContainer>
    );

    expect(screen.getByTestId('base-container').style.background).toBe('rgb(1, 2, 3)');
  });

  it('fills the outline of an outline-drawn node instead of its rectangle', () => {
    render(
      <BaseContainer background="rgb(1, 2, 3)" outlinePath={() => 'M0,0 L1,1'}>
        <span>content</span>
      </BaseContainer>
    );

    expect(screen.getByTestId('base-container').style.background).toBe('');
    expect(screen.getByTestId('base-node-outline').querySelector('path')?.style.fill).toBe(
      'rgb(1, 2, 3)'
    );
  });

  it('keeps a gradient on the container of an outline-drawn node, which an SVG fill cannot take', () => {
    const gradient = 'linear-gradient(135deg, rgb(1, 2, 3), rgb(4, 5, 6))';
    render(
      <BaseContainer background={gradient} shape="clipped">
        <span>content</span>
      </BaseContainer>
    );

    expect(screen.getByTestId('base-container').style.background).toContain('linear-gradient');
    expect(screen.getByTestId('base-node-outline').querySelector('path')?.style.fill).toBe('');
  });
});

describe('border width', () => {
  it("sets a bordered node's border width, zero included", () => {
    render(
      <BaseContainer borderWidth={0}>
        <span>content</span>
      </BaseContainer>
    );

    expect(screen.getByTestId('base-container').style.borderWidth).toBe('0px');
  });

  it('strokes an outline-drawn node at that width instead', () => {
    render(
      <BaseContainer borderWidth={2} outlinePath={() => 'M0,0 L1,1'}>
        <span>content</span>
      </BaseContainer>
    );

    expect(screen.getByTestId('base-container').style.borderWidth).toBe('');
    expect(
      screen.getByTestId('base-node-outline').querySelector('path')?.getAttribute('stroke-width')
    ).toBe('2');
  });
});

describe('border color override', () => {
  it('is off by default', () => {
    render(
      <BaseContainer>
        <span>content</span>
      </BaseContainer>
    );

    expect(screen.getByTestId('base-container').style.borderColor).toBe('');
  });

  it('colors the border of a bordered node over its status', () => {
    render(
      <BaseContainer borderColor="rgb(1, 2, 3)" executionStatus="Failed" isSelected>
        <span>content</span>
      </BaseContainer>
    );

    expect(screen.getByTestId('base-container').style.borderColor).toBe('rgb(1, 2, 3)');
    // The selection ring is the container's outline.
    expect(screen.getByTestId('base-container').style.outlineColor).toBe('rgb(1, 2, 3)');
  });

  it('strokes the outline of an outline-drawn node', () => {
    render(
      <BaseContainer borderColor="rgb(1, 2, 3)" outlinePath={() => 'M0,0 L1,1'}>
        <span>content</span>
      </BaseContainer>
    );

    expect(screen.getByTestId('base-node-outline').querySelector('path')?.style.stroke).toBe(
      'rgb(1, 2, 3)'
    );
  });
});

describe('dashed outline', () => {
  it('dashes the stroke of an outline-drawn node', () => {
    render(
      <BaseContainer borderStyle="dashed" outlinePath={() => 'M0,0 L1,1'}>
        <span>content</span>
      </BaseContainer>
    );

    expect(
      screen
        .getByTestId('base-node-outline')
        .querySelector('path')
        ?.getAttribute('stroke-dasharray')
    ).toBeTruthy();
  });

  it('keeps it solid by default', () => {
    render(
      <BaseContainer outlinePath={() => 'M0,0 L1,1'}>
        <span>content</span>
      </BaseContainer>
    );

    expect(
      screen
        .getByTestId('base-node-outline')
        .querySelector('path')
        ?.hasAttribute('stroke-dasharray')
    ).toBe(false);
  });
});
