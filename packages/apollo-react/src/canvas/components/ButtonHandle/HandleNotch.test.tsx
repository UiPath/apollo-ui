import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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

  it('shows its idle and active colours when visible', () => {
    expect(renderNotch({ showNotch: true })).toHaveClass('border-border', 'bg-surface');
    expect(renderNotch({ showNotch: true, selected: true })).toHaveClass(
      'border-brand',
      'bg-brand'
    );
  });
});
