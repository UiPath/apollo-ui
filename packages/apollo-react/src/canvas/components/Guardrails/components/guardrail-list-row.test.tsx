import { fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { describe, expect, it, vi } from 'vitest';
import {
  BYO_GUARDRAIL,
  CUSTOM_GUARDRAIL,
  DEFINITIONS,
  PII_GUARDRAIL,
} from '../__fixtures__/guardrail-list.fixtures';
import { resolveGuardrailListItemState } from '../guardrail-list-utils';
import { GUARDRAIL_LIST_EN_LABELS } from '../i18n';
import type { GuardrailListItem } from '../list-types';
import { GuardrailListRow, type GuardrailListRowProps } from './guardrail-list-row';

const labels = GUARDRAIL_LIST_EN_LABELS;

function renderRow(
  item: GuardrailListItem = PII_GUARDRAIL,
  props: Partial<GuardrailListRowProps> = {},
  definitions = DEFINITIONS
) {
  return render(
    <GuardrailListRow
      item={item}
      id={item.id ?? item.name}
      index={0}
      state={resolveGuardrailListItemState(item, definitions)}
      labels={labels}
      {...props}
    />
  );
}

/**
 * The row body, addressed structurally. With `rowActivatesEdit` it carries the same accessible
 * name as the inline Edit button, because both are the same intent, so a role+name query would
 * match two elements.
 */
function rowBody(container: HTMLElement): HTMLElement {
  const body = container.querySelector<HTMLElement>(
    '[data-slot="guardrail-list-row"] > div:not([data-slot="guardrail-list-row-actions"])'
  );
  if (body === null) throw new Error('the row rendered no body');
  return body;
}

describe('GuardrailListRow', () => {
  it('renders the name, description, action and scopes', () => {
    renderRow();

    expect(screen.getByText('PII detection 1')).toBeInTheDocument();
    expect(screen.getByText('Scans agent output for personal data.')).toBeInTheDocument();
    expect(screen.getByText('log')).toBeInTheDocument();
    expect(screen.getByText('Agent, Tool')).toBeInTheDocument();
  });

  // Legacy highlights the whole entry, so the hover sits on the row rather than on the body that
  // carries the role when `rowActivatesEdit` is set: the handle and the actions are siblings of
  // it. Ungated, so a read-only row you can still drag or act on highlights too.
  it('tints the whole row on hover, with or without rowActivatesEdit', () => {
    const row = (container: HTMLElement) =>
      container.querySelector('[data-slot="guardrail-list-row"]');

    const plain = renderRow(PII_GUARDRAIL, { onEdit: vi.fn() });
    expect(row(plain.container)).toHaveClass('hover:bg-accent');

    const activatable = renderRow(PII_GUARDRAIL, { onEdit: vi.fn(), rowActivatesEdit: true });
    expect(row(activatable.container)).toHaveClass('hover:bg-accent');
  });

  it('renders the BYO connector as the provider line', () => {
    renderRow(BYO_GUARDRAIL);

    const provider = screen.getByText('Provider: Noma Security');
    // Italic with a title for the truncated text, as both products' legacy rows.
    expect(provider).toHaveClass('italic');
    expect(provider).toHaveAttribute('title', 'Provider: Noma Security');
  });

  it('falls back to the unknown-action label when a row has no action', () => {
    renderRow({ name: 'Legacy guardrail' });

    expect(screen.getByText('Unknown')).toBeInTheDocument();
  });

  it('renders no action or scopes line when both are formatted away', () => {
    renderRow(PII_GUARDRAIL, { formatAction: () => null, formatScopes: () => null });

    expect(screen.queryByText('log')).not.toBeInTheDocument();
    expect(screen.queryByText('Agent, Tool')).not.toBeInTheDocument();
  });

  it('lets the host localize the scopes and the action', () => {
    renderRow(PII_GUARDRAIL, {
      formatScopes: (item) => `Scopes: ${item.selector?.scopes?.length}`,
      formatAction: () => 'Protokollieren',
    });

    expect(screen.getByText('Scopes: 2')).toBeInTheDocument();
    expect(screen.getByText('Protokollieren')).toBeInTheDocument();
  });

  describe('chips', () => {
    it('renders no chips by default', () => {
      renderRow(PII_GUARDRAIL, { statusChips: false, administration: 'governance' });

      expect(screen.queryByText('Governance managed')).not.toBeInTheDocument();
    });

    it('renders the status and administration chips when asked', () => {
      renderRow(BYO_GUARDRAIL, { statusChips: true, administration: 'governance' }, [
        { validator: 'byo', status: 'Unauthorised', byoValidatorName: 'noma_prompt_injection' },
      ]);

      expect(screen.getByText('Unauthorized')).toBeInTheDocument();
      expect(screen.getByText('Governance managed')).toBeInTheDocument();
    });

    it('renders the preview badge only for built-in validators, and only when asked', () => {
      const { unmount } = renderRow(PII_GUARDRAIL, { previewChip: true });
      // Blue, which is the colour both products give this chip today. The label lives in an
      // inner span so it can truncate, so the tone is on its parent.
      expect(
        screen.getByText('Preview').closest('[data-slot="guardrail-status-chip"]')
      ).toHaveClass('bg-info-background');
      unmount();

      renderRow(CUSTOM_GUARDRAIL, { previewChip: true });
      expect(screen.queryByText('Preview')).not.toBeInTheDocument();
    });

    it('drops the preview badge only when the definition says it is out of preview', () => {
      const withPreview = (isPreview: boolean) =>
        DEFINITIONS.map((definition) => ({ ...definition, isPreview }));

      const outOfPreview = renderRow(PII_GUARDRAIL, { previewChip: true }, withPreview(false));
      expect(screen.queryByText('Preview')).not.toBeInTheDocument();
      outOfPreview.unmount();

      const inPreview = renderRow(BYO_GUARDRAIL, { previewChip: true }, withPreview(true));
      expect(screen.getByText('Preview')).toBeInTheDocument();
      inPreview.unmount();

      // No definition resolved yet, as while the catalog loads: the row keeps today's badge.
      renderRow(PII_GUARDRAIL, { previewChip: true }, []);
      expect(screen.getByText('Preview')).toBeInTheDocument();
    });

    it('renders the BYO badge only for BYO rows, and only when asked', () => {
      const { unmount } = renderRow(BYO_GUARDRAIL, { byoChip: true });
      // Green, which is the colour both products give this chip today.
      expect(screen.getByText('BYO').closest('[data-slot="guardrail-status-chip"]')).toHaveClass(
        'bg-success-background'
      );
      unmount();

      // A UiPath validator is not BYO, and neither is a custom guardrail.
      const uipath = renderRow(PII_GUARDRAIL, { byoChip: true });
      expect(screen.queryByText('BYO')).not.toBeInTheDocument();
      uipath.unmount();

      // Opt-in: the row stays bare for a host that does not ask for it.
      renderRow(BYO_GUARDRAIL, {});
      expect(screen.queryByText('BYO')).not.toBeInTheDocument();
    });

    it('puts provenance before lifecycle, since a BYO row is also a built-in validator', () => {
      renderRow(BYO_GUARDRAIL, { byoChip: true, previewChip: true });

      const chips = screen
        .getAllByText(/^(BYO|Preview)$/)
        .map((label) => label.textContent?.trim());
      expect(chips).toEqual(['BYO', 'Preview']);
    });
  });

  describe('BYO notices', () => {
    it('announces a disabled configuration', () => {
      renderRow(BYO_GUARDRAIL, {}, [
        { validator: 'byo', status: 'Disabled', byoValidatorName: 'noma_prompt_injection' },
      ]);

      expect(screen.getByRole('alert')).toHaveTextContent(
        "This guardrail's configuration has been disabled"
      );
    });

    it('announces a configuration that no longer resolves', () => {
      renderRow(BYO_GUARDRAIL, {}, [{ validator: 'pii_detection', status: 'Available' }]);

      expect(screen.getByRole('alert')).toHaveTextContent(
        "This guardrail's configuration is no longer available"
      );
    });

    it('shows neither notice for a healthy row', () => {
      renderRow(BYO_GUARDRAIL);

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('tones the notice with `text-error`, the error-text token', () => {
      renderRow(BYO_GUARDRAIL, {}, [{ validator: 'pii_detection', status: 'Available' }]);

      // Not `text-destructive`: the two resolve differently in several theme blocks, and
      // wind's own `FormFieldError` uses `text-error`.
      const notice = screen.getByRole('alert');
      expect(notice).toHaveClass('text-error');
      expect(notice).not.toHaveClass('text-destructive');
    });
  });

  describe('AI Trust Layer policy notice', () => {
    const POLICY_DISABLED = [
      { validator: 'pii_detection', status: 'Disabled' as const, disabledReason: 'Policy' },
    ];
    const POLICY_COPY = "disabled by your organization's AI Trust Layer policy";

    it('tells a built-in validator the policy switched off is skipped at run time', () => {
      renderRow(PII_GUARDRAIL, {}, POLICY_DISABLED);

      expect(screen.getByText(new RegExp(POLICY_COPY))).toHaveTextContent(
        'is skipped when the agent runs'
      );
    });

    it('is a warning, not an alert: the run goes ahead', () => {
      renderRow(PII_GUARDRAIL, {}, POLICY_DISABLED);

      expect(screen.getByText(new RegExp(POLICY_COPY))).toHaveClass('text-warning');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('takes the host override', () => {
      renderRow(
        PII_GUARDRAIL,
        { labels: { ...labels, policyDisabledNotice: 'Off by policy' } },
        POLICY_DISABLED
      );

      expect(screen.getByText('Off by policy')).toBeInTheDocument();
    });

    it('names the policy, emphasized, when the host passes it', () => {
      const { container } = renderRow(
        PII_GUARDRAIL,
        { policyName: 'Enterprise', onEdit: vi.fn(), rowActivatesEdit: true },
        POLICY_DISABLED
      );

      const notice = screen.getByText(/Disabled by AI Trust Layer policy:/);
      expect(notice).toHaveTextContent(
        'Disabled by AI Trust Layer policy: Enterprise. This guardrail is skipped when the agent runs.'
      );
      expect(notice.querySelector('em')).toHaveTextContent('Enterprise');
      // The description reads the name too: it is part of the notice's text.
      const ids = rowBody(container).getAttribute('aria-describedby')?.split(' ') ?? [];
      expect(document.getElementById(ids[0] ?? '')?.textContent).toContain('policy: Enterprise');
    });

    it('falls back to the generic notice for a blank policy name', () => {
      renderRow(PII_GUARDRAIL, { policyName: '' }, POLICY_DISABLED);

      expect(screen.getByText(new RegExp(POLICY_COPY))).toBeInTheDocument();
    });

    it.each([
      [
        'an unknown reason',
        [{ validator: 'pii_detection', status: 'Disabled' as const, disabledReason: 'Retired' }],
      ],
      ['no reason', [{ validator: 'pii_detection', status: 'Disabled' as const }]],
      ['an available definition', DEFINITIONS],
    ])('shows nothing for %s', (_, definitions) => {
      renderRow(PII_GUARDRAIL, {}, definitions);

      expect(screen.queryByText(new RegExp(POLICY_COPY))).not.toBeInTheDocument();
    });

    it('leaves a BYO row on its own notice even with the policy reason', () => {
      renderRow(BYO_GUARDRAIL, {}, [
        {
          validator: 'byo',
          status: 'Disabled',
          disabledReason: 'Policy',
          byoValidatorName: 'noma_prompt_injection',
        },
      ]);

      expect(screen.getByRole('alert')).toHaveTextContent('has been disabled');
      expect(screen.queryByText(new RegExp(POLICY_COPY))).not.toBeInTheDocument();
    });

    it('describes the activatable body with it', () => {
      const described = { ...PII_GUARDRAIL, description: 'Scans agent output.' };
      const { container } = renderRow(
        described,
        { onEdit: vi.fn(), rowActivatesEdit: true },
        POLICY_DISABLED
      );

      const ids = rowBody(container).getAttribute('aria-describedby')?.split(' ') ?? [];
      const texts = ids.map((id) => document.getElementById(id)?.textContent);
      expect(texts).toEqual([expect.stringContaining(POLICY_COPY), 'Scans agent output.']);
    });

    it('has no axe violations', async () => {
      const { container } = renderRow(
        PII_GUARDRAIL,
        { onEdit: vi.fn(), rowActivatesEdit: true },
        POLICY_DISABLED
      );

      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('unauthorized notice', () => {
    const UNAUTHORIZED = [{ validator: 'pii_detection', status: 'Unauthorised' as const }];
    const UNAUTHORIZED_COPY = /not entitled to use this guardrail/;

    it('warns about a validator the organization is not entitled to', () => {
      renderRow(PII_GUARDRAIL, {}, UNAUTHORIZED);

      expect(screen.getByText(UNAUTHORIZED_COPY)).toHaveClass('text-warning');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('takes the host override', () => {
      renderRow(
        PII_GUARDRAIL,
        { labels: { ...labels, unauthorizedNotice: 'No license' } },
        UNAUTHORIZED
      );

      expect(screen.getByText('No license')).toBeInTheDocument();
    });

    it.each([
      'Available',
      'FeatureDisabled',
      'Disabled',
    ] as const)('shows nothing for a definition that is %s', (status) => {
      renderRow(PII_GUARDRAIL, {}, [{ validator: 'pii_detection', status }]);

      expect(screen.queryByText(UNAUTHORIZED_COPY)).not.toBeInTheDocument();
    });

    it('leaves the rows of other validators alone', () => {
      renderRow(CUSTOM_GUARDRAIL, {}, UNAUTHORIZED);

      expect(screen.queryByText(UNAUTHORIZED_COPY)).not.toBeInTheDocument();
    });

    it('describes the activatable body with it', () => {
      const described = { ...PII_GUARDRAIL, description: 'Scans agent output.' };
      const { container } = renderRow(
        described,
        { onEdit: vi.fn(), rowActivatesEdit: true },
        UNAUTHORIZED
      );

      const ids = rowBody(container).getAttribute('aria-describedby')?.split(' ') ?? [];
      const texts = ids.map((id) => document.getElementById(id)?.textContent);
      expect(texts).toEqual([expect.stringMatching(UNAUTHORIZED_COPY), 'Scans agent output.']);
    });

    it('has no axe violations', async () => {
      const { container } = renderRow(
        PII_GUARDRAIL,
        { onEdit: vi.fn(), rowActivatesEdit: true },
        UNAUTHORIZED
      );

      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('actions', () => {
    it('renders only the actions the host wired up', () => {
      renderRow(PII_GUARDRAIL, { onEdit: vi.fn() });

      expect(screen.getByRole('button', { name: 'Edit PII detection 1' })).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Remove PII detection 1' })
      ).not.toBeInTheDocument();
    });

    it('reports edit and remove intents with the row', () => {
      const onEdit = vi.fn();
      const onRemove = vi.fn();
      renderRow(PII_GUARDRAIL, { onEdit, onRemove });

      fireEvent.click(screen.getByRole('button', { name: 'Edit PII detection 1' }));
      fireEvent.click(screen.getByRole('button', { name: 'Remove PII detection 1' }));

      expect(onEdit).toHaveBeenCalledWith(PII_GUARDRAIL);
      expect(onRemove).toHaveBeenCalledWith(PII_GUARDRAIL);
    });

    it('disables both actions when the list is read-only', () => {
      const onEdit = vi.fn();
      renderRow(PII_GUARDRAIL, { onEdit, onRemove: vi.fn(), disabled: true });

      const edit = screen.getByRole('button', { name: 'Edit PII detection 1' });
      expect(edit).toBeDisabled();
      fireEvent.click(edit);
      expect(onEdit).not.toHaveBeenCalled();
    });

    it('hands the slot the row, its position and the default actions', () => {
      const renderItemActions = vi.fn(() => <button type="button">More options</button>);
      renderRow(PII_GUARDRAIL, { onEdit: vi.fn(), index: 2, renderItemActions });

      expect(screen.getByRole('button', { name: 'More options' })).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Edit PII detection 1' })
      ).not.toBeInTheDocument();
      expect(renderItemActions).toHaveBeenCalledWith(
        expect.objectContaining({ item: PII_GUARDRAIL, id: 'g1', index: 2, disabled: false })
      );
    });

    it('lets a slot render the default actions alongside its own', () => {
      renderRow(PII_GUARDRAIL, {
        onEdit: vi.fn(),
        renderItemActions: ({ defaultActions }) => (
          <>
            {defaultActions}
            <button type="button">More options</button>
          </>
        ),
      });

      expect(screen.getByRole('button', { name: 'Edit PII detection 1' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'More options' })).toBeInTheDocument();
    });
  });

  describe('rowActivatesEdit', () => {
    it('does not make the body activatable by default', () => {
      const { container } = renderRow(PII_GUARDRAIL, { onEdit: vi.fn() });

      expect(rowBody(container)).not.toHaveAttribute('role', 'button');
    });

    it('opens the editor on click and on Enter or Space', () => {
      const onEdit = vi.fn();
      const { container } = renderRow(PII_GUARDRAIL, { onEdit, rowActivatesEdit: true });

      const body = rowBody(container);
      expect(body).toHaveAccessibleName('Edit PII detection 1');
      fireEvent.click(body);
      fireEvent.keyDown(body, { key: 'Enter' });
      fireEvent.keyDown(body, { key: ' ' });

      expect(onEdit).toHaveBeenCalledTimes(3);
    });

    it('stays inert while read-only', () => {
      const { container } = renderRow(PII_GUARDRAIL, {
        onEdit: vi.fn(),
        rowActivatesEdit: true,
        disabled: true,
      });

      expect(rowBody(container)).not.toHaveAttribute('role', 'button');
    });

    it('describes the activatable body with its notices and description', () => {
      const described = { ...BYO_GUARDRAIL, description: 'Blocks prompt injection attempts.' };
      const { container } = renderRow(described, { onEdit: vi.fn(), rowActivatesEdit: true }, [
        { validator: 'byo', status: 'Disabled', byoValidatorName: 'noma_prompt_injection' },
      ]);

      // ARIA treats a button's children as presentational, so without this the row is
      // announced as its label alone and the reason it cannot run is silent.
      const body = rowBody(container);
      const ids = body.getAttribute('aria-describedby')?.split(' ') ?? [];
      expect(ids).toHaveLength(2);
      const texts = ids.map((id) => document.getElementById(id)?.textContent);
      expect(texts[0]).toContain('has been disabled');
      expect(texts[1]).toBe('Blocks prompt injection attempts.');
    });

    it('describes it with the status and administration chips, ahead of the notices', () => {
      // The chips are state that changes what activating the row does, unlike the provider
      // line and the scopes, which stay presentational.
      const described = { ...BYO_GUARDRAIL, description: 'Blocks prompt injection attempts.' };
      const { container } = renderRow(
        described,
        {
          onEdit: vi.fn(),
          rowActivatesEdit: true,
          statusChips: true,
          previewChip: true,
          administration: 'governance',
        },
        [{ validator: 'byo', status: 'Disabled', byoValidatorName: 'noma_prompt_injection' }]
      );

      const ids = rowBody(container).getAttribute('aria-describedby')?.split(' ') ?? [];
      const texts = ids.map((id) => document.getElementById(id)?.textContent);
      expect(texts).toEqual([
        'Disabled',
        'Governance managed',
        expect.stringContaining('has been disabled'),
        'Blocks prompt injection attempts.',
      ]);
    });

    it('leaves the presentational metadata out of the description', () => {
      const { container } = renderRow(BYO_GUARDRAIL, {
        onEdit: vi.fn(),
        rowActivatesEdit: true,
        previewChip: true,
      });

      // Provider, action and scopes are repeated metadata; naming them turns one announcement
      // into a paragraph. The lifecycle `Preview` chip is the same kind of thing.
      const ids = rowBody(container).getAttribute('aria-describedby')?.split(' ') ?? [];
      const texts = ids.map((id) => document.getElementById(id)?.textContent);
      expect(texts).not.toContain('Preview');
      expect(texts.join(' ')).not.toContain('Noma Security');
    });

    it('names nothing when there is nothing to describe', () => {
      const { container } = renderRow(CUSTOM_GUARDRAIL, {
        onEdit: vi.fn(),
        rowActivatesEdit: true,
      });

      // No chips, no BYO notice and no description on this fixture.
      expect(rowBody(container)).not.toHaveAttribute('aria-describedby');
    });

    it('keeps the row actions out of the activatable body, so no button nests in a button', async () => {
      const { container } = renderRow(PII_GUARDRAIL, {
        onEdit: vi.fn(),
        onRemove: vi.fn(),
        rowActivatesEdit: true,
      });

      expect(rowBody(container).querySelector('button')).toBeNull();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('the action buttons name their row', () => {
    it('interpolates the row name into both labels', () => {
      // Every row ships the same two icons; without the name a screen-reader user tabbing the
      // actions column cannot tell which row a button belongs to.
      renderRow(BYO_GUARDRAIL, { onEdit: vi.fn(), onRemove: vi.fn() });

      expect(screen.getByRole('button', { name: 'Edit Noma prompt shield' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Remove Noma prompt shield' })).toBeInTheDocument();
    });

    it('falls back to the generic labels when the row has no name', () => {
      renderRow({ ...PII_GUARDRAIL, name: '  ' }, { onEdit: vi.fn(), onRemove: vi.fn() });

      expect(screen.getByRole('button', { name: 'Edit guardrail' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Remove guardrail' })).toBeInTheDocument();
    });
  });

  it('renders the host tooltip over the row body', () => {
    renderRow(PII_GUARDRAIL, { renderRowTooltip: (item) => `About ${item.name}` });

    // Radix keeps the content unmounted until it opens; what matters here is that a row
    // brings its own provider, so mounting a tooltip outside one does not throw.
    expect(screen.getByText('PII detection 1')).toBeInTheDocument();
  });

  it('makes a tooltipped body focusable, so the tooltip is not pointer-only', () => {
    const { container } = renderRow(PII_GUARDRAIL, {
      renderRowTooltip: (item) => `About ${item.name}`,
    });

    // Radix opens on focus as well as hover, so focusability is the whole fix (WCAG 1.4.13).
    expect(container.querySelector('[data-slot="guardrail-list-row"] > div')).toHaveAttribute(
      'tabindex',
      '0'
    );
  });

  it('leaves an untooltipped, non-activatable body out of the tab order', () => {
    const { container } = renderRow(PII_GUARDRAIL);

    expect(container.querySelector('[data-slot="guardrail-list-row"] > div')).not.toHaveAttribute(
      'tabindex'
    );
  });

  it('capitalizes the raw action type but not host-localized output', () => {
    const { unmount } = renderRow(PII_GUARDRAIL);
    expect(screen.getByText('log')).toHaveClass('capitalize');
    unmount();

    // A localized string is already cased for its locale; `capitalize` would mangle it.
    renderRow(PII_GUARDRAIL, { formatAction: () => 'protokollieren' });
    expect(screen.getByText('protokollieren')).not.toHaveClass('capitalize');
  });

  it('renders the drag handle the list passes in', () => {
    renderRow(PII_GUARDRAIL, { handle: <button type="button">Reorder guardrail</button> });

    expect(screen.getByRole('button', { name: 'Reorder guardrail' })).toBeInTheDocument();
  });

  it('has no accessibility violations', async () => {
    const { container } = renderRow(BYO_GUARDRAIL, {
      onEdit: vi.fn(),
      onRemove: vi.fn(),
      statusChips: true,
      previewChip: true,
      administration: 'governance',
    });

    expect(await axe(container)).toHaveNoViolations();
  });
});
