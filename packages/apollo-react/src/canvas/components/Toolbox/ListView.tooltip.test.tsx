import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '../../utils/testing';
import type { ListItem } from './ListView';
import { ListView } from './ListView';

// Asserts tooltip content, so it needs the real Radix tooltip the shared setup stubs out.
vi.unmock('@uipath/apollo-wind/components/ui/tooltip');

const item: ListItem = { id: 'http', name: 'HTTP Request', description: 'Call an API', data: {} };

// The active row's tooltip is open while navigating by keyboard, with no hover delay.
const renderActiveRow = (renderItemTooltip?: (item: ListItem) => React.ReactNode) =>
  render(
    <ListView
      items={[item]}
      activeIndex={0}
      keyboardNav
      onItemClick={vi.fn()}
      renderItemTooltip={renderItemTooltip}
    />
  );

describe('ListView renderItemTooltip', () => {
  it('keeps the built-in content without a renderer', async () => {
    renderActiveRow();

    expect(await screen.findByRole('tooltip')).toHaveTextContent('HTTP RequestCall an API');
  });

  it('shows the returned content in place of the built-in content', async () => {
    const renderItemTooltip = vi.fn(() => <span>Sends a request to any endpoint</span>);
    renderActiveRow(renderItemTooltip);

    expect(await screen.findByRole('tooltip')).toHaveTextContent('Sends a request to any endpoint');
    expect(renderItemTooltip).toHaveBeenCalledWith(item);
  });

  it('keeps the built-in content when the renderer returns undefined', async () => {
    renderActiveRow(() => undefined);

    expect(await screen.findByRole('tooltip')).toHaveTextContent('HTTP RequestCall an API');
  });

  it('shows no tooltip when the renderer returns null', async () => {
    renderActiveRow(() => null);
    // Long enough for the built-in content to have opened in the cases above.
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
