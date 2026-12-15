import type { PropsWithChildren } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '../../utils/testing';
import { ListItemBadge } from './ListItemBadge';
import { ListItemDivider, ListItemSkeleton, ListItemTooltip } from './ToolboxParts';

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
  TooltipProvider: ({ children }: PropsWithChildren) => <>{children}</>,
  TooltipTrigger: ({ children }: PropsWithChildren) => <>{children}</>,
}));

describe('ToolboxParts', () => {
  it('puts the name, description and detail in the tooltip, as a row does', () => {
    render(
      <ListItemTooltip name="Search the web" description="Finds pages" detail="Needs a key">
        <button type="button">Search</button>
      </ListItemTooltip>
    );

    const content = screen.getByTestId('tooltip-content');
    expect(content).toHaveTextContent('Search the web');
    expect(content).toHaveTextContent('Finds pages');
    expect(content).toHaveTextContent('Needs a key');
  });

  it('shows given content in place of the name and description', () => {
    render(
      <ListItemTooltip name="Search the web" description="Finds pages" content="Custom">
        <button type="button">Search</button>
      </ListItemTooltip>
    );

    expect(screen.getByTestId('tooltip-content')).toHaveTextContent(/^Custom$/);
  });

  it('holds the tooltip open when asked, without a hover', () => {
    render(
      <ListItemTooltip name="Search the web" isOpen>
        <button type="button">Search</button>
      </ListItemTooltip>
    );

    expect(screen.getByTestId('tooltip')).toHaveAttribute('data-open', 'true');
  });

  it('passes span props and extra classes through the badge', () => {
    render(
      <ListItemBadge className="ml-1" data-testid="badge">
        Preview
      </ListItemBadge>
    );

    expect(screen.getByTestId('badge')).toHaveTextContent('Preview');
    expect(screen.getByTestId('badge')).toHaveClass('ml-1', 'uppercase');
  });

  it('keeps the divider and skeleton out of the accessibility tree', () => {
    const { container } = render(
      <>
        <ListItemDivider className="py-1.5" />
        <ListItemSkeleton />
      </>
    );

    expect(screen.getByTestId('list-item-divider')).toHaveClass('py-1.5');
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(2);
  });
});
