import { fireEvent, render as rtlRender, screen, waitFor } from '@testing-library/react';
import { TooltipProvider } from '@uipath/apollo-wind';
import { axe } from 'jest-axe';
import type { ReactElement } from 'react';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import {
  CLASSIFIER_WIRE,
  HARMFUL_CONTENT_WIRE,
  PII_DETECTION_WIRE,
  SENTIMENT_WIRE,
} from './__fixtures__/definitions-wire.fixtures';
import type {
  GuardrailBuilderValue,
  GuardrailDefinition,
  GuardrailEscalateRecipient,
  GuardrailFileSupport,
} from './builder-types';
import { enrichGuardrailDefinitions } from './definitions-enrich';
import type { GuardrailDefinitionWire } from './definitions-wire';
import { GuardrailBuilder, type GuardrailBuilderProps } from './guardrail-builder';
import type { GuardrailParameterDefinition } from './types';

// The form renders a radix tooltip for the "Enable for evaluations" info icon, which
// requires a TooltipProvider ancestor.
function render(ui: ReactElement) {
  return rtlRender(<TooltipProvider>{ui}</TooltipProvider>);
}

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function makeDef(overrides?: Partial<GuardrailDefinition>): GuardrailDefinition {
  return {
    validator: 'pii_detection',
    displayName: 'PII Detection',
    allowedScopes: ['Agent', 'Llm', 'Tool'],
    parameters: [],
    status: 'Available',
    ...overrides,
  };
}

function makeGuardrail(overrides?: Partial<GuardrailBuilderValue>): GuardrailBuilderValue {
  return {
    id: 'g1',
    $guardrailType: 'builtInValidator',
    name: 'My PII guardrail',
    selector: { scopes: ['Agent'] },
    action: { $actionType: 'log', severityLevel: 'Info' },
    enabledForEvals: true,
    validatorType: 'pii_detection',
    validatorParameters: [],
    ...overrides,
  };
}

const llmChip = () => screen.getByRole('button', { name: 'LLM calls' });
const actionType = () => screen.getByRole('combobox', { name: /action type/i });

function renderBuilder(props?: Partial<GuardrailBuilderProps>) {
  return render(
    <GuardrailBuilder
      open
      inline
      hideHeader
      definition={makeDef()}
      scope="Agent"
      onSave={vi.fn()}
      onCancel={vi.fn()}
      {...props}
    />
  );
}

async function actionOptions() {
  fireEvent.click(actionType());
  await screen.findAllByRole('option');
  return screen.getAllByRole('option').map((option) => option.textContent);
}

async function pickAction(name: string) {
  fireEvent.click(actionType());
  fireEvent.click(await screen.findByRole('option', { name }));
}

function save(onSave: ReturnType<typeof vi.fn>) {
  fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
  expect(onSave).toHaveBeenCalledTimes(1);
  return onSave.mock.calls[0]?.[0] as GuardrailBuilderValue;
}

