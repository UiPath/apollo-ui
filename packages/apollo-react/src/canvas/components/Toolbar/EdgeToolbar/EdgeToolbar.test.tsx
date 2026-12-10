import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EdgeToolbar } from './EdgeToolbar';
import type { EdgeToolbarConfig } from './EdgeToolbar.types';

vi.mock('@uipath/apollo-react/canvas/xyflow/react', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  EdgeLabelRenderer: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  ViewportPortal: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="viewport-portal">{children}</div>
  ),
}));

const config: EdgeToolbarConfig = {
  actions: [
    { id: 'add', label: 'Add', icon: 'plus', onAction: vi.fn() },
    { id: 'delete', label: 'Delete', icon: 'trash-2', onAction: vi.fn() },
  ],
};
const BESIDE_VERTICAL_RUN = { pathPosition: { x: 0, y: 0 }, offsetPosition: { x: 24, y: 0 } };

const toolbar = () => screen.getByRole('button', { name: 'Add' }).parentElement as HTMLElement;

describe('EdgeToolbar layout', () => {
  it('lays buttons out in a row by default, even beside a vertical run', () => {
    render(<EdgeToolbar edgeId="e1" visible positioning={BESIDE_VERTICAL_RUN} config={config} />);

    expect(toolbar()).toHaveClass('flex-row');
  });

  it('stacks buttons for layout="column"', () => {
    render(
      <EdgeToolbar
        edgeId="e1"
        visible
        positioning={BESIDE_VERTICAL_RUN}
        config={config}
        layout="column"
      />
    );

    expect(toolbar()).toHaveClass('flex-col');
  });

  it('stays in the label layer by default', () => {
    render(<EdgeToolbar edgeId="e1" visible positioning={BESIDE_VERTICAL_RUN} config={config} />);

    expect(screen.queryByTestId('viewport-portal')).toBeNull();
  });

  it('moves to the viewport portal at the given z-index', () => {
    render(
      <EdgeToolbar
        edgeId="e1"
        visible
        positioning={BESIDE_VERTICAL_RUN}
        config={config}
        zIndex={2000}
      />
    );

    const toolbar = screen.getAllByRole('button')[0]!.parentElement!;
    expect(toolbar.closest('[data-testid="viewport-portal"]')).not.toBeNull();
    expect(toolbar.style.zIndex).toBe('2000');
  });

  it('adds no hover bridge by default', () => {
    render(<EdgeToolbar edgeId="e1" visible positioning={BESIDE_VERTICAL_RUN} config={config} />);

    expect(document.querySelector('[data-edge-toolbar-bridge]')).toBeNull();
  });

  it('extends its hover area by the bridge on the given side', () => {
    render(
      <EdgeToolbar
        edgeId="e1"
        visible
        positioning={BESIDE_VERTICAL_RUN}
        config={config}
        hoverBridge={{ side: 'bottom', size: 8 }}
      />
    );

    const bridge = document.querySelector('[data-edge-toolbar-bridge="bottom"]') as HTMLElement;
    expect(bridge.style.top).toBe('100%');
    expect(bridge.style.height).toBe('8px');
    expect(bridge.parentElement).toBe(screen.getAllByRole('button')[0]!.parentElement);
  });
});

describe('EdgeToolbar variants', () => {
  const onAction = vi.fn();
  const onHoverChange = vi.fn();
  const hovering: EdgeToolbarConfig = {
    actions: [
      { id: 'add', label: 'Add', icon: 'plus', testId: 'edge-add', onAction, onHoverChange },
    ],
  };
  const POSITIONING = { pathPosition: { x: 5, y: 7 }, offsetPosition: { x: 0, y: 0 } };

  beforeEach(() => {
    onAction.mockReset();
    onHoverChange.mockReset();
  });

  it('draws floating buttons by default', () => {
    render(<EdgeToolbar edgeId="e1" visible positioning={POSITIONING} config={hovering} />);

    expect(screen.queryByRole('toolbar')).toBeNull();
  });

  it.each([
    'inline',
    'bar',
  ] as const)('runs and reports hover on an action, by its test id, in the %s variant', (variant) => {
    render(
      <EdgeToolbar
        edgeId="e1"
        visible
        positioning={POSITIONING}
        config={hovering}
        variant={variant}
      />
    );
    const button = screen.getByTestId('edge-add');

    fireEvent.pointerEnter(button);
    expect(onHoverChange).toHaveBeenLastCalledWith('e1', true);
    fireEvent.pointerLeave(button);
    expect(onHoverChange).toHaveBeenLastCalledWith('e1', false);
    fireEvent.click(button);
    expect(onAction).toHaveBeenCalledWith('e1', { x: 5, y: 7 }, button);
  });

  it.each([
    'inline',
    'bar',
  ] as const)('marks an action whose panel is open as expanded, in the %s variant', (variant) => {
    const expanded: EdgeToolbarConfig = {
      actions: [{ id: 'more', label: 'More', icon: 'plus', isExpanded: true, onAction }],
    };
    render(
      <EdgeToolbar
        edgeId="e1"
        visible
        positioning={POSITIONING}
        config={expanded}
        variant={variant}
      />
    );

    expect(screen.getByRole('button', { name: 'More' })).toHaveAttribute('aria-expanded', 'true');
  });

  it.each([
    'inline',
    'bar',
  ] as const)('names an action with no label by its id, in the %s variant', (variant) => {
    const unlabeled: EdgeToolbarConfig = { actions: [{ id: 'split', icon: 'plus', onAction }] };
    render(
      <EdgeToolbar
        edgeId="e1"
        visible
        positioning={POSITIONING}
        config={unlabeled}
        variant={variant}
      />
    );

    expect(screen.getByRole('button', { name: 'split' })).toBeInTheDocument();
  });

  it("draws the bar with the node toolbar's surface, at least 40px across", () => {
    render(
      <EdgeToolbar edgeId="e1" visible positioning={POSITIONING} config={config} variant="bar" />
    );

    expect(screen.getByRole('toolbar')).toHaveClass('rounded-xl', 'p-1', 'min-h-10', 'flex-row');
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      'Add',
      'Delete',
    ]);
  });

  it('stacks the bar for layout="column"', () => {
    render(
      <EdgeToolbar
        edgeId="e1"
        visible
        positioning={POSITIONING}
        config={config}
        variant="bar"
        layout="column"
      />
    );

    expect(screen.getByRole('toolbar')).toHaveClass('flex-col', 'min-w-10');
  });
});
