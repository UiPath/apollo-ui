import { fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { describe, expect, it, vi } from 'vitest';
import { type GuardrailAction, GuardrailRecipientType } from '../builder-types';
import { GUARDRAIL_BUILDER_EN_LABELS } from '../i18n';
import { GuardrailActionSection } from './guardrail-action-section';

const labels = GUARDRAIL_BUILDER_EN_LABELS;
const logAction: GuardrailAction = { $actionType: 'log', severityLevel: 'Info' };

describe('GuardrailActionSection', () => {
  it('renders the action type select with the current value', () => {
    render(<GuardrailActionSection action={logAction} onActionChange={vi.fn()} labels={labels} />);

    expect(screen.getByText('Action type')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /action type/i })).toHaveTextContent('Log');
  });

  it('resets the payload when the action type changes', async () => {
    const onActionChange = vi.fn();
    render(
      <GuardrailActionSection action={logAction} onActionChange={onActionChange} labels={labels} />
    );

    fireEvent.click(screen.getByRole('combobox', { name: /action type/i }));
    fireEvent.click(await screen.findByRole('option', { name: 'Block' }));

    expect(onActionChange).toHaveBeenCalledWith({ $actionType: 'block', reason: '' });
  });

  it('offers Filter only when showFilter is set', async () => {
    const { unmount } = render(
      <GuardrailActionSection action={logAction} onActionChange={vi.fn()} labels={labels} />
    );
    fireEvent.click(screen.getByRole('combobox', { name: /action type/i }));
    expect(await screen.findByRole('option', { name: 'Log' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Filter' })).not.toBeInTheDocument();
    unmount();

    render(
      <GuardrailActionSection
        action={logAction}
        onActionChange={vi.fn()}
        showFilter
        labels={labels}
      />
    );
    fireEvent.click(screen.getByRole('combobox', { name: /action type/i }));
    expect(await screen.findByRole('option', { name: 'Filter' })).toBeInTheDocument();
  });

  describe('mask', () => {
    const optionNames = async () => {
      fireEvent.click(screen.getByRole('combobox', { name: /action type/i }));
      await screen.findAllByRole('option');
      return screen.getAllByRole('option').map((option) => option.textContent);
    };

    it('is offered only with showMask, last', async () => {
      const { unmount } = render(
        <GuardrailActionSection action={logAction} onActionChange={vi.fn()} />
      );
      expect(await optionNames()).toEqual(['Log', 'Block', 'Escalate']);
      unmount();

      render(<GuardrailActionSection action={logAction} onActionChange={vi.fn()} showMask />);
      expect(await optionNames()).toEqual(['Log', 'Block', 'Escalate', 'Mask']);
    });

    it('still honours allowedActionTypes', async () => {
      render(
        <GuardrailActionSection
          action={logAction}
          onActionChange={vi.fn()}
          showMask
          allowedActionTypes={['log', 'block']}
        />
      );
      expect(await optionNames()).toEqual(['Log', 'Block']);
    });

    it('emits a bare mask action and renders no second field for it', async () => {
      const onActionChange = vi.fn();
      const { rerender } = render(
        <GuardrailActionSection action={logAction} onActionChange={onActionChange} showMask />
      );

      fireEvent.click(screen.getByRole('combobox', { name: /action type/i }));
      fireEvent.click(await screen.findByRole('option', { name: 'Mask' }));
      expect(onActionChange).toHaveBeenCalledWith({ $actionType: 'mask' });

      rerender(
        <GuardrailActionSection
          action={{ $actionType: 'mask' }}
          onActionChange={onActionChange}
          showMask
        />
      );
      expect(screen.getAllByRole('combobox')).toHaveLength(1);
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });

    it('keeps a stored mask action listed without showMask', async () => {
      render(<GuardrailActionSection action={{ $actionType: 'mask' }} onActionChange={vi.fn()} />);

      expect(screen.getByRole('combobox', { name: /action type/i })).toHaveTextContent('Mask');
      expect(await optionNames()).toEqual(['Log', 'Block', 'Escalate', 'Mask']);
    });

    it('takes its label from labels', () => {
      render(
        <GuardrailActionSection
          action={{ $actionType: 'mask' }}
          onActionChange={vi.fn()}
          showMask
          labels={{ actionMaskLabel: 'Redact' }}
        />
      );

      expect(screen.getByRole('combobox', { name: /action type/i })).toHaveTextContent('Redact');
    });
  });

  it('offers user confirmation only with showUserConfirmation, and shows it when stored', async () => {
    const onActionChange = vi.fn();
    const actionType = () => screen.getByRole('combobox', { name: /action type/i });
    const props = { action: logAction, onActionChange };
    const { rerender } = render(<GuardrailActionSection {...props} />);
    fireEvent.click(actionType());
    await screen.findByRole('option', { name: 'Block' });
    expect(screen.queryByRole('option', { name: 'User confirmation' })).not.toBeInTheDocument();

    rerender(<GuardrailActionSection {...props} showUserConfirmation />);
    fireEvent.click(screen.getByRole('option', { name: 'User confirmation' }));
    expect(onActionChange).toHaveBeenCalledWith({ $actionType: 'userConfirmation' });

    rerender(<GuardrailActionSection {...props} action={{ $actionType: 'userConfirmation' }} />);
    expect(actionType()).toHaveTextContent('User confirmation');
    expect(actionType()).toHaveAccessibleDescription(
      "The user is asked before the tool runs. If the tool's output is blocked, the run ends."
    );
  });

  describe('fail & retry', () => {
    const failAndRetry: GuardrailAction = { $actionType: 'failAndRetry', maxFailedAttempts: 5 };
    const attempts = () => screen.getByRole('spinbutton', { name: 'Block after failed attempts' });
    const optionNames = async () => {
      fireEvent.click(screen.getByRole('combobox', { name: /action type/i }));
      await screen.findAllByRole('option');
      return screen.getAllByRole('option').map((option) => option.textContent);
    };

    it('is offered only with showFailAndRetry, and starts at 3 attempts', async () => {
      const onActionChange = vi.fn();
      const { rerender } = render(
        <GuardrailActionSection action={logAction} onActionChange={onActionChange} />
      );
      expect(await optionNames()).toEqual(['Log', 'Block', 'Escalate']);

      rerender(
        <GuardrailActionSection
          action={logAction}
          onActionChange={onActionChange}
          showFailAndRetry
        />
      );
      expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
        'Log',
        'Block',
        'Fail & retry',
        'Escalate',
      ]);
      fireEvent.click(screen.getByRole('option', { name: 'Fail & retry' }));
      expect(onActionChange).toHaveBeenCalledWith({
        $actionType: 'failAndRetry',
        maxFailedAttempts: 3,
      });
    });

    it('shows a stored action without showFailAndRetry, and edits its number', async () => {
      const onActionChange = vi.fn();
      render(<GuardrailActionSection action={failAndRetry} onActionChange={onActionChange} />);

      expect(screen.getByRole('combobox', { name: /action type/i })).toHaveTextContent(
        'Fail & retry'
      );
      expect(attempts()).toHaveValue(5);
      expect(
        screen.getByText("If the tool's output is blocked, the run ends.")
      ).toBeInTheDocument();

      fireEvent.change(attempts(), { target: { value: '4' } });
      expect(onActionChange).toHaveBeenLastCalledWith({ ...failAndRetry, maxFailedAttempts: 4 });
      fireEvent.change(attempts(), { target: { value: '' } });
      expect(onActionChange).toHaveBeenLastCalledWith({
        ...failAndRetry,
        maxFailedAttempts: Number.NaN,
      });
      expect(await optionNames()).toContain('Fail & retry');
    });

    it('marks an emptied field invalid and describes it with its help and error', () => {
      render(
        <GuardrailActionSection
          action={{ ...failAndRetry, maxFailedAttempts: Number.NaN }}
          onActionChange={vi.fn()}
          errors={{ maxFailedAttempts: 'Enter a number' }}
        />
      );

      expect(attempts()).toHaveValue(null);
      expect(attempts()).toBeInvalid();
      expect(attempts()).toHaveAccessibleDescription(/counted per tool.* Enter a number$/i);
    });
  });

  describe('allowedActionTypes', () => {
    const optionNames = async () => {
      fireEvent.click(screen.getByRole('combobox', { name: /action type/i }));
      await screen.findAllByRole('option');
      return screen.getAllByRole('option').map((option) => option.textContent);
    };

    it('offers only the allowed types, in the usual order', async () => {
      render(
        <GuardrailActionSection
          action={logAction}
          onActionChange={vi.fn()}
          allowedActionTypes={['block', 'log']}
        />
      );
      expect(await optionNames()).toEqual(['Log', 'Block']);
    });

    it('keeps the current type listed when it is not allowed', async () => {
      render(
        <GuardrailActionSection
          action={{
            $actionType: 'escalate',
            app: { id: '', version: '', name: '' },
            recipient: { type: GuardrailRecipientType.User, value: '', displayName: '' },
          }}
          onActionChange={vi.fn()}
          allowedActionTypes={['log', 'block']}
        />
      );
      expect(screen.getByRole('combobox', { name: /action type/i })).toHaveTextContent('Escalate');
      expect(await optionNames()).toEqual(['Log', 'Block', 'Escalate']);
    });

    it('leaves the default list as it was for a stored filter action without showFilter', async () => {
      render(
        <GuardrailActionSection
          action={{ $actionType: 'filter', fields: [] }}
          onActionChange={vi.fn()}
        />
      );
      expect(await optionNames()).toEqual(['Log', 'Block', 'Escalate']);
    });

    it('still offers filter only with showFilter', async () => {
      render(
        <GuardrailActionSection
          action={logAction}
          onActionChange={vi.fn()}
          allowedActionTypes={['log', 'filter']}
        />
      );
      expect(await optionNames()).toEqual(['Log']);
    });
  });

  it('renders the severity select for log actions and reports changes', async () => {
    const onActionChange = vi.fn();
    render(
      <GuardrailActionSection action={logAction} onActionChange={onActionChange} labels={labels} />
    );

    fireEvent.click(screen.getByRole('combobox', { name: /severity level/i }));
    fireEvent.click(await screen.findByRole('option', { name: 'Warning' }));

    expect(onActionChange).toHaveBeenCalledWith({ $actionType: 'log', severityLevel: 'Warning' });
  });

  describe('hideLogSeverity', () => {
    it('shows the severity select by default', () => {
      render(<GuardrailActionSection action={logAction} onActionChange={vi.fn()} />);

      expect(screen.getByRole('combobox', { name: /severity level/i })).toBeInTheDocument();
    });

    it('hides the severity select for log actions', () => {
      render(
        <GuardrailActionSection action={logAction} onActionChange={vi.fn()} hideLogSeverity />
      );

      expect(screen.getByRole('combobox', { name: /action type/i })).toHaveTextContent('Log');
      expect(screen.queryByRole('combobox', { name: /severity level/i })).not.toBeInTheDocument();
      expect(screen.queryByText('Severity level')).not.toBeInTheDocument();
    });

    it('still emits a severity level when switching to log', async () => {
      const onActionChange = vi.fn();
      render(
        <GuardrailActionSection
          action={{ $actionType: 'block', reason: 'no PII' }}
          onActionChange={onActionChange}
          hideLogSeverity
        />
      );

      fireEvent.click(screen.getByRole('combobox', { name: /action type/i }));
      fireEvent.click(await screen.findByRole('option', { name: 'Log' }));

      expect(onActionChange).toHaveBeenCalledWith({ $actionType: 'log', severityLevel: 'Info' });
    });

    it('leaves the other action types alone', () => {
      render(
        <GuardrailActionSection
          action={{ $actionType: 'block', reason: '' }}
          onActionChange={vi.fn()}
          hideLogSeverity
        />
      );

      expect(screen.getByLabelText(/blocking reason/i)).toBeInTheDocument();
    });
  });

  it('renders the blocking reason input with its error for block actions', () => {
    const onActionChange = vi.fn();
    render(
      <GuardrailActionSection
        action={{ $actionType: 'block', reason: '' }}
        onActionChange={onActionChange}
        errors={{ blockReason: 'Block reason is required' }}
        labels={labels}
      />
    );

    const input = screen.getByLabelText(/blocking reason/i);
    fireEvent.change(input, { target: { value: 'no PII' } });
    expect(onActionChange).toHaveBeenCalledWith({ $actionType: 'block', reason: 'no PII' });
    expect(screen.getByText('Block reason is required')).toBeInTheDocument();
  });

  it('renders filterContent and its error for filter actions', () => {
    render(
      <GuardrailActionSection
        action={{ $actionType: 'filter', fields: [] }}
        onActionChange={vi.fn()}
        showFilter
        filterContent={<div data-testid="filter-slot" />}
        errors={{ filterFields: 'Fields selection is required' }}
        labels={labels}
      />
    );

    expect(screen.getByTestId('filter-slot')).toBeInTheDocument();
    expect(screen.getByText('Fields selection is required')).toBeInTheDocument();
  });

  it('delegates escalate actions to the escalation fields', () => {
    render(
      <GuardrailActionSection
        action={{
          $actionType: 'escalate',
          app: { id: '', version: '', name: '' },
          recipient: { type: GuardrailRecipientType.User, value: '', displayName: '' },
        }}
        onActionChange={vi.fn()}
        labels={labels}
      />
    );

    expect(screen.getByText('Assign to')).toBeInTheDocument();
    expect(screen.getByText('Action App')).toBeInTheDocument();
  });

  it('forwards recipientTypeDisabled to the escalation fields', () => {
    render(
      <GuardrailActionSection
        action={{
          $actionType: 'escalate',
          app: { id: '', version: '', name: '' },
          recipient: { type: GuardrailRecipientType.User, value: '', displayName: '' },
        }}
        onActionChange={vi.fn()}
        recipientTypeDisabled
      />
    );

    expect(screen.getByRole('combobox', { name: /assign to/i })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: /action type/i })).toBeEnabled();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <GuardrailActionSection action={logAction} onActionChange={vi.fn()} labels={labels} />
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  describe('standalone defaults', () => {
    it('renders with no labels prop at all', async () => {
      render(<GuardrailActionSection action={logAction} onActionChange={vi.fn()} />);

      expect(screen.getByText('Action type')).toBeInTheDocument();
      expect(screen.getByText('Severity level')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('combobox', { name: /action type/i }));
      expect(await screen.findByRole('option', { name: 'Escalate' })).toBeInTheDocument();
    });

    it('takes a partial labels override and resolves the rest', () => {
      render(
        <GuardrailActionSection
          action={logAction}
          onActionChange={vi.fn()}
          labels={{ actionTypeLabel: 'What happens next' }}
        />
      );

      expect(screen.getByText('What happens next')).toBeInTheDocument();
      expect(screen.getByText('Severity level')).toBeInTheDocument();
    });

    it('resolves the escalation labels standalone too', () => {
      render(
        <GuardrailActionSection
          action={{
            $actionType: 'escalate',
            app: { id: '', version: '', name: '' },
            recipient: { type: GuardrailRecipientType.StaticEmail, value: '' },
          }}
          onActionChange={vi.fn()}
        />
      );

      expect(screen.getByText('Assign to')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Enter email address')).toBeInTheDocument();
    });

    it('merges className onto its root', () => {
      const { container } = render(
        <GuardrailActionSection
          action={logAction}
          onActionChange={vi.fn()}
          className="border-t pt-3"
        />
      );

      const root = container.querySelector('[data-slot="guardrail-action-section"]');
      expect(root).toHaveClass('@container', 'border-t', 'pt-3');
    });

    it('keeps its root slot and classes on the escalate branch', () => {
      const { container } = render(
        <GuardrailActionSection
          action={{
            $actionType: 'escalate',
            app: { id: '', version: '', name: '' },
            recipient: { type: GuardrailRecipientType.StaticEmail, value: '' },
          }}
          onActionChange={vi.fn()}
          className="border-t pt-3"
        />
      );

      const root = container.querySelector('[data-slot="guardrail-action-section"]');
      expect(root).toHaveClass('@container', 'border-t', 'pt-3');
      expect(root?.firstElementChild).toHaveAttribute('data-slot', 'guardrail-escalate-fields');
    });
  });
});
