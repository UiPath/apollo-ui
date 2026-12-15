import { render, screen, within } from '@testing-library/react';
import { axe } from 'jest-axe';
import { describe, expect, it } from 'vitest';
import { ApI18nProvider } from '../../../i18n';
import {
  LLM_AS_JUDGE_WIRE,
  PII_DETECTION_WIRE,
  SENTIMENT_WIRE,
} from './__fixtures__/definitions-wire.fixtures';
import { CentralizedGuardrailDetails } from './centralized-guardrail-details';
import type { CentralizedGuardrail, CentralizedGuardrailDefinition } from './centralized-types';
import { enrichGuardrailDefinitions } from './definitions-enrich';

const guardrail = (overrides: Partial<CentralizedGuardrail> = {}): CentralizedGuardrail => ({
  validator: 'pii_detection',
  executionStage: 'Both',
  appliesToAutonomousAgents: true,
  appliesToConversationalAgents: true,
  scopes: ['Agent', 'Tool'],
  action: 'escalate',
  ...overrides,
});

const PII_DEFINITION: CentralizedGuardrailDefinition = {
  validator: 'pii_detection',
  parameters: [
    {
      id: 'entities',
      type: 'enum-list',
      label: 'Entities to detect',
      optionLabels: { Email: 'Email address', USSocialSecurityNumber: 'US SSN' },
    },
    {
      id: 'entityThresholds',
      type: 'map-enum',
      label: 'Detection thresholds',
      keySource: 'entities',
    },
  ],
};

const BYO_DEFINITION: CentralizedGuardrailDefinition = {
  validator: 'pii_detection',
  byoValidatorName: 'Acme PII',
  byoConnectorName: 'Acme Security',
  description: 'Acme runs its own detector.',
  parameters: [
    { id: 'mode', type: 'enum', label: 'Detection mode', optionLabels: { fast: 'Fast' } },
    { id: 'strict', type: 'boolean', label: 'Strict matching' },
  ],
};

/** The value rendered under a `<dt>`, as a screen reader would pair them. */
const valueFor = (label: string) =>
  screen.getByText(label).parentElement?.querySelector('dd')?.textContent;

