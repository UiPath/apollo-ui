import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { HandleNotchStyle } from '../../schema/node-definition';
import { HandleNotch } from './HandleNotch';

const renderNotch = (props: { showNotch: boolean; selected?: boolean }) =>
  render(
    <HandleNotch
      handleType="output"
      selected={props.selected ?? false}
      showNotch={props.showNotch}
    />
  ).container.firstElementChild as HTMLElement;

describe('HandleNotch', () => {
  // An opacity transition makes WebKit redraw the whole zoomed canvas on a separate layer while it runs, which
  // changes the weight of every label on the canvas in Studio Desktop (MST-19158).
  it('fades in and out through its colours, not its opacity', () => {
    const hidden = renderNotch({ showNotch: false });

    expect(hidden).toHaveClass('transition-colors', 'border-transparent', 'bg-transparent');
    expect(hidden).not.toHaveClass('transition-all');
    expect(hidden).not.toHaveClass('transition-opacity');
    expect(hidden).not.toHaveClass('opacity-0');
  });

  it('draws a compact notch as a brand dot ringed in the canvas background, larger on hover', () => {
    const compact = (selected: boolean, hovered = false) =>
      render(
        <HandleNotch
          handleType="output"
          selected={selected}
          hovered={hovered}
          showNotch
          size="compact"
        />
      ).container.firstElementChild as HTMLElement;

    for (const selected of [false, true]) {
      expect(compact(selected)).toHaveClass(
        'size-2.5',
        'border-2',
        'border-(--canvas-background)',
        'bg-brand'
      );
    }
    expect(compact(false, true)).toHaveClass('size-3');
  });

  it('shows its idle and active colours when visible', () => {
    expect(renderNotch({ showNotch: true })).toHaveClass('border-border', 'bg-surface');
    expect(renderNotch({ showNotch: true, selected: true })).toHaveClass(
      'border-brand',
      'bg-brand'
    );
  });

  it('draws a styled notch', () => {
    const notch = (value: HandleNotchStyle) =>
      render(<HandleNotch handleType="input" selected={false} showNotch notch={value} />).container
        .firstElementChild as HTMLElement;

    expect(notch({ icon: 'dot' })).toHaveClass('rounded-full', 'border-foreground-muted');
    const dot = notch({ icon: 'dot', color: 'success' });
    expect(dot).toHaveClass('border-success', 'text-success');
    expect(dot).toHaveAttribute('data-handle-notch', 'dot');
    expect(dot.querySelector('svg')).toHaveClass('lucide-circle');
    const cross = notch({ icon: 'cross', color: 'error' });
    expect(cross).toHaveAttribute('data-handle-notch', 'cross');
    expect(cross).toHaveAttribute('data-handle-notch-color', 'error');
    expect(cross).toHaveClass('border-error');
    expect(cross.querySelector('svg')).toHaveClass('lucide-x');
  });

  it('hides a styled notch through its colours, like the default', () => {
    const hidden = render(
      <HandleNotch
        handleType="input"
        selected={false}
        showNotch={false}
        notch={{ icon: 'cross', color: 'error' }}
      />
    ).container.firstElementChild as HTMLElement;

    expect(hidden).toHaveClass('border-transparent', 'bg-transparent', 'text-transparent');
    expect(hidden).not.toHaveClass('opacity-0');
  });
});