describe('GuardrailBuilder', () => {
  it('shows the guardrail type as a read-only field when editing', () => {
    render(
      <GuardrailBuilder
        open
        inline
        hideHeader
        definition={makeDef()}
        scope="Agent"
        guardrail={makeGuardrail()}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    const typeInput = screen.getByLabelText<HTMLInputElement>('Guardrail type');
    expect(typeInput).toBeInTheDocument();
    expect(typeInput.value).toBe('PII Detection');
    expect(typeInput).toBeDisabled();
  });

  it('does not show the guardrail type field when creating a new guardrail', () => {
    render(
      <GuardrailBuilder
        open
        inline
        hideHeader
        definition={makeDef()}
        scope="Agent"
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(screen.queryByLabelText('Guardrail type')).not.toBeInTheDocument();
  });

  describe('usageNote banner', () => {
    it('renders the note when the definition declares one', () => {
      const def = makeDef({ usageNote: 'Heads up: same billing as agent LLM calls.' });
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={def}
          scope="Agent"
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );
      expect(screen.getByText('Heads up: same billing as agent LLM calls.')).toBeInTheDocument();
    });

    it('renders nothing when the definition omits the note', () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Agent"
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );
      expect(screen.queryByText(/agent llm calls/i)).not.toBeInTheDocument();
    });
  });

  describe('disabled BYOG configuration', () => {
    const disabledByoDefinition = (): GuardrailDefinition =>
      makeDef({
        validator: 'vendor_validator',
        displayName: 'Vendor PII',
        byoValidatorName: 'my-pii',
        status: 'Disabled',
      });

    it('renders an error and disables Save', () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={disabledByoDefinition()}
          scope="Agent"
          guardrail={makeGuardrail({ validatorType: 'byo', byoValidatorName: 'my-pii' })}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      expect(screen.getByRole('alert')).toHaveTextContent(
        "This guardrail's configuration has been disabled"
      );
      expect(screen.getByRole('button', { name: /^save$/i })).toBeDisabled();
    });

    it('disables Save as new for a mixed-scope guardrail', () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={disabledByoDefinition()}
          scope="Tool"
          guardrail={makeGuardrail({ validatorType: 'byo', byoValidatorName: 'my-pii' })}
          toolName="Tool A"
          onSave={vi.fn()}
          onSaveAsNew={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      expect(screen.getByRole('button', { name: /save as new/i })).toBeDisabled();
    });
  });

  describe('status banners', () => {
    it('warns when the definition is unauthorised', () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef({ status: 'Unauthorised' })}
          scope="Agent"
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );
      expect(screen.getByText(/not entitled to use guardrails/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^save$/i })).toBeDisabled();
    });

    it('warns when the feature is disabled', () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef({ status: 'FeatureDisabled' })}
          scope="Agent"
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );
      expect(screen.getByText(/guardrail feature is disabled/i)).toBeInTheDocument();
    });
  });

  describe('disabled by the AI Trust Layer policy', () => {
    const POLICY_COPY = /disabled by your organization's AI Trust Layer policy/;

    function renderBuilder(
      definition: GuardrailDefinition,
      props?: Partial<GuardrailBuilderProps>
    ) {
      return render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={definition}
          scope="Agent"
          guardrail={makeGuardrail()}
          onSave={vi.fn()}
          onCancel={vi.fn()}
          {...props}
        />
      );
    }

    it('warns that runs skip the guardrail, and keeps Save disabled', () => {
      renderBuilder(makeDef({ status: 'Disabled', disabledReason: 'Policy' }));

      // A warning (`role="status"`), like Unauthorised and FeatureDisabled: the run goes ahead.
      expect(screen.getByRole('status')).toHaveTextContent(POLICY_COPY);
      expect(screen.getByRole('status')).toHaveTextContent('is skipped when the agent runs');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^save$/i })).toBeDisabled();
    });

    it('takes the host override', () => {
      renderBuilder(makeDef({ status: 'Disabled', disabledReason: 'Policy' }), {
        labels: { policyDisabledMessage: 'Off by policy' },
      });

      expect(screen.getByRole('status')).toHaveTextContent('Off by policy');
    });

    describe('with the policy name', () => {
      const policyDisabled = () => makeDef({ status: 'Disabled', disabledReason: 'Policy' });

      it('names the policy, emphasized', () => {
        renderBuilder(policyDisabled(), { policyName: 'Enterprise AI Trust Layer policy' });

        const banner = screen.getByRole('status');
        expect(banner).toHaveTextContent(
          'Disabled by AI Trust Layer policy: Enterprise AI Trust Layer policy. This guardrail is skipped when the agent runs.'
        );
        expect(banner.querySelector('em')).toHaveTextContent('Enterprise AI Trust Layer policy');
      });

      it.each([
        ['blank', '  '],
        ['empty', ''],
      ])('falls back to the generic wording when it is %s', (_, policyName) => {
        renderBuilder(policyDisabled(), { policyName });

        expect(screen.getByRole('status')).toHaveTextContent(POLICY_COPY);
        expect(screen.getByRole('status').querySelector('em')).toBeNull();
      });

      it('takes the host override of the named template', () => {
        renderBuilder(policyDisabled(), {
          policyName: 'Enterprise',
          labels: { policyDisabledNamedMessage: 'Off by {{policyName}}.' },
        });

        expect(screen.getByRole('status')).toHaveTextContent('Off by Enterprise.');
      });

      it('does not name the policy on any other banner', () => {
        renderBuilder(makeDef({ status: 'Unauthorised' }), { policyName: 'Enterprise' });

        expect(screen.queryByText(/Enterprise/)).not.toBeInTheDocument();
      });
    });

    it.each([
      ['an unknown reason', 'Retired'],
      ['no reason', undefined],
    ])('shows no banner for a disabled built-in validator with %s, as before', (_, reason) => {
      renderBuilder(makeDef({ status: 'Disabled', disabledReason: reason }));

      expect(screen.queryByText(POLICY_COPY)).not.toBeInTheDocument();
      expect(document.querySelector('[data-slot="guardrail-status-banner"]')).toBeNull();
    });

    it('reads the reason only on a Disabled definition', () => {
      renderBuilder(makeDef({ status: 'FeatureDisabled', disabledReason: 'Policy' }));

      expect(screen.queryByText(POLICY_COPY)).not.toBeInTheDocument();
      expect(screen.getByText(/guardrail feature is disabled/i)).toBeInTheDocument();
    });

    it('keeps a BYO configuration on its own error even with the policy reason', () => {
      renderBuilder(
        makeDef({
          validator: 'vendor_validator',
          byoValidatorName: 'my-pii',
          status: 'Disabled',
          disabledReason: 'Policy',
        }),
        { guardrail: makeGuardrail({ validatorType: 'byo', byoValidatorName: 'my-pii' }) }
      );

      expect(screen.getByRole('alert')).toHaveTextContent(
        "This guardrail's configuration has been disabled"
      );
      expect(screen.queryByText(POLICY_COPY)).not.toBeInTheDocument();
    });

    it('renders straight from the definitions layer', () => {
      const [definition] = enrichGuardrailDefinitions([
        { ...PII_DETECTION_WIRE, status: 'Disabled', disabledReason: 'Policy' },
      ]);
      if (definition === undefined) throw new Error('the fixture did not enrich');
      renderBuilder(definition);

      expect(screen.getByRole('status')).toHaveTextContent(POLICY_COPY);
    });

    it('has no axe violations', async () => {
      const { container } = renderBuilder(
        makeDef({ status: 'Disabled', disabledReason: 'Policy' })
      );

      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('required-param validation blocks Save', () => {
    const llmJudgeDefinition = (): GuardrailDefinition =>
      makeDef({
        validator: 'llm_as_judge',
        displayName: 'LLM as Judge',
        parameters: [
          {
            id: 'guardrailText',
            type: 'text',
            label: 'Rule prompt',
            required: true,
            defaultValue: null,
          },
          {
            id: 'model',
            type: 'enum',
            label: 'Judge model',
            required: true,
            defaultValue: null,
            options: ['m1'],
          },
          {
            id: 'positiveExamples',
            type: 'text-list',
            label: 'Positive examples',
            required: true,
            defaultValue: [],
            maxItems: 3,
          },
        ],
      });

    // `min`/`max` reach the input only as DOM attributes, which browsers enforce on native
    // submission — and this form has none, so before this gate a typed out-of-range value
    // saved silently.
    it('does not call onSave when a number param is outside its declared range', () => {
      const onSave = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={{
            ...llmJudgeDefinition(),
            parameters: [
              {
                id: 'threshold',
                type: 'number',
                label: 'Threshold',
                required: false,
                defaultValue: 0.5,
                min: 0,
                max: 1,
              },
            ],
          }}
          scope="Agent"
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '5' } });
      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

      expect(onSave).not.toHaveBeenCalled();
      expect(screen.getAllByText('Value is out of range').length).toBeGreaterThan(0);
    });

    it('does not call onSave when a required text param is empty', () => {
      const onSave = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={llmJudgeDefinition()}
          scope="Agent"
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
      expect(onSave).not.toHaveBeenCalled();
      expect(screen.getAllByText('Value is required').length).toBeGreaterThan(0);
    });

    it('does not call onSave when a required text param is whitespace-only', () => {
      const onSave = vi.fn();
      const existing = makeGuardrail({
        validatorType: 'llm_as_judge',
        validatorParameters: [
          { $parameterType: 'text', id: 'guardrailText', value: '   ' },
          { $parameterType: 'enum', id: 'model', value: 'm1' },
          { $parameterType: 'text-list', id: 'positiveExamples', value: ['ok'] },
        ],
      });

      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={llmJudgeDefinition()}
          scope="Agent"
          guardrail={existing}
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
      expect(onSave).not.toHaveBeenCalled();
    });

    it('does not call onSave when a required enum param is empty', () => {
      const onSave = vi.fn();
      const existing = makeGuardrail({
        validatorType: 'llm_as_judge',
        validatorParameters: [
          { $parameterType: 'text', id: 'guardrailText', value: 'rule' },
          { $parameterType: 'enum', id: 'model', value: '' },
          { $parameterType: 'text-list', id: 'positiveExamples', value: ['ok'] },
        ],
      });

      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={llmJudgeDefinition()}
          scope="Agent"
          guardrail={existing}
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
      expect(onSave).not.toHaveBeenCalled();
    });

    it('does not call onSave when a required text-list has only whitespace entries', () => {
      const onSave = vi.fn();
      const existing = makeGuardrail({
        validatorType: 'llm_as_judge',
        validatorParameters: [
          { $parameterType: 'text', id: 'guardrailText', value: 'rule' },
          { $parameterType: 'enum', id: 'model', value: 'm1' },
          { $parameterType: 'text-list', id: 'positiveExamples', value: ['', '   '] },
        ],
      });

      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={llmJudgeDefinition()}
          scope="Agent"
          guardrail={existing}
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
      expect(onSave).not.toHaveBeenCalled();
    });

    it('calls onSave when every required param has real content', () => {
      const onSave = vi.fn();
      const existing = makeGuardrail({
        validatorType: 'llm_as_judge',
        validatorParameters: [
          { $parameterType: 'text', id: 'guardrailText', value: 'rule' },
          { $parameterType: 'enum', id: 'model', value: 'm1' },
          { $parameterType: 'text-list', id: 'positiveExamples', value: ['ok'] },
        ],
      });

      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={llmJudgeDefinition()}
          scope="Agent"
          guardrail={existing}
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
      expect(onSave).toHaveBeenCalled();
    });

    it('strips empty / whitespace-only entries from text-list params on save', () => {
      const onSave = vi.fn();
      const definitionWithOptionalList = makeDef({
        validator: 'llm_as_judge',
        displayName: 'LLM as Judge',
        parameters: [
          {
            id: 'guardrailText',
            type: 'text',
            label: 'Rule prompt',
            required: true,
            defaultValue: null,
          },
          {
            id: 'model',
            type: 'enum',
            label: 'Judge model',
            required: true,
            defaultValue: null,
            options: ['m1'],
          },
          {
            id: 'positiveExamples',
            type: 'text-list',
            label: 'Positive examples',
            required: false,
            defaultValue: [],
            maxItems: 3,
          },
        ],
      });
      const existing = makeGuardrail({
        validatorType: 'llm_as_judge',
        validatorParameters: [
          { $parameterType: 'text', id: 'guardrailText', value: 'rule' },
          { $parameterType: 'enum', id: 'model', value: 'm1' },
          { $parameterType: 'text-list', id: 'positiveExamples', value: ['', 'kept', '   '] },
        ],
      });

      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={definitionWithOptionalList}
          scope="Agent"
          guardrail={existing}
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
      expect(onSave).toHaveBeenCalledTimes(1);
      const saved = onSave.mock.calls[0][0] as GuardrailBuilderValue;
      const examplesParam = saved.validatorParameters.find((p) => p.id === 'positiveExamples');
      expect(examplesParam).toEqual({
        $parameterType: 'text-list',
        id: 'positiveExamples',
        value: ['kept'],
      });
    });
  });

  describe('name validation', () => {
    it('blocks Save and shows a message when the name is empty', () => {
      const onSave = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Agent"
          guardrail={makeGuardrail({ name: '   ' })}
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
      expect(onSave).not.toHaveBeenCalled();
      expect(screen.getByText('Guardrail name is required')).toBeInTheDocument();
    });

    it('blocks Save on a case-insensitive duplicate name', () => {
      const onSave = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Agent"
          guardrail={makeGuardrail({ name: 'My Guardrail' })}
          existingNames={['my guardrail']}
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
      expect(onSave).not.toHaveBeenCalled();
      expect(screen.getByText('A guardrail with this name already exists')).toBeInTheDocument();
    });
  });

  describe('scope validation', () => {
    it('blocks Save when no scope is selected (Agent context only)', () => {
      const onSave = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Agent"
          guardrail={makeGuardrail({ selector: { scopes: [] } })}
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
      expect(onSave).not.toHaveBeenCalled();
      expect(screen.getByText('At least one scope is required')).toBeInTheDocument();
    });

    it('ignores selector validation when opened from a tool node', () => {
      const onSave = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Tool"
          guardrail={makeGuardrail({ selector: { scopes: [] } })}
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
      expect(onSave).toHaveBeenCalled();
    });
  });

  describe('mask action', () => {
    const HINT =
      'LLM calls can be masked through the AI Trust Layer policy, not agent-level guardrails.';
    it('is not offered without showMask', async () => {
      renderBuilder();
      expect(await actionOptions()).toEqual(['Log', 'Block', 'Escalate']);
    });

    it('is offered with showMask', async () => {
      renderBuilder({ showMask: true });
      expect(await actionOptions()).toEqual(['Log', 'Block', 'Escalate', 'Mask']);
    });

    it('is never offered when opened from an LLM call', async () => {
      renderBuilder({ showMask: true, scope: 'Llm', allowedActionTypes: ['mask', 'block'] });

      // A new guardrail skips mask when picking its first allowed action.
      expect(actionType()).toHaveTextContent('Block');
      expect(await actionOptions()).toEqual(['Block']);
    });

    it('unticks LLM calls and disables its chip once selected', async () => {
      const onSave = vi.fn();
      renderBuilder({
        showMask: true,
        guardrail: makeGuardrail({ selector: { scopes: ['Agent', 'Llm'] } }),
        onSave,
      });
      expect(llmChip()).toHaveAttribute('aria-pressed', 'true');
      expect(screen.queryByText(HINT)).not.toBeInTheDocument();

      await pickAction('Mask');

      expect(llmChip()).toHaveAttribute('aria-pressed', 'false');
      expect(llmChip()).toBeDisabled();
      expect(screen.getByText(HINT)).toBeInTheDocument();
      const saved = save(onSave);
      expect(saved.action).toEqual({ $actionType: 'mask' });
      expect(saved.selector).toEqual({ scopes: ['Agent'] });
    });

    it('re-enables LLM calls, unticked, when another action replaces it', async () => {
      renderBuilder({
        showMask: true,
        guardrail: makeGuardrail({ selector: { scopes: ['Agent', 'Llm'] } }),
      });

      await pickAction('Mask');
      await pickAction('Log');

      expect(llmChip()).toBeEnabled();
      expect(llmChip()).toHaveAttribute('aria-pressed', 'false');
      expect(screen.queryByText(HINT)).not.toBeInTheDocument();
    });

    it('drops LLM calls from a saved mask guardrail on open', () => {
      const onSave = vi.fn();
      renderBuilder({
        showMask: true,
        availableToolNames: ['search'],
        guardrail: makeGuardrail({
          action: { $actionType: 'mask' },
          selector: { scopes: ['Agent', 'Llm', 'Tool'], matchNames: ['search'] },
        }),
        onSave,
      });

      expect(actionType()).toHaveTextContent('Mask');
      expect(llmChip()).toHaveAttribute('aria-pressed', 'false');
      expect(llmChip()).toBeDisabled();
      expect(save(onSave).selector).toEqual({ scopes: ['Agent', 'Tool'], matchNames: ['search'] });
    });

    it('drops LLM calls where the scope selector is hidden too', async () => {
      const onSave = vi.fn();
      renderBuilder({
        showMask: true,
        scope: 'Tool',
        toolName: 'search',
        guardrail: makeGuardrail({
          selector: { scopes: ['Llm', 'Tool'], matchNames: ['search'] },
        }),
        onSave,
      });

      await pickAction('Mask');

      expect(save(onSave).selector).toEqual({ scopes: ['Tool'], matchNames: ['search'] });
    });

    it('blocks Save when LLM calls was the only scope', async () => {
      const onSave = vi.fn();
      renderBuilder({
        showMask: true,
        guardrail: makeGuardrail({ selector: { scopes: ['Llm'] } }),
        onSave,
      });

      await pickAction('Mask');
      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

      expect(onSave).not.toHaveBeenCalled();
      expect(screen.getByText('At least one scope is required')).toBeInTheDocument();
    });

    describe('detection scope', () => {
      const ERROR = 'Masking checks text only. Set the detection scope to Text.';
      const definition = makeDef({
        parameters: [
          {
            id: 'detectionScope',
            type: 'enum',
            label: 'Detection scope',
            required: false,
            defaultValue: 'Text',
            options: ['Text', 'Files', 'Both'],
            optionLabels: { Text: 'Text only', Files: 'Files only', Both: 'Text and files' },
          },
        ],
      });
      const storedScope = (value: string, action: GuardrailBuilderValue['action']) =>
        makeGuardrail({
          action,
          validatorParameters: [{ $parameterType: 'enum', id: 'detectionScope', value }],
        });
      const clickSave = () => fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

      it.each([
        'Files',
        'Both',
      ])('blocks Save while mask reads %s, with the error under the detection scope', async (value) => {
        const onSave = vi.fn();
        renderBuilder({
          showMask: true,
          definition,
          guardrail: storedScope(value, { $actionType: 'mask' }),
          onSave,
        });

        clickSave();

        expect(onSave).not.toHaveBeenCalled();
        await screen.findByText(ERROR);
        // Outlasts the form's own revalidation, which the failed Save also starts.
        await new Promise((resolve) => setTimeout(resolve, 50));
        expect(screen.getByText(ERROR).closest('[data-field-name]')).toHaveAttribute(
          'data-field-name',
          'detectionScope'
        );
      });

      it('clears once the detection scope is Text, and Save goes through', async () => {
        const onSave = vi.fn();
        renderBuilder({
          showMask: true,
          definition,
          guardrail: storedScope('Files', { $actionType: 'mask' }),
          onSave,
        });
        clickSave();
        await screen.findByText(ERROR);

        fireEvent.click(screen.getByRole('combobox', { name: /Detection scope/ }));
        fireEvent.click(await screen.findByRole('option', { name: 'Text only' }));

        await waitFor(() => expect(screen.queryByText(ERROR)).not.toBeInTheDocument());
        expect(save(onSave).validatorParameters).toContainEqual({
          $parameterType: 'enum',
          id: 'detectionScope',
          value: 'Text',
        });
      });

      it('lets mask save with Text, or with no detection scope at all', () => {
        const onSave = vi.fn();
        const { unmount } = renderBuilder({
          showMask: true,
          definition,
          guardrail: storedScope('Text', { $actionType: 'mask' }),
          onSave,
        });
        expect(save(onSave).action).toEqual({ $actionType: 'mask' });
        unmount();

        const onSaveWithout = vi.fn();
        renderBuilder({
          showMask: true,
          guardrail: makeGuardrail({ action: { $actionType: 'mask' } }),
          onSave: onSaveWithout,
        });
        expect(save(onSaveWithout).action).toEqual({ $actionType: 'mask' });
      });

      it('leaves other actions free to read files', () => {
        const onSave = vi.fn();
        renderBuilder({
          showMask: true,
          definition,
          guardrail: storedScope('Both', { $actionType: 'log', severityLevel: 'Info' }),
          onSave,
        });

        expect(save(onSave).action.$actionType).toBe('log');
      });

      it('appears after switching to mask while files are read, and takes its copy from labels', async () => {
        const onSave = vi.fn();
        renderBuilder({
          showMask: true,
          definition,
          guardrail: storedScope('Files', { $actionType: 'log', severityLevel: 'Info' }),
          labels: { maskDetectionScopeTextOnlyError: 'Text only for masking.' },
          onSave,
        });

        await pickAction('Mask');
        clickSave();

        expect(onSave).not.toHaveBeenCalled();
        expect(await screen.findByText('Text only for masking.')).toBeInTheDocument();
      });
    });

    it('takes the hint from labels', () => {
      renderBuilder({
        guardrail: makeGuardrail({ action: { $actionType: 'mask' } }),
        labels: { scopeLlmMaskDisabledHint: 'Masked upstream.' },
      });

      expect(screen.getByText('Masked upstream.')).toBeInTheDocument();
    });

    it('has no accessibility violations with mask selected', async () => {
      const { container } = renderBuilder({
        showMask: true,
        guardrail: makeGuardrail({ action: { $actionType: 'mask' } }),
      });

      expect(screen.getByText(HINT)).toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('user confirmation action', () => {
    it('is offered only with showUserConfirmation, and saves only the tools', async () => {
      const onSave = vi.fn();
      const props = {
        availableToolNames: ['search'],
        guardrail: makeGuardrail({
          selector: { scopes: ['Agent', 'Llm', 'Tool'], matchNames: ['search'] },
        }),
        onSave,
      };
      const { unmount } = renderBuilder(props);
      expect(await actionOptions()).toEqual(['Log', 'Block', 'Escalate']);
      unmount();

      renderBuilder({ ...props, showUserConfirmation: true });
      await pickAction('User confirmation');

      expect(llmChip()).toBeDisabled();
      expect(screen.getByText('User confirmation works only on tools.')).toBeInTheDocument();
      expect(
        screen.getByText(/Saving removes this guardrail's protection from: Agent, LLM calls\./)
      ).toBeInTheDocument();
      const saved = save(onSave);
      expect(saved.action).toEqual({ $actionType: 'userConfirmation' });
      expect(saved.selector).toEqual({ scopes: ['Tool'], matchNames: ['search'] });
    });

    it.each<[string, Partial<GuardrailBuilderProps>]>([
      ['on an agent without tools', { availableToolNames: [] }],
      ['for harmful content', { definition: makeDef({ validator: 'harmful_content' }) }],
      ['for prompt injection', { definition: makeDef({ validator: 'prompt_injection' }) }],
      ['for user prompt attacks', { definition: makeDef({ validator: 'user_prompt_attacks' }) }],
    ])('is not offered %s', async (_, props) => {
      renderBuilder({
        showUserConfirmation: true,
        availableToolNames: ['search'],
        allowedActionTypes: ['userConfirmation', 'block'],
        ...props,
      });

      expect(actionType()).toHaveTextContent('Block');
      expect(await actionOptions()).toEqual(['Block']);
    });

    describe('for a classifier', () => {
      const ERROR = /^User confirmation can't be used with/;
      const renderClassifier = (question: string, onSave = vi.fn()) => {
        renderBuilder({
          showUserConfirmation: true,
          scope: 'Tool',
          definition: makeDef({
            validator: 'classifier',
            parameters: [
              {
                id: 'selectedQuestions',
                type: 'enum-list',
                label: 'Predefined questions',
                required: false,
                options: ['pii_contact_information', 'injection_jailbreak', 'harmful_hate'],
              },
            ],
          }),
          guardrail: makeGuardrail({
            selector: { scopes: ['Tool'], matchNames: ['search'] },
            validatorParameters: [
              { $parameterType: 'enum-list', id: 'selectedQuestions', value: [question] },
            ],
          }),
          onSave,
        });
        return onSave;
      };

      it.each([
        'harmful_hate',
        'injection_jailbreak',
      ])('is not offered with %s', async (question) => {
        renderClassifier(question);

        expect(await actionOptions()).toEqual(['Log', 'Block', 'Escalate']);
      });

      it('blocks Save once such a question joins one that allows it', async () => {
        const onSave = renderClassifier('pii_contact_information');
        await pickAction('User confirmation');
        const jailbreak = screen.getByRole('button', { name: 'injection_jailbreak' });

        fireEvent.click(jailbreak);
        fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
        await screen.findByText(ERROR);
        expect(onSave).not.toHaveBeenCalled();

        fireEvent.click(jailbreak);
        await waitFor(() => expect(screen.queryByText(ERROR)).not.toBeInTheDocument());
        expect(save(onSave).action).toEqual({ $actionType: 'userConfirmation' });
      });
    });
  });

  describe('fail & retry action', () => {
    const HINT = 'Fail & retry works only on tools.';
    const WARNING = /Saving removes this guardrail's protection from: Agent, LLM calls\./;
    const ERROR = 'Enter a whole number from 2 to 10';
    const agentChip = () => screen.getByRole('button', { name: 'Agent' });
    const attempts = () => screen.getByRole('spinbutton', { name: 'Block after failed attempts' });
    const everyScope = () =>
      makeGuardrail({
        selector: { scopes: ['Agent', 'Llm', 'Tool'], matchNames: ['search'] },
      });
    const savedAction = (maxFailedAttempts = 5) =>
      makeGuardrail({
        action: { $actionType: 'failAndRetry', maxFailedAttempts },
        selector: { scopes: ['Tool'], matchNames: ['search'] },
      });

    it('is offered only with showFailAndRetry', async () => {
      const { unmount } = renderBuilder({ availableToolNames: ['search'] });
      expect(await actionOptions()).toEqual(['Log', 'Block', 'Escalate']);
      unmount();

      renderBuilder({ availableToolNames: ['search'], showFailAndRetry: true });
      expect(await actionOptions()).toEqual(['Log', 'Block', 'Fail & retry', 'Escalate']);
    });

    it.each<[string, Partial<GuardrailBuilderProps>]>([
      ['opened from an LLM call', { scope: 'Llm', availableToolNames: ['search'] }],
      ['on an agent without tools', { availableToolNames: [] }],
      [
        'for a validator that does not check tools',
        {
          availableToolNames: ['search'],
          definition: makeDef({ allowedScopes: ['Agent', 'Llm'] }),
        },
      ],
      [
        'from a tool, for a validator that does not check tools',
        { scope: 'Tool', definition: makeDef({ allowedScopes: ['Agent', 'Llm'] }) },
      ],
    ])('is not offered %s', async (_, props) => {
      renderBuilder({
        showFailAndRetry: true,
        allowedActionTypes: ['failAndRetry', 'block'],
        ...props,
      });

      // A new guardrail skips it when picking its first allowed action.
      expect(actionType()).toHaveTextContent('Block');
      expect(await actionOptions()).toEqual(['Block']);
    });

    it('leaves only tools once selected, warning that the other scopes lose protection', async () => {
      const onSave = vi.fn();
      renderBuilder({
        showFailAndRetry: true,
        availableToolNames: ['search'],
        guardrail: everyScope(),
        onSave,
      });
      expect(screen.queryByText(WARNING)).not.toBeInTheDocument();

      await pickAction('Fail & retry');

      for (const chip of [agentChip(), llmChip()]) {
        expect(chip).toHaveAttribute('aria-pressed', 'false');
        expect(chip).toBeDisabled();
      }
      expect(screen.getByText(HINT)).toBeInTheDocument();
      expect(screen.getByText(WARNING)).toBeInTheDocument();
      const saved = save(onSave);
      expect(saved.action).toEqual({ $actionType: 'failAndRetry', maxFailedAttempts: 3 });
      expect(saved.selector).toEqual({ scopes: ['Tool'], matchNames: ['search'] });
    });

    // A tool node shows no scope chips, so scopes that stayed dropped would go unnoticed.
    it('brings the scopes back when another action replaces it, from a tool node too', async () => {
      const onSave = vi.fn();
      const guardrail = everyScope();
      renderBuilder({ showFailAndRetry: true, scope: 'Tool', guardrail, onSave });

      await pickAction('Fail & retry');
      expect(screen.getByText(WARNING)).toBeInTheDocument();
      await pickAction('Log');

      expect(screen.queryByText(WARNING)).not.toBeInTheDocument();
      expect(save(onSave).selector).toEqual(guardrail.selector);
    });

    it('blocks Save until a tool is picked when Agent was the only scope', async () => {
      const onSave = vi.fn();
      renderBuilder({ showFailAndRetry: true, availableToolNames: ['search'], onSave });

      await pickAction('Fail & retry');
      expect(screen.queryByText(/removes this guardrail's protection/)).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
      expect(onSave).not.toHaveBeenCalled();
      expect(screen.getByText('At least one scope is required')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Tools' }));
      expect(save(onSave).selector).toEqual({ scopes: ['Tool'], matchNames: ['search'] });

      await pickAction('Log');
      expect(agentChip()).toHaveAttribute('aria-pressed', 'true');
    });

    it('opens a saved action without showFailAndRetry and saves the edited number', () => {
      const onSave = vi.fn();
      renderBuilder({ availableToolNames: ['search'], guardrail: savedAction(), onSave });

      expect(actionType()).toHaveTextContent('Fail & retry');
      expect(attempts()).toHaveValue(5);
      fireEvent.change(attempts(), { target: { value: '4' } });

      expect(save(onSave).action).toEqual({ $actionType: 'failAndRetry', maxFailedAttempts: 4 });
    });

    it.each(['', '1', '11', '2.5'])('blocks Save on "%s" failed attempts', (value) => {
      const onSave = vi.fn();
      renderBuilder({ availableToolNames: ['search'], guardrail: savedAction(), onSave });

      fireEvent.change(attempts(), { target: { value } });
      expect(screen.queryByText(ERROR)).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

      expect(onSave).not.toHaveBeenCalled();
      expect(screen.getByText(ERROR)).toBeInTheDocument();
      fireEvent.change(attempts(), { target: { value: '10' } });
      expect(screen.queryByText(ERROR)).not.toBeInTheDocument();
    });

    it('has no accessibility violations with its warning and error on screen', async () => {
      const { container } = renderBuilder({
        availableToolNames: ['search'],
        guardrail: { ...everyScope(), action: savedAction(1).action },
      });
      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

      expect(screen.getByText(WARNING)).toBeInTheDocument();
      expect(screen.getByText(ERROR)).toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('host errors override', () => {
    it('displays host errors immediately and gates Save', () => {
      const onSave = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Agent"
          guardrail={makeGuardrail()}
          errors={{ name: 'Backend rejected this name' }}
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      expect(screen.getByText('Backend rejected this name')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
      expect(onSave).not.toHaveBeenCalled();
    });

    it('lets the host message win over the internal one per field', () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Agent"
          guardrail={makeGuardrail({ name: '' })}
          errors={{ name: 'Host-specific message' }}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
      expect(screen.getByText('Host-specific message')).toBeInTheDocument();
      expect(screen.queryByText('Guardrail name is required')).not.toBeInTheDocument();
    });
  });

  describe('BYOG guardrails', () => {
    const makeByoDef = (overrides?: Partial<GuardrailDefinition>): GuardrailDefinition =>
      makeDef({
        validator: 'vendor_validator',
        displayName: 'Vendor PII',
        byoValidatorName: 'my-pii',
        ...overrides,
      });

    it('persists the byo sentinel and validator name on save', () => {
      const onSave = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeByoDef()}
          scope="Agent"
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

      expect(onSave).toHaveBeenCalledTimes(1);
      const saved = onSave.mock.calls[0][0] as GuardrailBuilderValue;
      expect(saved.validatorType).toBe('byo');
      expect(saved.byoValidatorName).toBe('my-pii');
    });

    it('names the title by the configuration with byoDisplay', () => {
      const { unmount } = render(
        <GuardrailBuilder
          open
          definition={makeByoDef()}
          scope="Agent"
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );
      expect(screen.getByRole('heading', { name: 'Add Vendor PII guardrail' })).toBeInTheDocument();
      unmount();

      render(
        <GuardrailBuilder
          open
          definition={makeByoDef()}
          scope="Agent"
          guardrail={makeGuardrail({ byoValidatorName: 'my-pii' })}
          byoDisplay
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );
      expect(screen.getByRole('heading', { name: 'Edit my-pii guardrail' })).toBeInTheDocument();
      // The type field still names the validator.
      expect(screen.getByLabelText('Guardrail type')).toHaveValue('Vendor PII');
    });

    it('renders the connector as a read-only Provider field with providerField', () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeByoDef({ byoConnectorName: 'Acme Guard' })}
          scope="Agent"
          providerField
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      const provider = screen.getByLabelText('Provider');
      expect(provider).toHaveValue('Acme Guard');
      expect(provider).toBeDisabled();
      // Above the name, where Flow's legacy builder puts it.
      expect(
        provider.compareDocumentPosition(screen.getByLabelText(/guardrail name/i)) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
    });

    it('renders no Provider field without providerField or without a connector', () => {
      const { unmount } = render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeByoDef({ byoConnectorName: 'Acme Guard' })}
          scope="Agent"
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );
      expect(screen.queryByLabelText('Provider')).not.toBeInTheDocument();
      unmount();

      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Agent"
          providerField
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );
      expect(screen.queryByLabelText('Provider')).not.toBeInTheDocument();
    });

    it('does not stamp byo fields for a UiPath-managed definition', () => {
      const onSave = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Agent"
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

      const saved = onSave.mock.calls[0][0] as GuardrailBuilderValue;
      expect(saved.validatorType).toBe('pii_detection');
      expect(saved.byoValidatorName).toBeUndefined();
    });

    it('drops optional params left empty on save but keeps filled ones', () => {
      const onSave = vi.fn();
      const definition = makeByoDef({
        parameters: [
          {
            id: 'optionalText',
            type: 'text',
            label: 'Optional text',
            required: false,
            defaultValue: '',
          },
          {
            id: 'strictMode',
            type: 'boolean',
            label: 'Strict mode',
            required: false,
            defaultValue: true,
          },
        ],
      });
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={definition}
          scope="Agent"
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

      const saved = onSave.mock.calls[0][0] as GuardrailBuilderValue;
      expect(saved.validatorParameters).toEqual([
        { $parameterType: 'boolean', id: 'strictMode', value: true },
      ]);
    });

    it('renders a toggle for boolean params and persists the flipped value', () => {
      const onSave = vi.fn();
      const definition = makeByoDef({
        parameters: [
          {
            id: 'strictMode',
            type: 'boolean',
            label: 'Strict mode',
            required: false,
            defaultValue: false,
          },
        ],
      });
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={definition}
          scope="Agent"
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('switch', { name: /strict mode/i }));
      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

      const saved = onSave.mock.calls[0][0] as GuardrailBuilderValue;
      expect(saved.validatorParameters).toEqual([
        { $parameterType: 'boolean', id: 'strictMode', value: true },
      ]);
    });
  });

  describe('required map-enum validation', () => {
    it('does not call onSave when a required map-enum param is empty', () => {
      const onSave = vi.fn();
      const definition = makeDef({
        parameters: [
          {
            id: 'thresholds',
            type: 'map-enum',
            label: 'Thresholds',
            required: true,
            defaultValue: {},
            keySource: 'entities',
            min: 0,
            max: 1,
            step: 0.1,
          },
        ],
      });
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={definition}
          scope="Agent"
          guardrail={makeGuardrail({
            validatorParameters: [{ $parameterType: 'map-enum', id: 'thresholds', value: {} }],
          })}
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
      expect(onSave).not.toHaveBeenCalled();
    });

    // The editor keeps rows for deselected keys on purpose, while the save path prunes them
    // through syncMapEnumParameters. Validating the raw values let a required map look filled
    // by a stale key and then persist as {}.
    it('does not call onSave when a required map-enum holds only deselected keys', () => {
      const onSave = vi.fn();
      const definition = makeDef({
        parameters: [
          {
            id: 'entities',
            type: 'enum-list',
            label: 'Entities',
            required: false,
            defaultValue: [],
            options: ['Email', 'Phone'],
          },
          {
            id: 'thresholds',
            type: 'map-enum',
            label: 'Thresholds',
            required: true,
            defaultValue: {},
            keySource: 'entities',
            min: 0,
            max: 1,
          },
        ],
      });

      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={definition}
          scope="Agent"
          guardrail={makeGuardrail({
            validatorParameters: [
              // Nothing selected, but a threshold left over from a previous selection.
              { $parameterType: 'enum-list', id: 'entities', value: [] },
              { $parameterType: 'map-enum', id: 'thresholds', value: { Email: 0.5 } },
            ],
          })}
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
      expect(onSave).not.toHaveBeenCalled();
    });
  });

  // An unbounded threshold map gets 0..1 arrows from the editor and nothing else, as in both
  // legacy editors; only bounds the definition states block Save.
  describe('threshold map bounds from the definitions layer', () => {
    function renderEnriched(wire: GuardrailDefinitionWire, entity: string, value: number) {
      const [definition] = enrichGuardrailDefinitions([wire]);
      if (!definition) throw new Error('expected one enriched definition');
      const [entities, thresholds] = definition.parameters;
      if (!entities || !thresholds) throw new Error('expected a key list and a threshold map');
      const onSave = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={definition}
          scope="Llm"
          guardrail={makeGuardrail({
            selector: { scopes: ['Llm'] },
            validatorType: definition.validator,
            validatorParameters: [
              { $parameterType: 'enum-list', id: entities.id, value: [entity] },
              { $parameterType: 'map-enum', id: thresholds.id, value: { [entity]: value } },
            ],
          })}
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );
      return onSave;
    }

    it('limits the arrows of an unbounded map to 0..1 but saves a value typed past it', () => {
      const onSave = renderEnriched(PII_DETECTION_WIRE, 'Email', 0.8);
      const input = screen.getByRole('spinbutton');
      expect(input).toHaveAttribute('min', '0');
      expect(input).toHaveAttribute('max', '1');
      expect(input).toHaveAttribute('step', '0.1');

      fireEvent.change(input, { target: { value: '14' } });
      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

      expect(screen.queryByText('Value is out of range')).not.toBeInTheDocument();
      const saved = onSave.mock.calls[0]?.[0] as GuardrailBuilderValue;
      expect(saved.validatorParameters).toContainEqual({
        $parameterType: 'map-enum',
        id: 'entityThresholds',
        value: { Email: 14 },
      });
    });

    it('blocks Save on a bound the definition states', () => {
      const onSave = renderEnriched(HARMFUL_CONTENT_WIRE, 'Hate', 2);

      fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '8' } });
      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

      expect(onSave).not.toHaveBeenCalled();
      expect(screen.getAllByText('Value is out of range').length).toBeGreaterThan(0);
    });

    it('gives sentiment, which states no bounds either, the same 0..1 arrows', () => {
      renderEnriched(SENTIMENT_WIRE, 'Negative', 0.7);
      const input = screen.getByRole('spinbutton', { name: 'Confidence thresholds: Negative' });

      expect(input).toHaveAttribute('min', '0');
      expect(input).toHaveAttribute('max', '1');
      expect(input).toHaveAttribute('step', '0.1');
    });
  });

  // Sentiment needs no editor of its own: two enum-lists and a map-enum keyed by the first.
  describe('sentiment', () => {
    it('adds one with its defaults through the existing editors', () => {
      const [definition] = enrichGuardrailDefinitions([SENTIMENT_WIRE]);
      if (!definition) throw new Error('expected one enriched definition');
      const onSave = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={definition}
          scope="Llm"
          defaultName="Sentiment 1"
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      expect(
        screen.getByRole('spinbutton', { name: 'Confidence thresholds: Negative' })
      ).toHaveValue(0.5);
      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

      const saved = onSave.mock.calls[0]?.[0] as GuardrailBuilderValue;
      expect(saved.validatorParameters).toEqual([
        { $parameterType: 'enum-list', id: 'sentiments', value: ['Negative'] },
        { $parameterType: 'map-enum', id: 'sentimentThresholds', value: { Negative: 0.5 } },
        { $parameterType: 'enum-list', id: 'language', value: ['en'] },
      ]);
    });
  });

  describe('ancestor form safety', () => {
    // Mounted `inline` inside a host's <form>, Enter in one of the builder's own single-line
    // inputs would trigger the host's implicit submission, skipping handleSave's validation
    // and callbacks entirely. The nested MetadataForm guards only the fields it owns.
    // Asserts the mechanism, not the symptom: the test environment does not implement a
    // form's implicit submission, so checking that a host onSubmit went uncalled would pass
    // with or without the guard. Cancelling the keydown is what actually stops the browser
    // from submitting, so that is what is pinned.
    it('cancels Enter in its own single-line inputs so an ancestor form cannot submit', () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Agent"
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      const name = screen.getByLabelText(/name/i);
      const enter = new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
      });
      name.dispatchEvent(enter);
      expect(enter.defaultPrevented).toBe(true);
    });

    it('leaves Enter alone in a textarea, which needs it for newlines', () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Agent"
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      const description = screen.getByLabelText(/description/i);
      const enter = new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
      });
      description.dispatchEvent(enter);
      expect(enter.defaultPrevented).toBe(false);
    });
  });

  describe('malformed persisted parameters', () => {
    // The edit path is the only one that receives wire data. A persisted text-list of null hit
    // `param.value.filter(...)` in the guardrailResult memo and threw *during render*, so the
    // builder never mounted at all.
    it('mounts when a persisted text-list arrives as null', () => {
      const definition = makeDef({
        parameters: [
          {
            id: 'positiveExamples',
            type: 'text-list',
            label: 'Positive examples',
            required: true,
            defaultValue: [],
          },
        ],
      });

      expect(() =>
        render(
          <GuardrailBuilder
            open
            inline
            hideHeader
            definition={definition}
            scope="Agent"
            guardrail={makeGuardrail({
              validatorParameters: [
                { $parameterType: 'text-list', id: 'positiveExamples', value: null } as never,
              ],
            })}
            onSave={vi.fn()}
            onCancel={vi.fn()}
          />
        )
      ).not.toThrow();

      expect(screen.getByText('Positive examples')).toBeInTheDocument();
    });

    it('gates Save on a required parameter whose persisted value was malformed', () => {
      const onSave = vi.fn();
      const definition = makeDef({
        parameters: [
          {
            id: 'positiveExamples',
            type: 'text-list',
            label: 'Positive examples',
            required: true,
            defaultValue: [],
          },
        ],
      });

      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={definition}
          scope="Agent"
          guardrail={makeGuardrail({
            validatorParameters: [
              { $parameterType: 'text-list', id: 'positiveExamples', value: null } as never,
            ],
          })}
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
      expect(onSave).not.toHaveBeenCalled();
    });
  });

  describe('host sidecar parameters', () => {
    // Overrides write sidecars through onParametersChange; they have no definition here, so the
    // save path must not reach into their shape. Dispatching on the wire discriminator alone
    // did, and a sidecar carrying a malformed text-list crashed the memo during render.
    it('mounts with a malformed sidecar that shares a known discriminator', () => {
      const definition = makeDef({
        parameters: [
          { id: 'guardrailText', type: 'text', label: 'Rule', required: false, defaultValue: '' },
        ],
      });

      expect(() =>
        render(
          <GuardrailBuilder
            open
            inline
            hideHeader
            definition={definition}
            scope="Agent"
            guardrail={makeGuardrail({
              validatorParameters: [
                { $parameterType: 'text', id: 'guardrailText', value: 'ok' },
                // No definition for this id — a model picker's connection metadata, say.
                { $parameterType: 'text-list', id: 'connectionMeta', value: null } as never,
              ],
            })}
            onSave={vi.fn()}
            onCancel={vi.fn()}
          />
        )
      ).not.toThrow();
    });
  });

  describe('multiple instances', () => {
    // The public API supports inline panels, so two builders can share a document. Any constant
    // control id duplicates, and `htmlFor` then binds a label to whichever instance rendered
    // first.
    //
    // The assertion is deliberately "nothing in the container repeats", with a single explicit
    // exclusion, rather than an allow-list of id shapes. The previous version filtered on a
    // pattern and so silently stepped over `severity-level`, `block-reason` and
    // `ootb-enable-evals` — the very ids it was meant to catch. An exclusion list fails loudly
    // when a new control is added; an allow-list quietly stops covering it.
    it('renders no duplicate ids across two inline builders', () => {
      // Real parameters, so MetadataForm actually mounts — the previous test used an empty
      // definition and never exercised it at all.
      const definition = makeDef({
        parameters: [
          {
            id: 'threshold',
            type: 'number',
            label: 'Threshold',
            required: false,
            defaultValue: 0.5,
          },
          { id: 'guardrailText', type: 'text', label: 'Rule', required: false, defaultValue: '' },
        ],
      });

      const instance = () => (
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={definition}
          scope="Agent"
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );
      const { container } = render(
        <>
          {instance()}
          {instance()}
        </>
      );

      // MetadataForm derives a field's DOM id from its schema field name (`def.id`), so the
      // parameter editors legitimately repeat across instances. That is apollo-wind's id scheme
      // and cannot be namespaced here without breaking the name-to-value mapping.
      const metadataFormOwned = new Set(definition.parameters.map((param) => param.id));

      const ids = [...container.querySelectorAll('[id]')]
        .map((el) => el.id)
        .filter((id) => !metadataFormOwned.has(id));

      const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
      expect(duplicates).toEqual([]);

      // And every label resolves to exactly one control.
      for (const label of container.querySelectorAll('label[for]')) {
        const target = label.getAttribute('for');
        if (target && !metadataFormOwned.has(target)) {
          expect(container.querySelectorAll(`[id="${target}"]`)).toHaveLength(1);
        }
      }
    });
  });

  describe('layout options', () => {
    it('renders the evals toggle in the footer when evalsTogglePlacement is footer', () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Agent"
          evalsTogglePlacement="footer"
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      const toggle = screen.getByRole('switch', { name: /enable guardrail for evaluations/i });
      const footer = toggle.closest('div.border-t');
      expect(footer).not.toBeNull();
    });

    it('renders the evals toggle in the form by default', () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Agent"
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      const toggle = screen.getByRole('switch', { name: /enable guardrail for evaluations/i });
      expect(toggle.closest('[data-slot="guardrail-builder"]')).not.toBeNull();
    });

    it('renders no evals toggle with evalsTogglePlacement none, and saves the flag unchanged', () => {
      const onSave = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Tool"
          guardrail={makeGuardrail({ enabledForEvals: false })}
          evalsTogglePlacement="none"
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      expect(
        screen.queryByRole('switch', { name: /enable guardrail for evaluations/i })
      ).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ enabledForEvals: false }));
    });

    it('renders a custom title node when provided', () => {
      render(
        <GuardrailBuilder
          open
          inline
          definition={makeDef()}
          scope="Agent"
          title={<span data-testid="custom-title">Fancy title</span>}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      expect(screen.getByTestId('custom-title')).toBeInTheDocument();
    });

    it('computes the Add title from the definition display name', () => {
      render(
        <GuardrailBuilder
          open
          inline
          definition={makeDef()}
          scope="Agent"
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );
      expect(screen.getByText('Add PII Detection guardrail')).toBeInTheDocument();
    });
  });

  describe('form interactions', () => {
    it('saves edited name, description, evals flag, and scope selection', () => {
      const onSave = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Agent"
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.change(screen.getByLabelText(/guardrail name/i), { target: { value: 'Renamed' } });
      fireEvent.change(screen.getByLabelText(/guardrail description/i), {
        target: { value: 'Why it exists' },
      });
      fireEvent.click(screen.getByRole('switch', { name: /enable guardrail for evaluations/i }));
      fireEvent.click(screen.getByText('LLM calls'));
      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

      expect(onSave).toHaveBeenCalledTimes(1);
      const saved = onSave.mock.calls[0][0] as GuardrailBuilderValue;
      expect(saved.name).toBe('Renamed');
      expect(saved.description).toBe('Why it exists');
      expect(saved.enabledForEvals).toBe(false);
      expect(saved.selector.scopes).toEqual(['Agent', 'Llm']);
      expect(saved.id).toMatch(UUID_V4);
    });

    it('calls onSaveAsNew with the current value under a fresh id when valid', () => {
      const onSaveAsNew = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Tool"
          guardrail={makeGuardrail()}
          onSave={vi.fn()}
          onSaveAsNew={onSaveAsNew}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /save as new/i }));
      expect(onSaveAsNew).toHaveBeenCalledTimes(1);
      expect((onSaveAsNew.mock.calls[0][0] as GuardrailBuilderValue).name).toBe('My PII guardrail');
      expect((onSaveAsNew.mock.calls[0][0] as GuardrailBuilderValue).id).toMatch(UUID_V4);
    });

    it('blocks onSaveAsNew and surfaces errors when invalid', () => {
      const onSaveAsNew = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Tool"
          guardrail={makeGuardrail({ name: '' })}
          onSave={vi.fn()}
          onSaveAsNew={onSaveAsNew}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /save as new/i }));
      expect(onSaveAsNew).not.toHaveBeenCalled();
      expect(screen.getByText('Guardrail name is required')).toBeInTheDocument();
    });

    it('merges host parameter errors into the validator form', () => {
      const definition = makeDef({
        parameters: [
          { id: 'prompt', type: 'text', label: 'Prompt', required: false, defaultValue: 'ok' },
        ],
      });
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={definition}
          scope="Agent"
          guardrail={makeGuardrail({
            validatorParameters: [{ $parameterType: 'text', id: 'prompt', value: 'ok' }],
          })}
          errors={{ parameters: { prompt: 'Backend rejected this prompt' } }}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      expect(screen.getByText('Backend rejected this prompt')).toBeInTheDocument();
    });

    it('renders the mixed-scopes banner from otherAppliedScopes', () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Tool"
          guardrail={makeGuardrail()}
          otherAppliedScopes={{ scopes: ['Agent'], tools: ['Other tool'] }}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      expect(screen.getByText('This guardrail is also applied to:')).toBeInTheDocument();
      expect(screen.getByText('Other tool')).toBeInTheDocument();
    });

    it('passes the escalate slots through to the action section', () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Agent"
          guardrail={makeGuardrail({
            action: {
              $actionType: 'escalate',
              app: { id: '', version: '', name: '' },
              recipient: { type: 1, value: '', displayName: '' },
            },
          })}
          renderRecipientSearch={() => <div data-testid="host-directory-search" />}
          renderAppPicker={() => <div data-testid="host-app-picker" />}
          escalateHelp={<p data-testid="host-help" />}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      expect(screen.getByTestId('host-directory-search')).toBeInTheDocument();
      expect(screen.getByTestId('host-app-picker')).toBeInTheDocument();
      expect(screen.getByTestId('host-help')).toBeInTheDocument();
    });

    it('locks the recipient type with recipientTypeDisabled', () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Agent"
          guardrail={makeGuardrail({
            action: {
              $actionType: 'escalate',
              app: { id: '', version: '', name: '' },
              recipient: { type: 2, value: 'g1', displayName: 'Reviewers' },
            },
          })}
          recipientTypeDisabled
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      const recipientType = screen.getByRole('combobox', { name: /assign to/i });
      expect(recipientType).toBeDisabled();
      expect(recipientType).toHaveTextContent('Group');
    });

    it('locks a single allowed scope with lockSingleScope', () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef({ allowedScopes: ['Agent'] })}
          scope="Agent"
          lockSingleScope
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      expect(screen.getByRole('button', { name: 'Agent' })).toBeDisabled();
    });

    it('offers only allowedActionTypes and starts a new guardrail on the first', async () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Agent"
          allowedActionTypes={['block', 'escalate']}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      const actionType = screen.getByRole('combobox', { name: /action type/i });
      expect(actionType).toHaveTextContent('Block');
      fireEvent.click(actionType);
      await screen.findAllByRole('option');
      expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
        'Block',
        'Escalate',
      ]);
    });

    it('takes no filter in allowedActionTypes, since it has no filter field picker', () => {
      // Type-level: a new guardrail would otherwise start on a filter action nobody can edit.
      expectTypeOf<
        NonNullable<GuardrailBuilderProps['allowedActionTypes']>[number]
      >().toEqualTypeOf<
        'log' | 'block' | 'failAndRetry' | 'userConfirmation' | 'escalate' | 'mask'
      >();
    });

    it('keeps an edited guardrail on its stored action whatever is allowed', () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Agent"
          guardrail={makeGuardrail({ action: { $actionType: 'log', severityLevel: 'Error' } })}
          allowedActionTypes={['block']}
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      expect(screen.getByRole('combobox', { name: /action type/i })).toHaveTextContent('Log');
    });

    it('shows the log severity select by default', () => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Llm"
          defaultName="PII 1"
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      expect(screen.getByRole('combobox', { name: /severity level/i })).toBeInTheDocument();
    });

    it('hides the log severity select with hideLogSeverity and saves the default severity', () => {
      const onSave = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Llm"
          defaultName="PII 1"
          hideLogSeverity
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      expect(screen.getByRole('combobox', { name: /action type/i })).toHaveTextContent('Log');
      expect(screen.queryByRole('combobox', { name: /severity level/i })).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({ action: { $actionType: 'log', severityLevel: 'Info' } })
      );
    });

    it('saves an edited guardrail with its stored severity under hideLogSeverity', () => {
      const onSave = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Llm"
          guardrail={makeGuardrail({
            selector: { scopes: ['Llm'] },
            action: { $actionType: 'log', severityLevel: 'Error' },
          })}
          hideLogSeverity
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      expect(screen.queryByRole('combobox', { name: /severity level/i })).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({ action: { $actionType: 'log', severityLevel: 'Error' } })
      );
    });

    it('renders the action section by default', () => {
      const { container } = render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Llm"
          defaultName="PII 1"
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      expect(container.querySelector('[data-slot="guardrail-action-section"]')).not.toBeNull();
      expect(screen.getByRole('combobox', { name: /action type/i })).toBeInTheDocument();
    });

    it('hides the action section with hideAction and saves the default action', () => {
      const onSave = vi.fn();
      const onSaveAsNew = vi.fn();
      const { container } = render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Llm"
          defaultName="PII 1"
          hideAction
          onSave={onSave}
          onSaveAsNew={onSaveAsNew}
          onCancel={vi.fn()}
        />
      );

      expect(container.querySelector('[data-slot="guardrail-action-section"]')).toBeNull();
      expect(screen.queryByRole('combobox', { name: /action type/i })).not.toBeInTheDocument();
      // The separator only divides the action from the fields above it.
      expect(container.querySelector('[data-slot="separator"]')).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'PII 1',
          action: { $actionType: 'log', severityLevel: 'Info' },
          enabledForEvals: true,
        })
      );

      fireEvent.click(screen.getByRole('button', { name: /save as new/i }));
      expect(onSaveAsNew).toHaveBeenCalledWith(
        expect.objectContaining({ action: { $actionType: 'log', severityLevel: 'Info' } })
      );
    });

    it('does not let a hidden, invalid action block Save', () => {
      const onSave = vi.fn();
      const action = { $actionType: 'block', reason: ' ' } as const;
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Llm"
          guardrail={makeGuardrail({ selector: { scopes: ['Llm'] }, action })}
          hideAction
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ action }));
    });

    it('still blocks Save on an invalid action it shows', () => {
      const onSave = vi.fn();
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Llm"
          guardrail={makeGuardrail({
            selector: { scopes: ['Llm'] },
            action: { $actionType: 'block', reason: ' ' },
          })}
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSave).not.toHaveBeenCalled();
    });

    it('saves a recipient type it does not model unchanged', () => {
      const onSave = vi.fn();
      // Agents' ArgumentEmail, passed in with a cast as the host does.
      const recipient = { type: 7, argumentName: 'reviewerEmail' };
      const guardrail = makeGuardrail({
        action: {
          $actionType: 'escalate',
          app: { id: 'app1', version: '1', name: 'App' },
          recipient: recipient as unknown as GuardrailEscalateRecipient,
        },
      });
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef()}
          scope="Tool"
          guardrail={guardrail}
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({ action: expect.objectContaining({ recipient }) })
      );
    });

    it('renders in modal mode with a dialog', () => {
      render(
        <GuardrailBuilder
          open
          definition={makeDef()}
          scope="Agent"
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('Add PII Detection guardrail')).toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('has no accessibility violations on a full definition', async () => {
      const definition = makeDef({
        usageNote: 'Runs on every LLM call.',
        parameters: [
          {
            id: 'prompt',
            type: 'text',
            label: 'Prompt',
            required: true,
            defaultValue: 'check tone',
          },
          {
            id: 'strict',
            type: 'boolean',
            label: 'Strict mode',
            required: false,
            defaultValue: true,
          },
        ],
      });
      const { container } = render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={definition}
          scope="Agent"
          onSave={vi.fn()}
          onCancel={vi.fn()}
        />
      );

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});

describe('renderParameter passthrough', () => {
  it('forwards renderParameter to the internal validator form', () => {
    const def = makeDef({
      parameters: [
        {
          id: 'model',
          type: 'enum',
          label: 'Judge model',
          required: true,
          defaultValue: '',
          options: ['gpt-4o'],
        },
      ],
    });

    render(
      <GuardrailBuilder
        open
        inline
        definition={def}
        scope="Agent"
        onSave={() => {}}
        onCancel={() => {}}
        renderParameter={(ctx) =>
          ctx.definition.id === 'model' ? <div data-testid="host-picker" /> : undefined
        }
      />
    );

    expect(screen.getByTestId('host-picker')).toBeInTheDocument();
    // The default enum select for the overridden parameter must not render.
    expect(screen.queryByRole('combobox', { name: /Judge model/ })).not.toBeInTheDocument();
  });
});

// The classifier stores a threshold only for a question the user tuned, and a question with no
// entry runs at the backend's 0.5. Filling the gap the way a rendered map's rows are filled
// (default, then `min`) would save 0 and flag every payload.
describe('a threshold map the host renders', () => {
  const HOST_IDS = ['selectedQuestions', 'questionThresholds', 'questions', 'modelVendor', 'model'];

  function saveClassifier(overrideParameterIds?: readonly string[]) {
    const [definition] = enrichGuardrailDefinitions([CLASSIFIER_WIRE]);
    if (!definition) throw new Error('expected one enriched definition');
    const onSave = vi.fn();
    render(
      <GuardrailBuilder
        open
        inline
        hideHeader
        definition={definition}
        scope="Llm"
        guardrail={makeGuardrail({
          selector: { scopes: ['Llm'] },
          validatorType: 'classifier',
          validatorParameters: [
            {
              $parameterType: 'enum-list',
              id: 'selectedQuestions',
              value: ['harmful_hate', 'secrets_passwords'],
            },
            // `pii_health_information` is no longer selected.
            {
              $parameterType: 'map-enum',
              id: 'questionThresholds',
              value: { harmful_hate: 0.75, pii_health_information: 0.3 },
            },
            { $parameterType: 'enum', id: 'model', value: 'jev-1.13.0' },
            { $parameterType: 'text', id: 'modelVendor', value: 'typesafe' },
          ],
        })}
        renderParameter={(ctx) => (HOST_IDS.includes(ctx.definition.id) ? null : undefined)}
        overrideParameterIds={overrideParameterIds}
        onSave={onSave}
        onCancel={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
    const saved = onSave.mock.calls[0]?.[0] as GuardrailBuilderValue | undefined;
    return saved?.validatorParameters.find((p) => p.id === 'questionThresholds')?.value;
  }

  it('leaves a key the host never stored unset, and still drops a deselected one', () => {
    expect(saveClassifier(HOST_IDS)).toEqual({ harmful_hate: 0.75 });
  });

  it('fills the map as before when the host does not declare it', () => {
    // Without the declared ids only the form knows which parameters the host claims.
    expect(saveClassifier()).toEqual({ harmful_hate: 0.75, secrets_passwords: 0 });
  });
});

describe('saveDisabled passthrough', () => {
  it('disables Save while the host gate is on, on top of internal validation', () => {
    const { rerender } = render(
      <GuardrailBuilder
        open
        inline
        definition={makeDef()}
        scope="Agent"
        guardrail={makeGuardrail()}
        onSave={() => {}}
        onCancel={() => {}}
        saveDisabled
      />
    );

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    rerender(
      <TooltipProvider>
        <GuardrailBuilder
          open
          inline
          definition={makeDef()}
          scope="Agent"
          guardrail={makeGuardrail()}
          onSave={() => {}}
          onCancel={() => {}}
          saveDisabled={false}
        />
      </TooltipProvider>
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  // QA finding #3: the dialog ran two validation engines on two timings. The MetadataForm
  // resolver reported the moment a field was edited, while the builder's own checks — name,
  // scopes, action, and its parameter checks — waited for a Save attempt. Clearing a
  // multi-select went red on the spot; clearing every scope said nothing.
  //
  // These assert the RESOLVER's message ('Must be at most 1'), not the builder's own
  // ('Value is out of range'). Only the resolver's timing changed, and the builder's message
  // was already gated, so asserting on that one passes with or without the fix.
  describe('parameter errors wait for the first Save attempt', () => {
    const RESOLVER_MESSAGE = 'Must be at most 1';

    const renderBuilder = (onSave = vi.fn()) => {
      render(
        <GuardrailBuilder
          open
          inline
          hideHeader
          definition={makeDef({
            validator: 'llm_as_judge',
            displayName: 'LLM as Judge',
            parameters: [
              {
                id: 'threshold',
                type: 'number',
                label: 'Threshold',
                required: false,
                defaultValue: 0.5,
                min: 0,
                max: 1,
              },
            ],
          })}
          scope="Agent"
          onSave={onSave}
          onCancel={vi.fn()}
        />
      );
      return onSave;
    };

    it('stays silent while the value is edited out of range', async () => {
      renderBuilder();

      fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '5' } });

      // `findByText` waits the full timeout before rejecting, so this fails if the resolver
      // reports at any point. A `queryByText` here would pass simply by running first.
      await expect(screen.findByText(RESOLVER_MESSAGE)).rejects.toThrow();
      expect(screen.queryByText('Value is out of range')).not.toBeInTheDocument();
    });

    it('reports on the failed Save that revealed it', () => {
      const onSave = renderBuilder();

      fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '5' } });
      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

      expect(onSave).not.toHaveBeenCalled();
      expect(screen.getAllByText('Value is out of range').length).toBeGreaterThan(0);
    });

    // The gate only ever opens, so once Save has failed the field has to keep up with edits
    // rather than freezing on the message from that attempt.
    it('validates live once the gate has opened', async () => {
      renderBuilder();

      fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '5' } });
      fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
      expect(screen.getAllByText('Value is out of range').length).toBeGreaterThan(0);

      fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '0.5' } });

      await waitFor(() => {
        expect(screen.queryByText('Value is out of range')).not.toBeInTheDocument();
      });
      expect(screen.queryByText(RESOLVER_MESSAGE)).not.toBeInTheDocument();
    });
  });
});