describe('CentralizedGuardrailDetails', () => {
  it('explains that the configuration is not editable here', () => {
    render(<CentralizedGuardrailDetails guardrail={guardrail()} policyName="Acme policy" />);

    expect(
      screen.getByText(/governance policy manages this configuration\. You cannot edit it here\./)
    ).toBeInTheDocument();
  });

  it('states the guardrail, the policy enforcing it, and what it does', () => {
    render(<CentralizedGuardrailDetails guardrail={guardrail()} policyName="Acme policy" />);

    expect(valueFor('Guardrail type')).toContain('PII detection');
    expect(valueFor('AI Trust Layer policy')).toBe('Acme policy');
    expect(valueFor('Execution stage')).toBe('Pre & post-execution');
    expect(valueFor('Scopes')).toBe('Agent, Tools');
    expect(valueFor('Action')).toBe('Escalate');
  });

  it('offers a line of its own when nothing describes the guardrail', () => {
    render(
      <CentralizedGuardrailDetails
        guardrail={guardrail({ validator: 'acme_unknown' })}
        policyName="Acme policy"
      />
    );

    expect(valueFor('Guardrail description')).toBe('No description available.');
  });

  it('shows the connector and its description for a BYO guardrail', () => {
    render(
      <CentralizedGuardrailDetails
        guardrail={guardrail({ isByo: true, name: 'Acme PII' })}
        definitions={[BYO_DEFINITION]}
        policyName="Acme policy"
      />
    );

    expect(valueFor('Guardrail type')).toContain('Acme PII');
    expect(screen.getByText('BYO')).toBeInTheDocument();
    expect(valueFor('Provider')).toBe('Acme Security');
    expect(valueFor('Guardrail description')).toBe('Acme runs its own detector.');
  });

  it('banners a missing configuration and a disabled one', () => {
    const { rerender } = render(
      <CentralizedGuardrailDetails
        guardrail={guardrail({ isByo: true, name: 'Acme PII' })}
        definitions={[]}
        policyName="Acme policy"
      />
    );
    expect(screen.getByText(/could not be found/)).toBeInTheDocument();

    rerender(
      <CentralizedGuardrailDetails
        guardrail={guardrail({ isByo: true, name: 'Acme PII' })}
        definitions={[{ ...BYO_DEFINITION, status: 'Disabled' }]}
        policyName="Acme policy"
      />
    );
    expect(screen.getByText(/has been disabled/)).toBeInTheDocument();
  });

  it('names the entities the way the guardrail editor names them', () => {
    render(
      <CentralizedGuardrailDetails
        guardrail={guardrail({
          entities: ['Email', 'USSocialSecurityNumber'],
          entityThresholds: { Email: 0.8 },
        })}
        definitions={[PII_DEFINITION]}
        policyName="Acme policy"
      />
    );

    const thresholds = screen.getByText('Detection thresholds').parentElement as HTMLElement;
    const rows = within(thresholds).getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual(['Email address0.8', 'US SSN—']);
  });

  it('shows a built-in’s own settings next to its thresholds, such as sentiment’s languages', () => {
    render(
      <CentralizedGuardrailDetails
        guardrail={guardrail({
          validator: 'sentiment',
          scopes: ['Llm'],
          entities: ['Negative'],
          entityThresholds: { Negative: 0.7 },
          parameters: [{ id: 'language', parameterType: 'enum-list', value: ['en', 'fr'] }],
        })}
        definitions={enrichGuardrailDefinitions([SENTIMENT_WIRE])}
        policyName="Acme policy"
      />
    );

    expect(valueFor('Guardrail type')).toContain('Sentiment');
    const thresholds = screen.getByText('Confidence thresholds').parentElement as HTMLElement;
    expect(
      within(thresholds)
        .getAllByRole('listitem')
        .map((row) => row.textContent)
    ).toEqual(['Negative0.7']);
    expect(valueFor('Languages')).toBe('English, French');
  });

  it('shows a dash for Mixed, whose threshold sentiment ignores', () => {
    render(
      <CentralizedGuardrailDetails
        guardrail={guardrail({
          validator: 'sentiment',
          scopes: ['Llm'],
          entities: ['Negative', 'Mixed'],
          entityThresholds: { Negative: 0.7, Mixed: 0.5 },
        })}
        definitions={enrichGuardrailDefinitions([SENTIMENT_WIRE])}
        policyName="Acme policy"
      />
    );

    const thresholds = screen.getByText('Confidence thresholds').parentElement as HTMLElement;
    expect(
      within(thresholds)
        .getAllByRole('listitem')
        .map((row) => row.textContent)
    ).toEqual(['Negative0.7', 'Mixed—']);
  });

  it('shows a built-in’s detection scope, under its thresholds', () => {
    render(
      <CentralizedGuardrailDetails
        guardrail={guardrail({
          entities: ['Email'],
          entityThresholds: { Email: 0.8 },
          parameters: [{ id: 'detectionScope', parameterType: 'enum', value: 'Files' }],
        })}
        definitions={enrichGuardrailDefinitions([PII_DETECTION_WIRE])}
        policyName="Acme policy"
      />
    );

    const configuration = screen.getByText('Configuration').parentElement as HTMLElement;
    const terms = within(configuration).getAllByRole('term');
    expect(terms.map((term) => term.textContent)).toEqual([
      'Detection thresholds',
      'Detection scope',
    ]);
    expect(valueFor('Detection scope')).toBe('Files only');
  });

  it('names the judge’s settings the way its editor does, with no definition at all', () => {
    render(
      <CentralizedGuardrailDetails
        guardrail={guardrail({
          validator: 'llm_as_judge',
          parameters: [
            { id: 'guardrailText', parameterType: 'text', value: 'No medical advice.' },
            { id: 'model', parameterType: 'enum', value: 'gpt-4o-2024-11-20' },
            { id: 'threshold', parameterType: 'number', value: 4 },
            { id: 'positiveExamples', parameterType: 'text-list', value: ['Take an aspirin.'] },
            { id: 'negativeExamples', parameterType: 'text-list', value: ['See a doctor.'] },
            { id: 'detectionScope', parameterType: 'enum', value: 'Both' },
          ],
        })}
        definitions={[]}
        policyName="Acme policy"
      />
    );

    const configuration = screen.getByText('Configuration').parentElement as HTMLElement;
    expect(
      within(configuration)
        .getAllByRole('term')
        .map((term) => term.textContent)
    ).toEqual([
      'Rule prompt',
      'Judge model',
      'Strictness',
      'Positive examples',
      'Negative examples',
      'Detection scope',
    ]);
    expect(valueFor('Strictness')).toBe('4');
    expect(valueFor('Detection scope')).toBe('Text and files');
  });

  it('follows the definition’s order for the judge and appends what it does not declare', () => {
    render(
      <CentralizedGuardrailDetails
        guardrail={guardrail({
          validator: 'llm_as_judge',
          parameters: [
            { id: 'detectionScope', parameterType: 'enum', value: 'Text' },
            { id: 'threshold', parameterType: 'number', value: 2 },
            { id: 'guardrailText', parameterType: 'text', value: 'Stay on topic.' },
          ],
        })}
        definitions={enrichGuardrailDefinitions([LLM_AS_JUDGE_WIRE])}
        policyName="Acme policy"
      />
    );

    const configuration = screen.getByText('Configuration').parentElement as HTMLElement;
    expect(
      within(configuration)
        .getAllByRole('term')
        .map((term) => term.textContent)
    ).toEqual(['Rule prompt', 'Strictness', 'Detection scope']);
    expect(valueFor('Detection scope')).toBe('Text only');
  });

  it('renders a BYO connector configuration in the order the connector declares', () => {
    render(
      <CentralizedGuardrailDetails
        guardrail={guardrail({
          isByo: true,
          name: 'Acme PII',
          parameters: [
            { id: 'strict', parameterType: 'boolean', value: true },
            { id: 'mode', parameterType: 'enum', value: 'fast' },
          ],
        })}
        definitions={[BYO_DEFINITION]}
        policyName="Acme policy"
      />
    );

    const configuration = screen.getByText('Configuration').parentElement as HTMLElement;
    const terms = within(configuration).getAllByRole('term');
    expect(terms.map((term) => term.textContent)).toEqual(['Detection mode', 'Strict matching']);
    expect(valueFor('Detection mode')).toBe('Fast');
    expect(valueFor('Strict matching')).toBe('Enabled');
  });

  it('drops the configuration block for a guardrail the policy left unconfigured', () => {
    render(
      <CentralizedGuardrailDetails
        guardrail={guardrail()}
        definitions={[PII_DEFINITION]}
        policyName="Acme policy"
      />
    );

    expect(screen.queryByText('Configuration')).not.toBeInTheDocument();
  });

  it('lets a host replace the scope and action names', () => {
    render(
      <CentralizedGuardrailDetails
        guardrail={guardrail()}
        policyName="Acme policy"
        formatScope={(scope) => `<${scope}>`}
        formatAction={(action) => action.toUpperCase()}
      />
    );

    expect(valueFor('Scopes')).toBe('<Agent>, <Tool>');
    expect(valueFor('Action')).toBe('ESCALATE');
  });

  it('translates through the ambient catalog', () => {
    render(
      <ApI18nProvider component="canvas" locale="ja">
        <CentralizedGuardrailDetails guardrail={guardrail()} policyName="Acme policy" />
      </ApI18nProvider>
    );

    // The type, description and scope labels reuse the builder's ids, so they are translated
    // already; this view's own ids render English until the l10n sync reaches them.
    expect(screen.getByText('ガードレールの種類')).toBeInTheDocument();
    expect(screen.getByText('スコープ')).toBeInTheDocument();
  });

  describe('for a guardrail no policy enforces', () => {
    const agentGuardrail = guardrail({ executionStage: '', scopes: ['Llm'], action: 'log' });

    it('hides the policy field without a policy name, and the stage when none is recorded', () => {
      render(<CentralizedGuardrailDetails guardrail={agentGuardrail} />);

      expect(screen.queryByText('AI Trust Layer policy')).not.toBeInTheDocument();
      expect(screen.queryByText('Execution stage')).not.toBeInTheDocument();
      expect(screen.getByText('Scopes')).toBeInTheDocument();
    });

    it('takes the host notice, its action, chip, names and extra fields', () => {
      render(
        <CentralizedGuardrailDetails
          guardrail={agentGuardrail}
          notice="This guardrail is set on Create File."
          noticeAction={<button type="button">Edit on Create File</button>}
          originChip={<span>Tool guardrail</span>}
          typeName="Custom rule"
          description="Logs every file Create File saves"
          extraFields={[
            { id: 'why', label: 'Why it applies to reviewer', content: 'Create File is enabled' },
          ]}
        />
      );

      const notice = screen.getByRole('note');
      expect(notice).toHaveTextContent('This guardrail is set on Create File.');
      expect(
        within(notice).getByRole('button', { name: 'Edit on Create File' })
      ).toBeInTheDocument();
      expect(valueFor('Guardrail type')).toBe('Custom ruleTool guardrail');
      expect(valueFor('Why it applies to reviewer')).toBe('Create File is enabled');
      expect(valueFor('Guardrail description')).toBe('Logs every file Create File saves');
      expect(screen.queryByText('UiPath managed')).not.toBeInTheDocument();
    });

    it('lists the extra fields right after the guardrail type', () => {
      render(
        <CentralizedGuardrailDetails
          guardrail={agentGuardrail}
          extraFields={[{ id: 'why', label: 'Why it applies', content: 'LLM scope' }]}
        />
      );

      const labels = screen.getAllByRole('term').map((term) => term.textContent);
      expect(labels.slice(0, 2)).toEqual(['Guardrail type', 'Why it applies']);
    });

    it('drops the origin chip when the host passes null', () => {
      render(<CentralizedGuardrailDetails guardrail={agentGuardrail} originChip={null} />);

      expect(screen.queryByText('UiPath managed')).not.toBeInTheDocument();
    });

    it('has no axe violations', async () => {
      const { container } = render(
        <CentralizedGuardrailDetails
          guardrail={agentGuardrail}
          notice="This guardrail is set on the main agent."
          noticeAction={<button type="button">Edit on the agent</button>}
          extraFields={[{ id: 'why', label: 'Why it applies', content: 'LLM scope' }]}
        />
      );

      expect(await axe(container)).toHaveNoViolations();
    });
  });

  it('has no axe violations', async () => {
    const { container } = render(
      <CentralizedGuardrailDetails
        guardrail={guardrail({
          entities: ['Email'],
          entityThresholds: { Email: 0.8 },
          parameters: [{ id: 'detectionScope', parameterType: 'enum', value: 'Files' }],
        })}
        definitions={[PII_DEFINITION]}
        policyName="Acme policy"
      />
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
