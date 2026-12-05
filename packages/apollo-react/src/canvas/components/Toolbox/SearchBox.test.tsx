import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '../../utils/testing';
import { SearchBox } from './SearchBox';

const baseProps = {
  value: 'query',
  onChange: vi.fn(),
  clear: vi.fn(),
};

describe('SearchBox clear button accessible name', () => {
  it('exposes a default accessible name on the clear button when a value is present', () => {
    render(<SearchBox {...baseProps} />);

    expect(screen.getByRole('button', { name: 'Clear search' })).toBeInTheDocument();
  });

  it('uses the provided clearButtonAriaLabel as the accessible name', () => {
    render(<SearchBox {...baseProps} clearButtonAriaLabel="Clear search nodes" />);

    expect(screen.getByRole('button', { name: 'Clear search nodes' })).toBeInTheDocument();
  });

  it('does not render the clear button when there is no value', () => {
    render(<SearchBox {...baseProps} value="" />);

    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
  });
});

describe('SearchBox pending indicator', () => {
  it('does not render a spinner by default', () => {
    render(<SearchBox {...baseProps} />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('renders a labelled spinner while pending', () => {
    render(<SearchBox {...baseProps} pending />);

    expect(screen.getByRole('status', { name: 'Searching' })).toBeInTheDocument();
  });

  it('uses the provided pendingLabel as the spinner accessible name', () => {
    render(<SearchBox {...baseProps} pending pendingLabel="Searching nodes" />);

    expect(screen.getByRole('status', { name: 'Searching nodes' })).toBeInTheDocument();
  });

  it('keeps the clear button while pending', () => {
    render(<SearchBox {...baseProps} pending />);

    expect(screen.getByRole('button', { name: 'Clear search' })).toBeInTheDocument();
  });
});

describe('SearchBox scope', () => {
  const scope = {
    label: 'Salesforce',
    path: 'Connectors › Salesforce',
    backLabel: 'Back to Connectors',
    onBack: vi.fn(),
  };

  it('replaces the search icon with a back button and the category chip', () => {
    render(<SearchBox {...baseProps} value="" scope={scope} />);

    screen.getByRole('button', { name: 'Back to Connectors' }).click();

    expect(scope.onBack).toHaveBeenCalled();
    expect(screen.getByTestId('toolbox-search-scope')).toHaveTextContent('Salesforce');
  });

  it('shows the pending spinner inside the back button while scoped', () => {
    render(<SearchBox {...baseProps} pending scope={scope} />);

    const back = screen.getByRole('button', { name: 'Back to Connectors' });
    expect(back).toContainElement(screen.getByTestId('toolbox-search-pending'));
    expect(screen.getByRole('button', { name: 'Clear search' })).not.toContainElement(
      screen.getByTestId('toolbox-search-pending')
    );
    expect(screen.getByRole('status')).toHaveTextContent('Searching');
  });

  it('keeps focus on the back button when the search ends', () => {
    const { rerender } = render(<SearchBox {...baseProps} pending scope={scope} />);
    const back = screen.getByRole('button', { name: 'Back to Connectors' });
    back.focus();

    rerender(<SearchBox {...baseProps} pending={false} scope={scope} />);

    expect(screen.getByRole('button', { name: 'Back to Connectors' })).toBe(back);
    expect(back).toHaveFocus();
    expect(screen.queryByTestId('toolbox-search-pending')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