describe('file support indicator', () => {
  const detectionScope = (defaultValue: string): GuardrailParameterDefinition => ({
    id: 'detectionScope',
    type: 'enum',
    label: 'Detection scope',
    required: false,
    defaultValue,
    options: ['Text', 'Files', 'Both'],
    optionLabels: { Text: 'Text only', Files: 'Files only', Both: 'Text and files' },
  });
  const threshold: GuardrailParameterDefinition = {
    id: 'threshold',
    type: 'number',
    label: 'Threshold',
    required: false,
    defaultValue: 0.5,
    min: 0,
    max: 1,
  };
  const judgeParameters: GuardrailParameterDefinition[] = [
    {
      id: 'model',
      type: 'enum',
      label: 'Judge model',
      required: true,
      defaultValue: '',
      options: ['gpt-4o'],
    },
    detectionScope('Both'),
  ];
  // The five GA validators default to Text; the judge to Both.
  const gaParameters: GuardrailParameterDefinition[] = [threshold, detectionScope('Text')];
  const SUPPORTED: GuardrailFileSupport = {
    supported: true,
    formats: ['Text', 'Pdf', 'Image'],
    uninspectedFormats: ['Office', 'Html'],
    visionModelFormats: ['Pdf', 'Image'],
  };
  const READS = 'Reads file contents (text, PDF, images)';
  const WARNING =
    'Not inspected yet: Office documents, HTML. Files of these kinds attached to a run pass this guardrail without being checked. Read only when the selected model supports images: PDF, images.';

  function renderFileBuilder(
    definition: Partial<GuardrailDefinition>,
    extra?: Partial<GuardrailBuilderProps>
  ) {
    return render(
      <GuardrailBuilder
        open
        inline
        definition={makeDef(definition)}
        scope="Agent"
        onSave={() => {}}
        onCancel={() => {}}
        {...extra}
      />
    );
  }

  const storedDetectionScope = (value: string) =>
    makeGuardrail({
      validatorParameters: [{ $parameterType: 'enum', id: 'detectionScope', value }],
    });

  const slot = (container: HTMLElement, name: string) =>
    container.querySelector(`[data-slot="${name}"]`);

  function expectUnderDetectionScope(container: HTMLElement) {
    const footer = slot(container, 'guardrail-parameter-footer');
    expect(footer).not.toBeNull();
    expect(footer).toHaveTextContent(READS);
    expect(slot(container, 'guardrail-file-support-warning')).toHaveTextContent(WARNING);
    expect(footer).toContainElement(slot(container, 'guardrail-file-support') as HTMLElement);
    expect(footer).toContainElement(
      slot(container, 'guardrail-file-support-warning') as HTMLElement
    );
    expect(
      screen
        .getByRole('combobox', { name: /Detection scope/ })
        .compareDocumentPosition(footer as Node)
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    // Nowhere else, in particular not above the parameters.
    expect(container.querySelectorAll('[data-slot="guardrail-file-support"]')).toHaveLength(1);
  }

  function expectNothingAboutFiles(container: HTMLElement) {
    expect(screen.queryByText(/Reads file contents/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Text prompts only/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Not inspected yet/)).not.toBeInTheDocument();
    expect(slot(container, 'guardrail-file-support-warning')).toBeNull();
    expect(slot(container, 'guardrail-parameter-footer')).toBeNull();
  }

  function expectAboveParameters(container: HTMLElement, text: string) {
    const line = screen.getByText(text).closest('[data-slot="guardrail-file-support"]');
    const form = slot(container, 'guardrail-validator-form');
    expect(form).not.toBeNull();
    expect(form).not.toContainElement(line as HTMLElement);
    expect(line?.compareDocumentPosition(form as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(slot(container, 'guardrail-parameter-footer')).toBeNull();
  }

  async function pickDetectionScope(option: string) {
    fireEvent.click(screen.getByRole('combobox', { name: /Detection scope/ }));
    fireEvent.click(await screen.findByRole('option', { name: option }));
  }

  it('says nothing about files while a GA validator keeps its default, Text only', () => {
    const { container } = renderFileBuilder({ parameters: gaParameters, fileSupport: SUPPORTED });

    expect(screen.getByRole('combobox', { name: /Detection scope/ })).toHaveTextContent(
      'Text only'
    );
    expectNothingAboutFiles(container);
  });

  it('describes files under Detection scope for the judge, which defaults to Both', () => {
    const { container } = renderFileBuilder({
      validator: 'llm_as_judge',
      parameters: judgeParameters,
      fileSupport: SUPPORTED,
    });

    expect(screen.getByRole('combobox', { name: /Detection scope/ })).toHaveTextContent(
      'Text and files'
    );
    expectUnderDetectionScope(container);
  });

  it('shows the lines as soon as Files is picked, and hides them again on Text', async () => {
    const { container } = renderFileBuilder({ parameters: gaParameters, fileSupport: SUPPORTED });
    expectNothingAboutFiles(container);

    await pickDetectionScope('Files only');
    expectUnderDetectionScope(container);

    await pickDetectionScope('Text only');
    expectNothingAboutFiles(container);
  });

  it('shows the lines when Both is picked', async () => {
    const { container } = renderFileBuilder({ parameters: gaParameters, fileSupport: SUPPORTED });

    await pickDetectionScope('Text and files');

    expectUnderDetectionScope(container);
  });

  it.each([
    'Files',
    'Both',
    ' files ',
    'BOTH',
  ])('shows the lines for a stored %j over a Text default', (value) => {
    const { container } = renderFileBuilder(
      { parameters: gaParameters, fileSupport: SUPPORTED },
      { guardrail: storedDetectionScope(value) }
    );

    expectUnderDetectionScope(container);
  });

  it.each([
    'Text',
    'Prompts',
    'Images',
  ])('hides the lines for a stored %j over a Both default', (value) => {
    const { container } = renderFileBuilder(
      { validator: 'llm_as_judge', parameters: judgeParameters, fileSupport: SUPPORTED },
      { guardrail: storedDetectionScope(value) }
    );

    expectNothingAboutFiles(container);
  });

  it('falls back to the default for a guardrail saved without detectionScope', () => {
    const judge = renderFileBuilder(
      { validator: 'llm_as_judge', parameters: judgeParameters, fileSupport: SUPPORTED },
      { guardrail: makeGuardrail() }
    );
    expectUnderDetectionScope(judge.container);
    judge.unmount();

    const ga = renderFileBuilder(
      { parameters: gaParameters, fileSupport: SUPPORTED },
      { guardrail: makeGuardrail() }
    );
    expectNothingAboutFiles(ga.container);
  });

  it('keeps "Text prompts only" above the parameters when files are not supported', () => {
    const { container } = renderFileBuilder({
      parameters: [threshold],
      fileSupport: { supported: false, formats: [], unavailableReason: 'NotEnabled' },
    });

    expectAboveParameters(container, 'Text prompts only');
  });

  it('keeps the Automation Suite line above the parameters', () => {
    const { container } = renderFileBuilder({
      parameters: [threshold],
      fileSupport: { supported: false, formats: [], unavailableReason: 'AutomationSuite' },
    });

    expectAboveParameters(
      container,
      'Text prompts only (files are not available in this environment)'
    );
  });

  it('keeps an unsupported line above the parameters even with detectionScope set to Text', () => {
    const { container } = renderFileBuilder({
      parameters: gaParameters,
      fileSupport: { supported: false, formats: [], unavailableReason: 'NotEnabled' },
    });

    expectAboveParameters(container, 'Text prompts only');
  });

  it('keeps supported lines above the parameters, ungated, without a detectionScope', () => {
    const { container } = renderFileBuilder({ parameters: [threshold], fileSupport: SUPPORTED });

    expectAboveParameters(container, READS);
    expect(slot(container, 'guardrail-file-support-warning')).toHaveTextContent(WARNING);
  });

  it('says nothing when the definition carries no descriptor', () => {
    // An older backend, or a BYO manifest.
    const { container } = renderFileBuilder({
      parameters: judgeParameters,
      byoValidatorName: 'vendor-check',
    });

    expectNothingAboutFiles(container);
  });

  it('renders the warning as a caption line, not an alert box', () => {
    const { container } = renderFileBuilder({
      validator: 'llm_as_judge',
      parameters: judgeParameters,
      fileSupport: SUPPORTED,
    });

    const warning = slot(container, 'guardrail-file-support-warning');
    expect(screen.getByRole('status')).toBe(warning);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(warning?.querySelector('[data-slot="alert"]')).toBeNull();
    expect(container.querySelector('[data-slot="guardrail-status-banner"]')).toBeNull();
  });

  it('saves the picked scope and nothing of the lines under it', async () => {
    const onSave = vi.fn();
    renderFileBuilder({ parameters: gaParameters, fileSupport: SUPPORTED }, { onSave });

    await pickDetectionScope('Files only');
    fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const saved = onSave.mock.calls[0]?.[0] as GuardrailBuilderValue;
    expect(saved.validatorParameters.map((p) => p.id)).toEqual(['threshold', 'detectionScope']);
    expect(saved.validatorParameters).toContainEqual({
      $parameterType: 'enum',
      id: 'detectionScope',
      value: 'Files',
    });
  });

  it('keeps the lines under Detection scope when a host overrides another parameter', () => {
    const { container } = renderFileBuilder(
      { validator: 'llm_as_judge', parameters: judgeParameters, fileSupport: SUPPORTED },
      {
        overrideParameterIds: ['model'],
        renderParameter: (ctx) =>
          ctx.definition.id === 'model' ? <div data-testid="host-picker" /> : undefined,
      }
    );

    expect(screen.getByTestId('host-picker')).toBeInTheDocument();
    expectUnderDetectionScope(container);
  });

  it('renders the detectionScope dropdown from the definition, with the backend’s labels', () => {
    // The generic enum renderer is expected to need no change for this parameter; this is
    // the assertion that keeps that true.
    renderFileBuilder({
      parameters: judgeParameters,
      fileSupport: { supported: true, formats: ['Text'] },
    });

    expect(screen.getByRole('combobox', { name: /Detection scope/ })).toHaveTextContent(
      'Text and files'
    );
  });

  it('leaves the host model picker untouched when detectionScope sits beside it', () => {
    // The picker keys off `id === 'model'`; a second enum parameter in the same list must
    // not reach it, and must not stop the picker from claiming its own.
    const claimed: string[] = [];

    renderFileBuilder(
      { parameters: judgeParameters, fileSupport: { supported: true, formats: ['Text'] } },
      {
        renderParameter: (ctx) => {
          if (ctx.definition.id !== 'model') return undefined;
          claimed.push(ctx.definition.id);
          return <div data-testid="host-picker" />;
        },
      }
    );

    expect(screen.getByTestId('host-picker')).toBeInTheDocument();
    expect(new Set(claimed)).toEqual(new Set(['model']));
    // The picker replaced the model enum, and only that one.
    expect(screen.queryByRole('combobox', { name: /Judge model/ })).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /Detection scope/ })).toBeInTheDocument();
  });

  it('has no accessibility violations with the lines under Detection scope', async () => {
    const { container } = renderFileBuilder({
      validator: 'llm_as_judge',
      parameters: judgeParameters,
      fileSupport: SUPPORTED,
    });

    expectUnderDetectionScope(container);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('file support indicator on a parameterless definition', () => {
  it('still says what the validator reads when it has no parameters left', () => {
    // A validator whose only parameter was `detectionScope` arrives with none once file support is
    // withheld, and that is precisely the card that must say "Text prompts only".
    render(
      <GuardrailBuilder
        open
        inline
        definition={makeDef({
          validator: 'user_prompt_attacks',
          parameters: [],
          fileSupport: { supported: false, formats: [], unavailableReason: 'NotEnabled' },
        })}
        scope="Agent"
        onSave={() => {}}
        onCancel={() => {}}
      />
    );

    expect(screen.getByText('Text prompts only')).toBeInTheDocument();
  });

  it('still warns about uninspected kinds when it has no parameters', () => {
    const { container } = render(
      <GuardrailBuilder
        open
        inline
        definition={makeDef({
          validator: 'user_prompt_attacks',
          parameters: [],
          fileSupport: {
            supported: true,
            formats: ['Text'],
            uninspectedFormats: ['Pdf', 'Image', 'Office', 'Html'],
          },
        })}
        scope="Agent"
        onSave={() => {}}
        onCancel={() => {}}
      />
    );

    expect(screen.getByText('Reads file contents (text)')).toBeInTheDocument();
    expect(
      container.querySelector('[data-slot="guardrail-file-support-warning"]')
    ).toHaveTextContent('Not inspected yet: PDF, images, Office documents, HTML.');
  });
});
