import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, userEvent, within } from '../../utils/testing';
import type { JsonSchema, JsonTreeChange, JsonValue } from '../JsonTree';
import { APOLLO_PANEL_MIN_WIDTH } from '../shared';
import { NodeIOView } from './NodeIOView';

const SCHEMA: JsonSchema = {
  type: 'object',
  properties: {
    statusCode: { type: 'integer' },
    responseBody: {
      type: 'object',
      properties: {
        currency: { type: 'string', enum: ['USD', 'EUR'] },
      },
    },
    cached: { type: 'boolean' },
    errorMessage: { type: ['string', 'null'] },
  },
};

const VALUE: JsonValue = {
  statusCode: 200,
  responseBody: { currency: 'USD' },
  cached: false,
  debugInfo: { attempt: 1 },
};

const UNSET_FILTERS = [
  {
    id: 'unset',
    label: 'Unset fields',
    predicate: (node: { value?: JsonValue }) => node.value === undefined,
  },
];

describe('NodeIOView', () => {
  it('renders schema-declared and value-only keys', () => {
    render(<NodeIOView schema={SCHEMA} value={VALUE} />);
    expect(screen.getByText('statusCode')).toBeInTheDocument();
    expect(screen.getByText('responseBody')).toBeInTheDocument();
    expect(screen.getByText('debugInfo')).toBeInTheDocument();
  });

  it('marks keys missing from the value as unset', () => {
    // "unset" placeholders are an editing affordance, so the tree must be
    // editable to show them (read-only hides them).
    render(<NodeIOView schema={SCHEMA} value={VALUE} onValueChange={vi.fn()} />);
    // errorMessage is declared by the schema but absent from the value.
    expect(screen.getByText('errorMessage')).toBeInTheDocument();
    expect(screen.getByText('unset')).toBeInTheDocument();
  });

  it('renders a fully schema-driven tree when no value is given', () => {
    render(<NodeIOView schema={SCHEMA} onValueChange={vi.fn()} />);
    expect(screen.getByText('statusCode')).toBeInTheDocument();
    expect(screen.getAllByText('unset').length).toBeGreaterThanOrEqual(3);
  });

  it('groups the key count with the container name', () => {
    render(<NodeIOView schema={SCHEMA} value={VALUE} />);
    const key = screen.getByRole('button', {
      name: 'Copy path for responseBody',
    });
    // The count fills the cell right after the key's, not pushed to the far edge.
    const countCell = key.closest('[role="gridcell"]')?.nextElementSibling as HTMLElement;
    expect(within(countCell).getByText('Keys: 1')).toBeInTheDocument();
  });

  it('hides a container count when decoration.hideCount is set', () => {
    render(
      <NodeIOView
        value={{ big: { a: 1, b: 2, c: 3 }, small: { a: 1 } }}
        decorateNode={(node) => (node.path === 'big' ? { hideCount: true } : undefined)}
      />
    );
    // big's count is suppressed; the undecorated small container keeps its own.
    expect(screen.queryByText('Keys: 3')).not.toBeInTheDocument();
    expect(screen.getByText('Keys: 1')).toBeInTheDocument();
  });

  it('keeps the shared panel minimum width', () => {
    const { container } = render(<NodeIOView schema={SCHEMA} value={VALUE} />);
    expect(container.firstElementChild).toHaveStyle({ minWidth: `${APOLLO_PANEL_MIN_WIDTH}px` });
  });

  it('renders the title bar when a title is given', () => {
    render(<NodeIOView title="HTTP Request" titleBadge="httpRequest1" value={{}} />);
    expect(screen.getByText('HTTP Request')).toBeInTheDocument();
    expect(screen.getByText('httpRequest1')).toBeInTheDocument();
  });

  it('collapses a container when a non-interactive part of its row is clicked', async () => {
    render(<NodeIOView schema={SCHEMA} value={VALUE} />);
    expect(screen.getByText('currency')).toBeInTheDocument();
    // The key count is a plain span, not a control, so a click there toggles.
    const row = screen
      .getByRole('button', { name: 'Copy path for responseBody' })
      .closest('[role="row"]') as HTMLElement;
    await userEvent.click(within(row).getByText('Keys: 1'));
    expect(screen.queryByText('currency')).not.toBeInTheDocument();
  });

  it('collapses a container named constructor on the first click', async () => {
    render(<NodeIOView value={{ constructor: { name: 'x' } }} />);
    expect(screen.getByText('name')).toBeInTheDocument();

    await userEvent.click(screen.getByTitle('Collapse constructor'));

    expect(screen.queryByText('name')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Expand all' })).toBeInTheDocument();
  });

  it('copies the path when the field name is clicked', async () => {
    const onCopy = vi.fn();
    render(<NodeIOView schema={SCHEMA} value={VALUE} onCopy={onCopy} />);
    await userEvent.click(screen.getByRole('button', { name: 'Copy path for statusCode' }));
    expect(onCopy).toHaveBeenCalledWith({
      kind: 'path',
      path: 'statusCode',
      text: 'statusCode',
    });
  });

  it('announces a path copy', async () => {
    render(<NodeIOView schema={SCHEMA} value={VALUE} />);
    await userEvent.click(screen.getByRole('button', { name: 'Copy path for statusCode' }));
    // The inline check is visual only; screen readers hear the tree's status message.
    expect(await screen.findByRole('status')).toHaveTextContent('Path copied');
  });

  it('copies the value from the row action', async () => {
    const onCopy = vi.fn();
    render(<NodeIOView schema={SCHEMA} value={VALUE} onCopy={onCopy} />);
    await userEvent.click(screen.getByRole('button', { name: 'Copy value of statusCode' }));
    expect(onCopy).toHaveBeenCalledWith({
      kind: 'value',
      path: 'statusCode',
      text: '200',
    });
  });

  it('offers no copy-value action on unset nodes', () => {
    render(<NodeIOView schema={SCHEMA} value={VALUE} />);
    expect(
      screen.queryByRole('button', { name: 'Copy value of errorMessage' })
    ).not.toBeInTheDocument();
  });

  it('commits an enum edit and reports the full updated value', async () => {
    const onValueChange = vi.fn();
    render(
      <NodeIOView
        schema={SCHEMA}
        value={{ responseBody: { currency: 'USD' } }}
        onValueChange={onValueChange}
      />
    );
    // currency is an enum: it edits through a dropdown.
    await userEvent.click(screen.getByRole('button', { name: 'Edit value of currency' }));
    await userEvent.click(screen.getByRole('menuitem', { name: '"EUR"' }));
    const [next, change] = onValueChange.mock.calls[0] as [JsonValue, JsonTreeChange];
    expect(next).toEqual({ responseBody: { currency: 'EUR' } });
    expect(change.path).toBe('responseBody.currency');
  });

  it('edits numbers through the inline editor', async () => {
    const onValueChange = vi.fn();
    render(
      <NodeIOView schema={SCHEMA} value={{ statusCode: 200 }} onValueChange={onValueChange} />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Edit value of statusCode' }));
    const input = screen.getByRole('textbox', {
      name: 'Edit value of statusCode',
    });
    fireEvent.change(input, { target: { value: '404' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    const [next] = onValueChange.mock.calls[0] as [JsonValue];
    expect(next).toEqual({ statusCode: 404 });
  });

  it('rejects a fractional value for an integer field', async () => {
    const onValueChange = vi.fn();
    render(
      <NodeIOView schema={SCHEMA} value={{ statusCode: 200 }} onValueChange={onValueChange} />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Edit value of statusCode' }));
    const input = screen.getByRole('textbox', { name: 'Edit value of statusCode' });
    fireEvent.change(input, { target: { value: '4.5' } });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('rejects a non-finite number (would serialize as null)', async () => {
    const onValueChange = vi.fn();
    const schema: JsonSchema = { type: 'object', properties: { amount: { type: 'number' } } };
    render(<NodeIOView schema={schema} value={{ amount: 10 }} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Edit value of amount' }));
    const input = screen.getByRole('textbox', { name: 'Edit value of amount' });
    fireEvent.change(input, { target: { value: 'Infinity' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('toggles booleans on a single click', async () => {
    const onValueChange = vi.fn();
    render(<NodeIOView schema={SCHEMA} value={{ cached: false }} onValueChange={onValueChange} />);
    // No dropdown: clicking the value commits the opposite boolean directly.
    await userEvent.click(screen.getByRole('button', { name: 'Edit value of cached' }));
    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();
    const [next] = onValueChange.mock.calls[0] as [JsonValue];
    expect(next).toEqual({ cached: true });
  });

  it('toggles an unset boolean to true on first click', async () => {
    const onValueChange = vi.fn();
    render(<NodeIOView schema={SCHEMA} value={{}} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Edit value of cached' }));
    const [next] = onValueChange.mock.calls[0] as [JsonValue];
    expect(next).toEqual({ cached: true });
  });

  it('sets a value on a schema-declared key that is absent from the value', async () => {
    const onValueChange = vi.fn();
    render(<NodeIOView schema={SCHEMA} value={{}} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Edit value of errorMessage' }));
    const input = screen.getByRole('textbox', {
      name: 'Edit value of errorMessage',
    });
    fireEvent.change(input, { target: { value: 'timeout' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    const [next] = onValueChange.mock.calls[0] as [JsonValue];
    expect(next).toEqual({ errorMessage: 'timeout' });
  });

  it('wraps a scalar row and edits it with the multiline editor', async () => {
    const onValueChange = vi.fn();
    render(
      <NodeIOView
        schema={SCHEMA}
        value={{ errorMessage: 'a very long message' }}
        onValueChange={onValueChange}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Wrap value of errorMessage' }));
    // Wrapped view: click the value block, then the multiline editor appears.
    await userEvent.click(screen.getByRole('button', { name: 'Edit value of errorMessage' }));
    const textarea = screen.getByRole('textbox', {
      name: 'Edit value of errorMessage',
    });
    expect(textarea.tagName).toBe('TEXTAREA');
    fireEvent.change(textarea, { target: { value: 'line one\nline two' } });
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
    const [next] = onValueChange.mock.calls[0] as [JsonValue];
    expect(next).toEqual({ errorMessage: 'line one\nline two' });
    expect(
      screen.getByRole('button', { name: 'Unwrap value of errorMessage' })
    ).toBeInTheDocument();
  });

  it('renders a wrapped multiline string quoted, with real line breaks', async () => {
    render(
      <NodeIOView
        schema={SCHEMA}
        value={{ errorMessage: 'line one\nline two' }}
        onValueChange={vi.fn()}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Wrap value of errorMessage' }));
    const display = screen.getByRole('button', {
      name: 'Edit value of errorMessage',
    });
    // Still quoted like the collapsed row, but the expanded block renders the
    // line break itself instead of showing a \n escape.
    expect(display.textContent).toBe('"line one\nline two"');
  });

  it('shows a wrapped string verbatim apart from the quotes', async () => {
    render(
      <NodeIOView
        schema={SCHEMA}
        value={{ errorMessage: String.raw`a\nb "quoted"` }}
        onValueChange={vi.fn()}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Wrap value of errorMessage' }));
    const display = screen.getByRole('button', {
      name: 'Edit value of errorMessage',
    });
    // Nothing is escaped: the two characters the user typed stay as they were
    // rather than turning into a line break, and inner quotes pass through.
    expect(display.textContent).toBe(String.raw`"a\nb "quoted""`);
  });

  it('offers no wrap action for booleans and enums', () => {
    render(<NodeIOView schema={SCHEMA} value={VALUE} onValueChange={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Wrap value of cached' })).not.toBeInTheDocument();
  });

  it('derives custom type-badge icons per node', () => {
    render(
      <NodeIOView
        schema={{
          type: 'object',
          properties: {
            doc: { type: 'object', format: 'file', properties: {} },
          },
        }}
        value={{ doc: {} }}
        deriveTypeIcon={(node) =>
          node.schema?.format === 'file' ? <span data-testid="file-badge-icon" /> : undefined
        }
      />
    );
    expect(screen.getByTestId('file-badge-icon')).toBeInTheDocument();
  });

  it('edits containers as JSON', async () => {
    const onValueChange = vi.fn();
    render(
      <NodeIOView
        schema={SCHEMA}
        value={{ responseBody: { currency: 'USD' } }}
        onValueChange={onValueChange}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Edit responseBody as JSON' }));
    const textarea = screen.getByRole('textbox', {
      name: 'Edit JSON of responseBody',
    });
    fireEvent.change(textarea, {
      target: { value: '{"currency": "EUR", "total": 10}' },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
    const [next] = onValueChange.mock.calls[0] as [JsonValue];
    expect(next).toEqual({ responseBody: { currency: 'EUR', total: 10 } });
  });

  it('rejects invalid JSON in the container editor', async () => {
    const onValueChange = vi.fn();
    render(
      <NodeIOView schema={SCHEMA} value={{ responseBody: {} }} onValueChange={onValueChange} />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Edit responseBody as JSON' }));
    const textarea = screen.getByRole('textbox', {
      name: 'Edit JSON of responseBody',
    });
    fireEvent.change(textarea, { target: { value: '{not json' } });
    await userEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(textarea).toHaveAttribute('aria-invalid', 'true');
  });

  it('renders a custom value cell through renderValue', async () => {
    const onValueChange = vi.fn();
    render(
      <NodeIOView
        schema={{
          type: 'object',
          properties: {
            doc: { type: 'object', format: 'file', properties: {} },
          },
        }}
        value={{ doc: { FullName: 'a.pdf' } }}
        onValueChange={onValueChange}
        renderValue={(node, ctx) =>
          node.schema?.format === 'file' ? (
            <button type="button" onClick={() => ctx.commit({ FullName: 'b.pdf' })}>
              pick file
            </button>
          ) : undefined
        }
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'pick file' }));
    const [next] = onValueChange.mock.calls[0] as [JsonValue];
    expect(next).toEqual({ doc: { FullName: 'b.pdf' } });
  });

  it('shows no editing affordances when readOnly', () => {
    render(<NodeIOView schema={SCHEMA} value={VALUE} readOnly onValueChange={vi.fn()} />);
    expect(
      screen.queryByRole('button', { name: 'Edit value of statusCode' })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit value of cached' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Edit responseBody as JSON' })
    ).not.toBeInTheDocument();
  });

  it('renders a serialized JSON fallback in the JSON tab', async () => {
    render(<NodeIOView schema={SCHEMA} value={{ statusCode: 200 }} />);
    await userEvent.click(screen.getByRole('tab', { name: 'JSON' }));
    expect(screen.getByText(/"statusCode": 200/)).toBeInTheDocument();
    // Radix's tabindex="0" is dropped, so the browser decides whether the panel is a stop.
    expect(screen.getByRole('tabpanel')).not.toHaveAttribute('tabindex');
  });

  it('hides the filter control unless filters are provided', () => {
    render(<NodeIOView schema={SCHEMA} value={VALUE} />);
    expect(screen.queryByRole('button', { name: /Filter/ })).not.toBeInTheDocument();
  });

  it('passes showFilterLabel to the toolbar', () => {
    render(
      <NodeIOView schema={SCHEMA} value={VALUE} filters={UNSET_FILTERS} showFilterLabel={false} />
    );

    expect(screen.getByText('Filter')).toHaveClass('hidden');
  });

  it('applies a consumer-provided filter', async () => {
    render(<NodeIOView schema={SCHEMA} value={VALUE} filters={UNSET_FILTERS} />);
    await userEvent.click(screen.getByRole('button', { name: /Filter/ }));
    await userEvent.click(screen.getByRole('menuitemradio', { name: /Unset fields/ }));
    expect(screen.queryByText('statusCode')).not.toBeInTheDocument();
    // errorMessage is declared by the schema but absent from the value.
    expect(screen.getByText('errorMessage')).toBeInTheDocument();
  });

  it('mounts filtered by activeFilterId and reports the user clearing it', async () => {
    const onFilterChange = vi.fn();
    render(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        filters={UNSET_FILTERS}
        activeFilterId="unset"
        onFilterChange={onFilterChange}
      />
    );
    expect(screen.queryByText('statusCode')).not.toBeInTheDocument();
    expect(screen.getByText('errorMessage')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Filter: Unset fields' }));
    expect(screen.getByRole('menuitemradio', { name: /Unset fields/ })).toBeChecked();
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'All' }));
    expect(onFilterChange).toHaveBeenCalledWith(null);
  });

  it("keeps the host's filter until it changes activeFilterId", async () => {
    const onFilterChange = vi.fn();
    const { rerender } = render(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        filters={UNSET_FILTERS}
        activeFilterId={null}
        onFilterChange={onFilterChange}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: /Filter/ }));
    await userEvent.click(screen.getByRole('menuitemradio', { name: /Unset fields/ }));
    expect(onFilterChange).toHaveBeenCalledWith('unset');
    // The host didn't take the change, so the tree stays unfiltered.
    expect(screen.getByText('statusCode')).toBeInTheDocument();

    rerender(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        filters={UNSET_FILTERS}
        activeFilterId="unset"
        onFilterChange={onFilterChange}
      />
    );
    expect(screen.queryByText('statusCode')).not.toBeInTheDocument();
  });

  it('treats an unknown activeFilterId as no filter', async () => {
    render(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        filters={UNSET_FILTERS}
        activeFilterId="missing"
        onFilterChange={() => {}}
      />
    );
    expect(screen.getByText('statusCode')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Filter' }));
    expect(screen.getByRole('menuitemradio', { name: 'All' })).toBeChecked();
  });

  it('reports filter changes while tracking the filter itself', async () => {
    const onFilterChange = vi.fn();
    render(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        filters={UNSET_FILTERS}
        onFilterChange={onFilterChange}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: /Filter/ }));
    await userEvent.click(screen.getByRole('menuitemradio', { name: /Unset fields/ }));
    expect(onFilterChange).toHaveBeenCalledWith('unset');
    expect(screen.queryByText('statusCode')).not.toBeInTheDocument();
  });

  it('searches keys and values', async () => {
    render(<NodeIOView schema={SCHEMA} value={VALUE} />);
    await userEvent.click(screen.getByRole('button', { name: 'Search fields and values' }));
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Search fields and values...' }),
      'currency'
    );
    expect(screen.getByText('currency')).toBeInTheDocument();
    expect(screen.queryByText('statusCode')).not.toBeInTheDocument();
  });

  it('renders decoration label and sublabel while keeping the raw key for paths', () => {
    render(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        decorateNode={(node) =>
          node.path === 'responseBody'
            ? {
                label: 'Response Body',
                sublabel: 'responseBody',
              }
            : undefined
        }
      />
    );
    const keyButton = screen.getByRole('button', {
      name: 'Copy path for responseBody',
    });
    expect(keyButton).toHaveTextContent('Response Body');
    expect(screen.getByText('responseBody')).toBeInTheDocument();
  });

  it('matches decoration labels and sublabels in search', async () => {
    render(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        decorateNode={(node) =>
          node.path === 'responseBody' ? { label: 'Http Response' } : undefined
        }
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Search fields and values' }));
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Search fields and values...' }),
      'Http Resp'
    );
    expect(screen.getByText('Http Response')).toBeInTheDocument();
    expect(screen.queryByText('statusCode')).not.toBeInTheDocument();
  });

  it('overrides the type badge icon and color through decoration.badge', () => {
    render(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        deriveTypeIcon={() => <svg data-testid="derived-icon" />}
        decorateNode={(node) =>
          node.path === 'responseBody'
            ? {
                badge: {
                  icon: <svg data-testid="badge-icon" />,
                  className: 'text-info',
                },
              }
            : undefined
        }
      />
    );
    // decoration.badge.icon wins over deriveTypeIcon for the decorated row only.
    const badgeIcon = screen.getByTestId('badge-icon');
    expect(badgeIcon.parentElement).toHaveClass('text-info');
    expect(screen.getAllByTestId('derived-icon').length).toBeGreaterThan(0);
  });

  it('renders icon-only decoration chips with an accessible tooltip', () => {
    render(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        decorateNode={(node) =>
          node.path === 'statusCode'
            ? {
                chip: {
                  icon: <svg data-testid="chip-icon" />,
                  tooltip: 'Node output is mocked',
                },
              }
            : undefined
        }
      />
    );
    expect(screen.getByTestId('chip-icon')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Node output is mocked' })).toBeInTheDocument();
  });

  it('works without a schema: value-driven tree', () => {
    render(<NodeIOView value={{ anything: 1 }} />);
    expect(screen.getByText('anything')).toBeInTheDocument();
  });

  it('marks schema-required keys with a required indicator', () => {
    render(
      <NodeIOView
        schema={{
          type: 'object',
          required: ['statusCode'],
          properties: {
            statusCode: { type: 'integer' },
            cached: { type: 'boolean' },
          },
        }}
        value={{ statusCode: 200, cached: false }}
      />
    );
    expect(screen.getByText('required')).toBeInTheDocument();
  });

  it('prefixes paths with basePath in copied paths', async () => {
    const onCopy = vi.fn();
    render(<NodeIOView schema={SCHEMA} value={VALUE} basePath="httpRequest1" onCopy={onCopy} />);
    await userEvent.click(
      screen.getByRole('button', {
        name: 'Copy path for httpRequest1.statusCode',
      })
    );
    expect(onCopy).toHaveBeenCalledWith({
      kind: 'path',
      path: 'httpRequest1.statusCode',
      text: 'httpRequest1.statusCode',
    });
  });

  it('edits values at their real position regardless of basePath', async () => {
    const onValueChange = vi.fn();
    render(
      <NodeIOView
        schema={SCHEMA}
        value={{ statusCode: 200 }}
        basePath="httpRequest1"
        onValueChange={onValueChange}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Edit value of statusCode' }));
    const input = screen.getByRole('textbox', {
      name: 'Edit value of statusCode',
    });
    fireEvent.change(input, { target: { value: '500' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    const [next, change] = onValueChange.mock.calls[0] as [JsonValue, JsonTreeChange];
    expect(next).toEqual({ statusCode: 500 });
    expect(change.path).toBe('httpRequest1.statusCode');
    expect(change.segments).toEqual(['statusCode']);
  });

  it('removes a value through the renderValue clear context', async () => {
    const onValueChange = vi.fn();
    render(
      <NodeIOView
        schema={{
          type: 'object',
          properties: {
            doc: { type: 'object', format: 'file', properties: {} },
          },
        }}
        value={{ doc: { FullName: 'a.pdf' }, other: 1 }}
        onValueChange={onValueChange}
        renderValue={(node, ctx) =>
          node.schema?.format === 'file' ? (
            <button type="button" onClick={() => ctx.clear()}>
              remove file
            </button>
          ) : undefined
        }
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'remove file' }));
    const [next, change] = onValueChange.mock.calls[0] as [JsonValue, JsonTreeChange];
    expect(next).toEqual({ other: 1 });
    expect(change.value).toBeUndefined();
    expect(change.previous).toEqual({ FullName: 'a.pdf' });
  });

  it('renders extra tabs and switches to their content', async () => {
    const onTabChange = vi.fn();
    render(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        onTabChange={onTabChange}
        extraTabs={[
          {
            id: 'results',
            label: 'Results',
            content: <div>custom results view</div>,
          },
        ]}
      />
    );
    // With extra tabs present the switcher collapses from pills to a dropdown.
    await userEvent.click(screen.getByRole('button', { name: /View:/ }));
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Results' }));
    expect(screen.getByText('custom results view')).toBeInTheDocument();
    expect(onTabChange).toHaveBeenCalledWith('results');
  });

  it('truncates a long tab label in the dropdown, keeping it whole in the accessible name', () => {
    const label = 'A very long translated results label';
    render(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        defaultTab="results"
        extraTabs={[{ id: 'results', label, content: <div /> }]}
      />
    );
    expect(screen.getByRole('button', { name: `View: ${label}` })).toBeInTheDocument();
    expect(screen.getByText(label)).toHaveClass('truncate');
  });

  it('opens on defaultTab and falls back to Schema when the tab disappears', async () => {
    const { rerender } = render(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        defaultTab="results"
        extraTabs={[
          {
            id: 'results',
            label: 'Results',
            content: <div>custom results view</div>,
          },
        ]}
      />
    );
    expect(screen.getByText('custom results view')).toBeInTheDocument();
    // The node type changed and no longer resolves the custom tab.
    rerender(<NodeIOView schema={SCHEMA} value={VALUE} defaultTab="results" />);
    expect(screen.getByRole('tab', { name: 'Schema' })).toHaveAttribute('aria-selected', 'true');
  });

  it('renders content between the tab strip and the tab body', () => {
    render(<NodeIOView schema={SCHEMA} value={VALUE} beforeContent={<div>instruction box</div>} />);
    const before = screen.getByText('instruction box');
    const follows = (a: Node, b: Node) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(follows(screen.getByRole('tab', { name: 'Schema' }), before)).toBe(true);
    expect(follows(before, screen.getByText('statusCode'))).toBe(true);
  });

  it('wraps rows with a custom rowWrapper', () => {
    render(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        rowWrapper={({ node, className, style, children }) => (
          <div data-testid={`row-${node.path}`} className={className} style={style}>
            {children}
          </div>
        )}
      />
    );
    expect(screen.getByTestId('row-statusCode')).toBeInTheDocument();
    // The wrapper carries the row layout class so it IS the row element.
    expect(screen.getByTestId('row-statusCode').className).toContain('group');
  });

  it('shows the consumer-provided empty message when there are no fields', () => {
    render(<NodeIOView value={{}} emptyMessage="Nothing captured yet." />);
    expect(screen.getByText('Nothing captured yet.')).toBeInTheDocument();
  });

  it('wraps copied paths through pathForCopy', async () => {
    const onCopy = vi.fn();
    render(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        onCopy={onCopy}
        pathForCopy={(path) => `{{${path}}}`}
      />
    );
    // The copy affordance surfaces the wrapped path (what actually gets copied),
    // not the raw tree path.
    await userEvent.click(screen.getByRole('button', { name: 'Copy path for {{statusCode}}' }));
    expect(onCopy).toHaveBeenCalledWith({
      kind: 'path',
      path: 'statusCode',
      text: '{{statusCode}}',
    });
  });

  it('passes the path segments to pathForCopy', () => {
    const pathForCopy = vi.fn((path: string) => path);
    render(<NodeIOView schema={SCHEMA} value={VALUE} pathForCopy={pathForCopy} />);
    expect(pathForCopy).toHaveBeenCalledWith('responseBody.currency', ['responseBody', 'currency']);
  });

  it('renders custom row actions alongside the defaults via ctx.defaultActions', async () => {
    const onSelect = vi.fn();
    render(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        onValueChange={vi.fn()}
        nodeActions={(node, { defaultActions }) =>
          node.path === 'statusCode'
            ? [
                {
                  id: 'star',
                  icon: <svg data-testid="star-icon" />,
                  label: `Star ${node.key}`,
                  onSelect,
                },
                ...defaultActions,
              ]
            : undefined
        }
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Star statusCode' }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ path: 'statusCode' }));
    // The built-in copy-value survives because the resolver spread defaultActions.
    expect(screen.getByRole('button', { name: 'Copy value of statusCode' })).toBeInTheDocument();
  });

  it('keeps the default actions on rows the resolver returns undefined for', () => {
    render(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        onValueChange={vi.fn()}
        nodeActions={() => undefined}
      />
    );
    // undefined everywhere == the pre-nodeActions behavior.
    expect(screen.getByRole('button', { name: 'Copy value of statusCode' })).toBeInTheDocument();
  });

  it('omits all row actions for a node when the resolver returns an empty list', () => {
    render(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        onValueChange={vi.fn()}
        nodeActions={(node) => (node.path === 'statusCode' ? [] : undefined)}
      />
    );
    expect(
      screen.queryByRole('button', { name: 'Copy value of statusCode' })
    ).not.toBeInTheDocument();
    // Sibling rows still carry their defaults.
    expect(screen.getByRole('button', { name: 'Copy value of cached' })).toBeInTheDocument();
  });

  it('commits a value through a custom action context', async () => {
    const onValueChange = vi.fn();
    render(
      <NodeIOView
        schema={SCHEMA}
        value={{ statusCode: 200 }}
        onValueChange={onValueChange}
        nodeActions={(node, ctx) =>
          node.path === 'statusCode'
            ? [
                {
                  id: 'set',
                  icon: <svg />,
                  label: 'Set 500',
                  onSelect: () => ctx.commit(500),
                },
              ]
            : undefined
        }
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Set 500' }));
    const [next] = onValueChange.mock.calls[0] as [JsonValue];
    expect(next).toEqual({ statusCode: 500 });
  });

  it('previews an array item shape from the schema when there is no value', () => {
    render(
      <NodeIOView
        schema={{
          type: 'object',
          properties: {
            rows: {
              type: 'array',
              items: {
                type: 'object',
                properties: { name: { type: 'string' }, count: { type: 'integer' } },
              },
            },
          },
        }}
        onValueChange={vi.fn()}
      />
    );
    // The array's item shape is visible even with no value: one "item" preview
    // row expanding to the declared fields.
    expect(screen.getByText('rows')).toBeInTheDocument();
    expect(screen.getByText('item')).toBeInTheDocument();
    expect(screen.getByText('name')).toBeInTheDocument();
    expect(screen.getByText('count')).toBeInTheDocument();
    // With no value there are no items yet, so the array shows no count.
    expect(screen.queryByText(/^Items:/)).toBeNull();
  });

  it('leaves the preview item read-only in an editable tree', () => {
    render(
      <NodeIOView
        schema={{
          type: 'object',
          properties: {
            rows: {
              type: 'array',
              items: { type: 'object', properties: { name: { type: 'string' } } },
            },
          },
        }}
        onValueChange={vi.fn()}
      />
    );
    // A preview field illustrates the shape; it is not settable like a real
    // unset key, so it exposes no edit control (the field is still surfaced).
    expect(screen.getByText('name')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit value of name' })).not.toBeInTheDocument();
  });

  it('previews the item shape for a present-but-empty array', () => {
    render(
      <NodeIOView
        schema={{
          type: 'object',
          properties: { tags: { type: 'array', items: { type: 'string' } } },
        }}
        value={{ tags: [] }}
        onValueChange={vi.fn()}
      />
    );
    expect(screen.getByText('item')).toBeInTheDocument();
    expect(screen.getByText('Items: 0')).toBeInTheDocument();
  });

  it('previews the item shape even when the tree is read-only', () => {
    render(
      <NodeIOView
        schema={{
          type: 'object',
          properties: { tags: { type: 'array', items: { type: 'string' } } },
        }}
        readOnly
      />
    );
    // Unlike a plain unset key (hidden when read-only), the preview always
    // surfaces so the shape is discoverable.
    expect(screen.getByText('item')).toBeInTheDocument();
  });

  it('shows real items instead of a preview once the array has a value', () => {
    render(
      <NodeIOView
        schema={{
          type: 'object',
          properties: { tags: { type: 'array', items: { type: 'string' } } },
        }}
        value={{ tags: ['a', 'b'] }}
      />
    );
    expect(screen.queryByText('item')).not.toBeInTheDocument();
    expect(screen.getByText('Items: 2')).toBeInTheDocument();
  });

  it('collapses row actions beyond the inline cap into an overflow menu', async () => {
    const mk = (n: number) => ({
      id: `a${n}`,
      icon: <svg />,
      label: `Action ${n}`,
      onSelect: vi.fn(),
    });
    render(
      <NodeIOView
        schema={SCHEMA}
        value={VALUE}
        nodeActions={(node) => (node.path === 'statusCode' ? [mk(1), mk(2), mk(3), mk(4)] : [])}
      />
    );
    // Cap is 3: all four actions move under one "More actions" menu.
    expect(screen.queryByRole('button', { name: 'Action 1' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Action 4' })).not.toBeInTheDocument();
    const moreActions = screen.getByRole('button', { name: 'More actions' });
    await userEvent.click(moreActions);
    expect(moreActions).toHaveClass('opacity-100');
    expect(screen.getByRole('menuitem', { name: 'Action 1' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Action 4' })).toBeInTheDocument();
  });

  it('pads itself by the host panel inset only when asked', () => {
    const { container, rerender } = render(<NodeIOView value={{ a: 1 }} />);
    expect(container.firstElementChild).not.toHaveClass('p-(--mf-content-inset,1rem)');

    rerender(<NodeIOView value={{ a: 1 }} inset />);
    expect(container.firstElementChild).toHaveClass('p-(--mf-content-inset,1rem)');
  });

  it('keeps the toolbar trailing slot after the tree controls', () => {
    render(<NodeIOView value={{ a: { b: 1 } }} toolbarTrailing={<span>Live</span>} />);

    const live = screen.getByText('Live');
    expect(live.parentElement?.lastElementChild).toBe(live);
    expect(screen.getByRole('button', { name: 'Collapse all' })).toBeInTheDocument();
  });
});
