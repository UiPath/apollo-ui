import { fireEvent, render, screen, within } from '@testing-library/react';
import { axe } from 'jest-axe';
import { describe, expect, it, vi } from 'vitest';
import { expectArbitrary } from '../../../test/density';
import { flushDndFrame, layoutRowsVertically } from './__fixtures__/dnd-geometry';
import {
  BYO_GUARDRAIL,
  CUSTOM_GUARDRAIL,
  DEFINITIONS,
  GUARDRAILS,
  PII_GUARDRAIL,
} from './__fixtures__/guardrail-list.fixtures';
import { GuardrailStatusBanner } from './components/guardrail-status-banner';
import { GuardrailList, type GuardrailListProps } from './guardrail-list';

function renderList(props: Partial<GuardrailListProps> = {}) {
  return render(<GuardrailList guardrails={GUARDRAILS} definitions={DEFINITIONS} {...props} />);
}

const reorderHandle = (name: string) =>
  screen.getByRole('button', { name: `Reorder guardrail ${name}` });

describe('GuardrailList', () => {
  it('renders every row it is given, in order', () => {
    renderList();

    const rows = screen.getAllByText(/PII detection 1|Noma prompt shield|Blocked words/);
    expect(rows.map((row) => row.textContent)).toEqual([
      'PII detection 1',
      'Noma prompt shield',
      'Blocked words',
    ]);
  });

  it('renders a row whose definition never arrived', () => {
    renderList({ definitions: [] });

    expect(screen.getByText('Noma prompt shield')).toBeInTheDocument();
  });

  describe('header', () => {
    it('renders the title and the add affordance', () => {
      const onAdd = vi.fn();
      renderList({ onAdd });

      expect(screen.getByText('Guardrails')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Add' }));
      expect(onAdd).toHaveBeenCalledTimes(1);
    });

    it('omits the add button when the host wired no intent', () => {
      renderList();

      expect(screen.queryByRole('button', { name: 'Add' })).not.toBeInTheDocument();
    });

    it('disables the add button while read-only', () => {
      renderList({ onAdd: vi.fn(), disabled: true });

      expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();
    });

    it('lets a slot replace the add button', () => {
      renderList({ onAdd: vi.fn(), addSlot: <span>Requires entitlement</span> });

      expect(screen.getByText('Requires entitlement')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Add' })).not.toBeInTheDocument();
    });

    it('can be hidden for hosts that own the section chrome', () => {
      renderList({ hideHeader: true, onAdd: vi.fn() });

      expect(screen.queryByText('Guardrails')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Add' })).not.toBeInTheDocument();
    });
  });

  describe('chrome', () => {
    it('renders a card by default and drops it when unstyled', () => {
      const { container, unmount } = renderList();
      expect(container.querySelector('[data-slot="guardrail-list"]')).toHaveClass('border');
      unmount();

      const { container: bare } = renderList({ unstyled: true });
      expect(bare.querySelector('[data-slot="guardrail-list"]')).not.toHaveClass('border');
    });

    it('renders the status banner above the rows', () => {
      renderList({
        statusBanner: <GuardrailStatusBanner tone="error" message="Failed to load validators" />,
      });

      expect(screen.getByRole('alert')).toHaveTextContent('Failed to load validators');
    });

    it('renders the footer below the rows', () => {
      renderList({ footer: <button type="button">Add another guardrail</button> });

      expect(screen.getByRole('button', { name: 'Add another guardrail' })).toBeInTheDocument();
    });
  });

  describe('empty state', () => {
    it('explains itself by default', () => {
      renderList({ guardrails: [] });

      expect(screen.getByText('No guardrails configured')).toBeInTheDocument();
    });

    it('renders nothing when the host passes null', () => {
      renderList({ guardrails: [], emptyState: null });

      expect(screen.queryByText('No guardrails configured')).not.toBeInTheDocument();
    });

    it('renders a host-supplied replacement', () => {
      renderList({ guardrails: [], emptyState: <span>Nothing here yet</span> });

      expect(screen.getByText('Nothing here yet')).toBeInTheDocument();
      expect(screen.queryByText('No guardrails configured')).not.toBeInTheDocument();
    });
  });

  describe('rows', () => {
    it('identifies rows by id, and by name when the host has no ids', () => {
      const { container, unmount } = renderList();
      expect(
        Array.from(container.querySelectorAll('[data-guardrail-id]')).map((row) =>
          row.getAttribute('data-guardrail-id')
        )
      ).toEqual(['g1', 'g2', 'g3']);
      unmount();

      const { container: byName } = renderList({
        guardrails: [{ name: 'PII detection 1' }],
      });
      expect(byName.querySelector('[data-guardrail-id]')).toHaveAttribute(
        'data-guardrail-id',
        'PII detection 1'
      );
    });

    it('lets the host override row identity', () => {
      const { container } = renderList({ getItemId: (item) => `custom-${item.name}` });

      expect(container.querySelector('[data-guardrail-id]')).toHaveAttribute(
        'data-guardrail-id',
        'custom-PII detection 1'
      );
    });

    it('tags governance-administered rows when the chips are on', () => {
      renderList({
        statusChips: true,
        getItemAdministration: (item) => (item.id === 'g2' ? 'governance' : 'local'),
      });

      expect(screen.getAllByText('Governance managed')).toHaveLength(1);
    });

    it('names the AI Trust Layer policy on rows it disabled', () => {
      const { container } = renderList({
        policyName: 'Enterprise',
        definitions: [
          { validator: 'pii_detection', status: 'Disabled', disabledReason: 'Policy' },
          ...DEFINITIONS.slice(1),
        ],
      });

      expect(screen.getByText(/Disabled by AI Trust Layer policy:/)).toHaveTextContent(
        'policy: Enterprise. This guardrail is skipped'
      );
      // A prop the row consumes, not an attribute it forwards to the DOM.
      expect(container.querySelector('[policyname], [policyName]')).toBeNull();
    });

    it('forwards the row intents', () => {
      const onEdit = vi.fn();
      const onRemove = vi.fn();
      renderList({ onEdit, onRemove });

      // Addressed by name rather than by index, which is what naming each row's actions buys.
      fireEvent.click(screen.getByRole('button', { name: 'Edit PII detection 1' }));
      fireEvent.click(screen.getByRole('button', { name: 'Remove Noma prompt shield' }));

      expect(onEdit).toHaveBeenCalledWith(PII_GUARDRAIL);
      expect(onRemove).toHaveBeenCalledWith(BYO_GUARDRAIL);
    });
  });

  describe('reorder', () => {
    it('mounts no drag affordance without an onReorder intent', () => {
      renderList();

      expect(screen.queryByRole('button', { name: /^Reorder guardrail/ })).not.toBeInTheDocument();
    });

    it('mounts no drag affordance for a single row', () => {
      renderList({ guardrails: [PII_GUARDRAIL], onReorder: vi.fn() });

      expect(screen.queryByRole('button', { name: /^Reorder guardrail/ })).not.toBeInTheDocument();
    });

    it('mounts no DndContext at all while reorder is off', () => {
      const { rerender } = renderList({ onReorder: vi.fn(), reorderDisabled: true });

      // `DndContext` announces drags through a live region it renders itself, so its absence
      // is the observable half of "no drag machinery mounts". The other half is structural:
      // the sensors are hooks, and they live in `SortableRows` next to the context rather
      // than in `GuardrailList`, so they do not run for a non-reorderable list either.
      expect(document.querySelector('[id^="DndLiveRegion"]')).toBeNull();

      rerender(
        <GuardrailList guardrails={GUARDRAILS} definitions={DEFINITIONS} onReorder={vi.fn()} />
      );

      expect(document.querySelector('[id^="DndLiveRegion"]')).not.toBeNull();
    });

    it('follows `disabled` by default', () => {
      renderList({ onReorder: vi.fn(), disabled: true });

      expect(screen.queryByRole('button', { name: /^Reorder guardrail/ })).not.toBeInTheDocument();
    });

    it('stays reorderable in a read-only list when the host asks', () => {
      renderList({ onReorder: vi.fn(), disabled: true, reorderDisabled: false });

      expect(reorderHandle('PII detection 1')).toBeInTheDocument();
    });

    it('names each handle after its row, and keeps it keyboard reachable', () => {
      renderList({ onReorder: vi.fn() });

      const handle = reorderHandle('Noma prompt shield');
      expect(handle.tagName).toBe('BUTTON');
      expect(handle).not.toHaveAttribute('aria-hidden');
    });

    it('keeps the handle inside the row it belongs to', () => {
      renderList({ onReorder: vi.fn() });

      // The row paints a hover tint with 4px of padding, which is exactly the reach of the
      // handle's `ring-offset-2` focus ring, so a negative margin here puts the handle's hover
      // surface and its ring outside the tinted box. Pinned as a class because happy-dom has
      // no layout to measure.
      expect(reorderHandle('PII detection 1').className).not.toMatch(/-m[lxs]?-/);
    });

    it('reports the reordered rows and the move after a keyboard drag', async () => {
      const onReorder = vi.fn();
      const { container } = renderList({ onReorder });
      layoutRowsVertically(container);

      const handle = reorderHandle('PII detection 1');
      fireEvent.keyDown(handle, { key: ' ', code: 'Space' });
      await flushDndFrame();
      fireEvent.keyDown(handle, { key: 'ArrowDown', code: 'ArrowDown' });
      await flushDndFrame();
      fireEvent.keyDown(handle, { key: ' ', code: 'Space' });

      expect(onReorder).toHaveBeenCalledWith([BYO_GUARDRAIL, PII_GUARDRAIL, CUSTOM_GUARDRAIL], {
        from: 0,
        to: 1,
        id: 'g1',
      });
    });

    it('reports nothing when a drag is cancelled', async () => {
      const onReorder = vi.fn();
      const { container } = renderList({ onReorder });
      layoutRowsVertically(container);

      const handle = reorderHandle('PII detection 1');
      fireEvent.keyDown(handle, { key: ' ', code: 'Space' });
      await flushDndFrame();
      fireEvent.keyDown(handle, { key: 'ArrowDown', code: 'ArrowDown' });
      await flushDndFrame();
      fireEvent.keyDown(handle, { key: 'Escape', code: 'Escape' });

      expect(onReorder).not.toHaveBeenCalled();
    });

    it('reports nothing when a row is dropped where it started', async () => {
      const onReorder = vi.fn();
      const { container } = renderList({ onReorder });
      layoutRowsVertically(container);

      const handle = reorderHandle('PII detection 1');
      fireEvent.keyDown(handle, { key: ' ', code: 'Space' });
      await flushDndFrame();
      fireEvent.keyDown(handle, { key: ' ', code: 'Space' });

      expect(onReorder).not.toHaveBeenCalled();
    });
  });

  it('has no accessibility violations', async () => {
    const { container } = renderList({
      onAdd: vi.fn(),
      onEdit: vi.fn(),
      onRemove: vi.fn(),
      onReorder: vi.fn(),
      statusChips: true,
      previewChip: true,
      byoChip: true,
    });

    expect(await axe(container)).toHaveNoViolations();
  });

  it('hands byoChip to the rows, so only the BYO one is badged', () => {
    renderList({ byoChip: true });

    // GUARDRAILS is one UiPath validator, one BYO, one custom: exactly one chip.
    expect(screen.getAllByText('BYO')).toHaveLength(1);
    expect(
      screen.getByText('Noma prompt shield').closest('[data-slot="guardrail-list-row"]')
    ).toHaveTextContent('BYO');
  });

  it('has no accessibility violations while empty and read-only', async () => {
    const { container } = renderList({ guardrails: [], disabled: true, onAdd: vi.fn() });

    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('GuardrailList read-only details rows', () => {
  const rowOf = (name: string) =>
    screen.getByText(name).closest('[data-slot="guardrail-list-row"]') as HTMLElement;

  it('opens details from the whole row, chevron included, by click and by keyboard', () => {
    const onSelect = vi.fn();
    renderList({ onSelect });

    const row = screen.getByRole('button', { name: /View details for PII detection 1/ });
    fireEvent.click(row);
    expect(onSelect).toHaveBeenCalledWith(PII_GUARDRAIL);

    fireEvent.keyDown(row, { key: 'Enter' });
    fireEvent.keyDown(row, { key: ' ' });
    expect(onSelect).toHaveBeenCalledTimes(3);

    const chevron = rowOf('PII detection 1').querySelector('svg.lucide-chevron-right');
    expect(chevron).not.toBeNull();
    fireEvent.click(chevron as Element);
    expect(onSelect).toHaveBeenCalledTimes(4);
  });

  it('names a row by its own text, so the host additions are announced', () => {
    renderList({
      onSelect: vi.fn(),
      renderNameChips: () => <span>Tool guardrail</span>,
      renderRowNote: () => 'Tools not enabled: Create File',
    });

    expect(
      screen.getByRole('button', {
        name: /View details for PII detection 1.*Tool guardrail.*Tools not enabled: Create File/,
      })
    ).toBeInTheDocument();
  });

  it('keeps details available while read-only, with no edit or remove', () => {
    const onSelect = vi.fn();
    renderList({ onSelect, disabled: true });

    fireEvent.click(screen.getByRole('button', { name: /View details for Blocked words/ }));

    expect(onSelect).toHaveBeenCalledWith(CUSTOM_GUARDRAIL);
    expect(screen.queryByRole('button', { name: /^Edit / })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Remove / })).not.toBeInTheDocument();
  });

  it('takes the body over from rowActivatesEdit, the edit button staying beside it', () => {
    const onSelect = vi.fn();
    const onEdit = vi.fn();
    renderList({ onSelect, onEdit, rowActivatesEdit: true });

    fireEvent.click(screen.getByRole('button', { name: /View details for PII detection 1/ }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onEdit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Edit PII detection 1' }));
    expect(onEdit).toHaveBeenCalledWith(PII_GUARDRAIL);
  });

  it('adds the host chips after the name', () => {
    renderList({
      renderNameChips: (item) =>
        item.$guardrailType === 'custom' ? <span>Tool guardrail</span> : null,
    });

    expect(rowOf('Blocked words')).toHaveTextContent('Tool guardrail');
    expect(screen.getAllByText('Tool guardrail')).toHaveLength(1);
  });

  it('replaces the action badge and scopes with one summary line', () => {
    renderList({
      formatAction: () => 'Block',
      formatSummary: (item) =>
        item.name === 'PII detection 1'
          ? ['Scope: LLM calls', 'Detection: Text', 'Action: Log']
          : null,
    });

    const summary = rowOf('PII detection 1').querySelector(
      '[data-slot="guardrail-list-row-summary"]'
    );
    expect(summary).toHaveTextContent('Scope: LLM calls | Detection: Text | Action: Log');
    expect(within(rowOf('PII detection 1')).queryByText('Block')).not.toBeInTheDocument();
    // `null` keeps the badge and scopes on that row.
    expect(within(rowOf('Blocked words')).getByText('Block')).toBeInTheDocument();
  });

  it('adds a note line and fades the rows the host asks for', () => {
    renderList({
      renderRowNote: (item) =>
        item.$guardrailType === 'custom' ? 'Tools not enabled: Create File' : null,
      isItemMuted: (item) => item.$guardrailType === 'custom',
    });

    expect(rowOf('Blocked words')).toHaveTextContent('Tools not enabled: Create File');
    expect(rowOf('Blocked words')).toHaveClass('opacity-60');
    expect(rowOf('PII detection 1')).not.toHaveClass('opacity-60');
    expect(screen.getAllByText('Tools not enabled: Create File')).toHaveLength(1);
  });

  it('changes nothing when none of these props is passed', () => {
    renderList({ onEdit: vi.fn(), rowActivatesEdit: true });

    expect(screen.queryByRole('button', { name: /View details/ })).not.toBeInTheDocument();
    // As before: the row body and its edit button both open the editor.
    expect(screen.getAllByRole('button', { name: 'Edit PII detection 1' })).toHaveLength(2);
    expect(document.querySelector('[data-slot="guardrail-list-row-summary"]')).toBeNull();
    expect(document.querySelector('[data-slot="guardrail-list-row-note"]')).toBeNull();
    expect(document.querySelector('.opacity-60')).toBeNull();
  });

  it('has no accessibility violations', async () => {
    const { container } = renderList({
      disabled: true,
      onSelect: vi.fn(),
      renderNameChips: () => <span>Tool guardrail</span>,
      formatSummary: () => ['Scope: LLM calls', 'Action: Log'],
      renderRowNote: () => 'Tools not enabled: Create File',
      isItemMuted: (item) => item.$guardrailType === 'custom',
    });

    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('GuardrailList compact density', () => {
  it('makes the header the host header height (8 + 24 + 8 = 40px box)', () => {
    const { container } = render(
      <GuardrailList guardrails={[]} definitions={[]} onAdd={vi.fn()} />
    );
    const header = container.querySelector('[data-slot="guardrail-list"] > div');
    // Without a host: the old 8px. With the host: 2px, so 2 + 24 + 2 = 28px.
    expectArbitrary(header?.className ?? '', 'py', 8, 2);
  });
});
