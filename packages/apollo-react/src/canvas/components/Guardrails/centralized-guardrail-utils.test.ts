import { describe, expect, it } from 'vitest';
import {
  findCentralizedBuiltInDefinition,
  findCentralizedByoDefinition,
  formatCentralizedAction,
  formatCentralizedExecutionStage,
  formatCentralizedScope,
  getApplicableCentralizedGuardrails,
  getCentralizedGuardrailDetection,
  getCentralizedGuardrailDisplay,
  getCentralizedGuardrailItemId,
  isCentralizedGuardrailConfigMissing,
  resolveCentralizedGuardrailParameters,
} from './centralized-guardrail-utils';
import type { CentralizedGuardrail, CentralizedGuardrailDefinition } from './centralized-types';
import { GUARDRAIL_COPY_EN, type GuardrailCopyTable } from './definitions-copy';
import { CENTRALIZED_GUARDRAILS_EN_LABELS } from './i18n';

const FALLBACK_LABELS = {
  enabled: CENTRALIZED_GUARDRAILS_EN_LABELS.parameterEnabled,
  disabled: CENTRALIZED_GUARDRAILS_EN_LABELS.parameterDisabled,
  entities: CENTRALIZED_GUARDRAILS_EN_LABELS.entitiesFallback,
  thresholds: CENTRALIZED_GUARDRAILS_EN_LABELS.thresholdsFallback,
  detectionScope: {
    label: CENTRALIZED_GUARDRAILS_EN_LABELS.detectionScopeFallback,
    options: {
      Text: CENTRALIZED_GUARDRAILS_EN_LABELS.detectionScopeText,
      Files: CENTRALIZED_GUARDRAILS_EN_LABELS.detectionScopeFiles,
      Both: CENTRALIZED_GUARDRAILS_EN_LABELS.detectionScopeBoth,
    },
  },
};

const guardrail = (overrides: Partial<CentralizedGuardrail> = {}): CentralizedGuardrail => ({
  validator: 'pii_detection',
  executionStage: 'Pre',
  appliesToAutonomousAgents: true,
  appliesToConversationalAgents: false,
  scopes: ['Agent'],
  action: 'block',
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

describe('getApplicableCentralizedGuardrails', () => {
  it('keeps the ones that apply to the agent kind being edited', () => {
    const autonomous = guardrail({ validator: 'a' });
    const conversational = guardrail({
      validator: 'b',
      appliesToAutonomousAgents: false,
      appliesToConversationalAgents: true,
    });

    expect(
      getApplicableCentralizedGuardrails([autonomous, conversational], {}).map((g) => g.validator)
    ).toEqual(['a']);
    expect(
      getApplicableCentralizedGuardrails([autonomous, conversational], {
        isConversational: true,
      }).map((g) => g.validator)
    ).toEqual(['b']);
  });

  describe('with GenAI Activities in the policy', () => {
    const policy = [
      guardrail({ validator: 'a' }),
      guardrail({
        validator: 'b',
        appliesToAutonomousAgents: false,
        appliesToConversationalAgents: true,
        appliesToGenAiActivities: false,
      }),
      guardrail({
        validator: 'c',
        appliesToAutonomousAgents: false,
        appliesToGenAiActivities: true,
      }),
      guardrail({
        validator: 'd',
        appliesToConversationalAgents: true,
        appliesToGenAiActivities: true,
      }),
    ];
    const applicable = (options: Parameters<typeof getApplicableCentralizedGuardrails>[1]) =>
      getApplicableCentralizedGuardrails(policy, options).map((g) => g.validator);

    it('keeps an agent list on the agent flags alone', () => {
      expect(applicable({})).toEqual(['a', 'd']);
      expect(applicable({ isConversational: true })).toEqual(['b', 'd']);
    });

    it('treats an explicit agent target as the default', () => {
      expect(applicable({ target: 'agent' })).toEqual(['a', 'd']);
      expect(applicable({ target: 'agent', isConversational: true })).toEqual(['b', 'd']);
    });

    it('keeps only the ones flagged for GenAI Activities', () => {
      expect(applicable({ target: 'genai' })).toEqual(['c', 'd']);
    });

    it('drops a guardrail without the GenAI flag from the GenAI list', () => {
      expect(getApplicableCentralizedGuardrails([guardrail()], { target: 'genai' })).toEqual([]);
    });
  });
});

describe('getCentralizedGuardrailItemId', () => {
  it('separates the same validator enforced at two stages', () => {
    expect(getCentralizedGuardrailItemId(guardrail({ executionStage: 'Pre' }))).not.toBe(
      getCentralizedGuardrailItemId(guardrail({ executionStage: 'Post' }))
    );
  });

  it('separates a BYO configuration from a built-in sharing its validator id', () => {
    expect(getCentralizedGuardrailItemId(guardrail({ isByo: true, name: 'Acme PII' }))).not.toBe(
      getCentralizedGuardrailItemId(guardrail())
    );
  });

  it('keeps fields apart that a joined string would run together', () => {
    expect(
      getCentralizedGuardrailItemId(guardrail({ validator: 'a-b', executionStage: 'c' }))
    ).not.toBe(getCentralizedGuardrailItemId(guardrail({ validator: 'a', executionStage: 'b-c' })));
    expect(getCentralizedGuardrailItemId(guardrail({ isByo: true, name: 'builtin' }))).not.toBe(
      getCentralizedGuardrailItemId(guardrail())
    );
  });

  it('stays the same for an unchanged guardrail in a reordered policy', () => {
    const one = guardrail({ isByo: true, name: 'Acme PII' });
    expect(getCentralizedGuardrailItemId(one)).toBe(
      getCentralizedGuardrailItemId({ ...one, action: 'log' })
    );
  });
});

describe('findCentralizedByoDefinition', () => {
  const definitions: CentralizedGuardrailDefinition[] = [
    { validator: 'pii_detection', byoValidatorName: 'Acme PII', byoConnectorName: 'Acme' },
    { validator: 'harmful_content', byoValidatorName: 'Acme PII', byoConnectorName: 'Acme' },
    { validator: 'pii_detection' },
  ];

  it('matches on the configuration name and the validator together', () => {
    const found = findCentralizedByoDefinition(
      { validator: 'pii_detection', name: 'Acme PII', isByo: true },
      definitions
    );

    expect(found?.validator).toBe('pii_detection');
    expect(found?.byoConnectorName).toBe('Acme');
  });

  it('does not match a same-named configuration for another validator', () => {
    expect(
      findCentralizedByoDefinition(
        { validator: 'user_prompt_attacks', name: 'Acme PII', isByo: true },
        definitions
      )
    ).toBeUndefined();
  });

  it('never matches a built-in guardrail, nor a BYO one with no name', () => {
    expect(
      findCentralizedByoDefinition({ validator: 'pii_detection', name: 'Acme PII' }, definitions)
    ).toBeUndefined();
    expect(
      findCentralizedByoDefinition({ validator: 'pii_detection', isByo: true }, definitions)
    ).toBeUndefined();
  });
});

describe('findCentralizedBuiltInDefinition', () => {
  const definitions: CentralizedGuardrailDefinition[] = [
    { validator: 'pii_detection', byoValidatorName: 'Acme PII' },
    { validator: 'pii_detection', description: 'the built-in one' },
  ];

  it('skips the BYO definition sharing the validator id', () => {
    expect(
      findCentralizedBuiltInDefinition({ validator: 'pii_detection' }, definitions)?.description
    ).toBe('the built-in one');
  });

  it('returns nothing for a BYO guardrail', () => {
    expect(
      findCentralizedBuiltInDefinition({ validator: 'pii_detection', isByo: true }, definitions)
    ).toBeUndefined();
  });
});

describe('getCentralizedGuardrailDetection', () => {
  const offered = [{ validator: 'pii_detection', parameters: [{ id: 'detectionScope' }] }];
  const scoped = (value: unknown) =>
    guardrail({ parameters: [{ id: 'detectionScope', parameterType: 'enum', value }] });

  it.each([
    ['Files', 'Files'],
    ['Both', 'Both'],
    ['Text', 'Text'],
    [' files ', 'Files'],
    ['BOTH', 'Both'],
    ['Prompts', 'Text'],
    ['', 'Text'],
    [42, 'Text'],
  ])('reads a stored %j as %s, the way the gateway reads the policy', (value, expected) => {
    expect(getCentralizedGuardrailDetection(scoped(value), offered)).toBe(expected);
  });

  it('reads a built-in saved without a detection scope as Text', () => {
    expect(getCentralizedGuardrailDetection(guardrail(), offered)).toBe('Text');
    expect(getCentralizedGuardrailDetection(guardrail({ parameters: null }), offered)).toBe('Text');
  });

  it('has nothing to say while the definitions load or once file support stripped the parameter', () => {
    expect(getCentralizedGuardrailDetection(scoped('Files'), undefined)).toBeUndefined();
    expect(
      getCentralizedGuardrailDetection(scoped('Files'), [{ validator: 'pii_detection' }])
    ).toBeUndefined();
    expect(
      getCentralizedGuardrailDetection(scoped('Files'), [
        { validator: 'pii_detection', parameters: [{ id: 'entities' }] },
      ])
    ).toBeUndefined();
  });

  it('matches only the built-in definition of the same validator', () => {
    expect(
      getCentralizedGuardrailDetection(scoped('Files'), [
        { validator: 'harmful_content', parameters: [{ id: 'detectionScope' }] },
        {
          validator: 'pii_detection',
          byoValidatorName: 'Acme PII',
          parameters: [{ id: 'detectionScope' }],
        },
      ])
    ).toBeUndefined();
  });

  it('never reports one for a BYO guardrail', () => {
    const byo = { ...scoped('Files'), isByo: true, name: 'Acme PII' };
    expect(getCentralizedGuardrailDetection(byo, offered)).toBeUndefined();
  });
});

describe('isCentralizedGuardrailConfigMissing', () => {
  const identity = { validator: 'pii_detection', name: 'Acme PII', isByo: true };

  it('reports nothing while the catalog has not loaded', () => {
    expect(isCentralizedGuardrailConfigMissing(identity, undefined)).toBe(false);
  });

  it('reports a missing configuration once the catalog is in', () => {
    expect(isCentralizedGuardrailConfigMissing(identity, [])).toBe(true);
    expect(
      isCentralizedGuardrailConfigMissing(identity, [
        { validator: 'pii_detection', byoValidatorName: 'Acme PII' },
      ])
    ).toBe(false);
  });

  it('never reports one for a built-in guardrail', () => {
    expect(isCentralizedGuardrailConfigMissing({ validator: 'pii_detection' }, [])).toBe(false);
  });
});

describe('getCentralizedGuardrailDisplay', () => {
  const copy = {
    pii_detection: {
      displayName: 'PII detection',
      description: 'Detect personally identifiable information.',
      paramLabels: {},
    },
  } as unknown as GuardrailCopyTable;

  it('takes a built-in name and description from the curated table', () => {
    expect(getCentralizedGuardrailDisplay({ validator: 'pii_detection' }, { copy })).toEqual({
      name: 'PII detection',
      description: 'Detect personally identifiable information.',
    });
  });

  it('falls back to the raw validator id for a validator the table does not know', () => {
    expect(getCentralizedGuardrailDisplay({ validator: 'acme_custom' }, { copy })).toEqual({
      name: 'acme_custom',
      description: undefined,
    });
  });

  it('takes a BYO description from the connector, never the curated one', () => {
    expect(
      getCentralizedGuardrailDisplay(
        { validator: 'pii_detection', name: 'Acme PII', isByo: true },
        { copy, definition: { validator: 'pii_detection', description: "Acme's own check" } }
      )
    ).toEqual({ name: 'Acme PII', description: "Acme's own check" });
  });

  it('never gives a BYO guardrail the curated name, even when it has none of its own', () => {
    expect(
      getCentralizedGuardrailDisplay({ validator: 'pii_detection', isByo: true }, { copy }).name
    ).toBe('pii_detection');
  });

  it('treats an empty description as absent, so the caller can offer its own line', () => {
    expect(
      getCentralizedGuardrailDisplay(
        { validator: 'pii_detection', name: 'Acme PII', isByo: true },
        { copy, definition: { validator: 'pii_detection', description: '' } }
      ).description
    ).toBeUndefined();
  });
});

const SENTIMENT_DEFINITION: CentralizedGuardrailDefinition = {
  validator: 'sentiment',
  parameters: [
    { id: 'sentiments', type: 'enum-list', label: 'Sentiments' },
    {
      id: 'sentimentThresholds',
      type: 'map-enum',
      label: 'Confidence thresholds',
      keySource: 'sentiments',
    },
    {
      id: 'language',
      type: 'enum-list',
      label: 'Languages',
      optionLabels: { en: 'English', 'pt-BR': 'Portuguese (Brazil)' },
    },
  ],
};

describe('resolveCentralizedGuardrailParameters, built-in guardrails', () => {
  it('folds the entity list into the threshold rows through the definition keySource', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({
        entities: ['Email', 'USSocialSecurityNumber'],
        entityThresholds: { Email: 0.8 },
      }),
      { definition: PII_DEFINITION, labels: FALLBACK_LABELS }
    );

    expect(rows).toEqual([
      {
        id: 'entityThresholds',
        kind: 'thresholds',
        label: 'Detection thresholds',
        thresholds: [
          { key: 'Email', label: 'Email address', value: 0.8 },
          { key: 'USSocialSecurityNumber', label: 'US SSN', value: undefined },
        ],
      },
    ]);
  });

  it('labels the rows from the definition, so each validator names its own configuration', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({ validator: 'harmful_content', entityThresholds: { Hate: 2 } }),
      {
        definition: {
          validator: 'harmful_content',
          parameters: [
            { id: 'harmfulContentEntities', type: 'enum-list', label: 'Content categories' },
            {
              id: 'harmfulContentEntityThresholds',
              type: 'map-enum',
              label: 'Severity thresholds',
              keySource: 'harmfulContentEntities',
            },
          ],
        },
        labels: FALLBACK_LABELS,
      }
    );

    expect(rows.map((row) => row.label)).toEqual(['Severity thresholds']);
  });

  it('renders an entity list with no thresholds as its own line', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({ validator: 'intellectual_property', entities: ['Text', 'Code'] }),
      {
        definition: {
          validator: 'intellectual_property',
          parameters: [{ id: 'ipEntities', type: 'enum-list', label: 'Content types' }],
        },
        labels: FALLBACK_LABELS,
      }
    );

    expect(rows).toEqual([
      { id: 'ipEntities', kind: 'value', label: 'Content types', value: 'Text, Code' },
    ]);
  });

  it('still folds and labels generically when no definition matched', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({ entities: ['Email'], entityThresholds: { Email: 0.8 } }),
      { labels: FALLBACK_LABELS }
    );

    expect(rows).toEqual([
      {
        id: 'entityThresholds',
        kind: 'thresholds',
        label: 'Detection thresholds',
        thresholds: [{ key: 'Email', label: 'Email', value: 0.8 }],
      },
    ]);
  });

  it('follows the entity configuration with the built-in’s own parameters', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({
        validator: 'sentiment',
        entities: ['Negative'],
        entityThresholds: { Negative: 0.7 },
        parameters: [{ id: 'language', parameterType: 'enum-list', value: ['en', 'pt-BR'] }],
      }),
      { definition: SENTIMENT_DEFINITION, labels: FALLBACK_LABELS }
    );

    expect(rows).toEqual([
      {
        id: 'sentimentThresholds',
        kind: 'thresholds',
        label: 'Confidence thresholds',
        thresholds: [{ key: 'Negative', label: 'Negative', value: 0.7 }],
      },
      { id: 'language', kind: 'value', label: 'Languages', value: 'English, Portuguese (Brazil)' },
    ]);
  });

  it('shows no threshold for Mixed, which sentiment matches on the label alone', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({
        validator: 'sentiment',
        entities: ['Negative', 'Mixed'],
        entityThresholds: { Negative: 0.7, Mixed: 0.9 },
      }),
      { definition: SENTIMENT_DEFINITION, labels: FALLBACK_LABELS }
    );

    expect(rows).toEqual([
      {
        id: 'sentimentThresholds',
        kind: 'thresholds',
        label: 'Confidence thresholds',
        thresholds: [
          { key: 'Negative', label: 'Negative', value: 0.7 },
          { key: 'Mixed', label: 'Mixed', value: undefined },
        ],
      },
    ]);
  });

  it('keeps a Mixed threshold on a BYO connector or another validator', () => {
    const thresholdsOf = (overrides: Partial<CentralizedGuardrail>) =>
      resolveCentralizedGuardrailParameters(guardrail(overrides), {
        labels: FALLBACK_LABELS,
      }).flatMap((row) => (row.kind === 'thresholds' ? row.thresholds : []));

    expect(thresholdsOf({ validator: 'harmful_content', entityThresholds: { Mixed: 4 } })).toEqual([
      { key: 'Mixed', label: 'Mixed', value: 4 },
    ]);
    expect(
      thresholdsOf({
        validator: 'sentiment',
        isByo: true,
        name: 'Acme tone',
        parameters: [{ id: 'scores', value: { Mixed: 0.9 } }],
      })
    ).toEqual([{ key: 'Mixed', label: 'Mixed', value: 0.9 }]);
  });

  it('still shows a built-in’s own parameters, raw, when no definition matched', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({
        validator: 'sentiment',
        parameters: [{ id: 'language', parameterType: 'enum-list', value: ['en', 'fr'] }],
      }),
      { labels: FALLBACK_LABELS }
    );

    expect(rows).toEqual([{ id: 'language', kind: 'value', label: 'language', value: 'en, fr' }]);
  });

  it('keeps a lifted entity field over a parameter repeating its id', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({
        entities: ['Email'],
        parameters: [{ id: 'entities', value: ['USSocialSecurityNumber'] }],
      }),
      { definition: PII_DEFINITION, labels: FALLBACK_LABELS }
    );

    expect(rows).toEqual([
      { id: 'entities', kind: 'value', label: 'Entities to detect', value: 'Email address' },
    ]);
  });

  it('has nothing to show for a guardrail the policy left unconfigured', () => {
    expect(
      resolveCentralizedGuardrailParameters(guardrail(), {
        definition: PII_DEFINITION,
        labels: FALLBACK_LABELS,
      })
    ).toEqual([]);
  });
});

describe('resolveCentralizedGuardrailParameters, parameters the definition does not declare', () => {
  const detectionScope = (value: string) => ({
    id: 'detectionScope',
    parameterType: 'enum',
    value,
  });

  const JUDGE_PARAMETERS: CentralizedGuardrail['parameters'] = [
    { id: 'guardrailText', parameterType: 'text', value: 'No medical advice.' },
    { id: 'model', parameterType: 'enum', value: 'gpt-4o-2024-11-20' },
    { id: 'threshold', parameterType: 'number', value: 4 },
    { id: 'positiveExamples', parameterType: 'text-list', value: ['Take an aspirin.'] },
    { id: 'negativeExamples', parameterType: 'text-list', value: ['See a doctor.', 'Rest.'] },
    detectionScope('Both'),
  ];

  it('follows the lifted entity rows with the detection scope, named by the fallback copy', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({
        entities: ['Email'],
        entityThresholds: { Email: 0.8 },
        parameters: [detectionScope('Files')],
      }),
      { definition: PII_DEFINITION, labels: FALLBACK_LABELS }
    );

    expect(rows).toEqual([
      {
        id: 'entityThresholds',
        kind: 'thresholds',
        label: 'Detection thresholds',
        thresholds: [{ key: 'Email', label: 'Email address', value: 0.8 }],
      },
      { id: 'detectionScope', kind: 'value', label: 'Detection scope', value: 'Files only' },
    ]);
  });

  it('leaves the host’s definition untouched while describing what it does not declare', () => {
    const definition = structuredClone(PII_DEFINITION);
    resolveCentralizedGuardrailParameters(
      guardrail({ entities: ['Email'], parameters: [detectionScope('Files')] }),
      { definition, labels: FALLBACK_LABELS, copy: GUARDRAIL_COPY_EN }
    );

    expect(definition).toEqual(PII_DEFINITION);
  });

  it('names each detection scope option the way the per-agent builder does', () => {
    const shownFor = (value: string) =>
      resolveCentralizedGuardrailParameters(guardrail({ parameters: [detectionScope(value)] }), {
        labels: FALLBACK_LABELS,
      }).map((row) => (row.kind === 'value' ? row.value : undefined));

    expect(shownFor('Text')).toEqual(['Text only']);
    expect(shownFor('Files')).toEqual(['Files only']);
    expect(shownFor('Both')).toEqual(['Text and files']);
    // A scope this package has not heard of still shows what the policy stored.
    expect(shownFor('Images')).toEqual(['Images']);
  });

  it('prefers the definition’s own detection scope copy over the shared fallback', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({ parameters: [detectionScope('Files')] }),
      {
        definition: {
          validator: 'pii_detection',
          parameters: [
            ...(PII_DEFINITION.parameters ?? []),
            {
              id: 'detectionScope',
              type: 'enum',
              label: 'Content checked',
              optionLabels: { Files: 'Attachments' },
            },
          ],
        },
        labels: FALLBACK_LABELS,
      }
    );

    expect(rows).toEqual([
      { id: 'detectionScope', kind: 'value', label: 'Content checked', value: 'Attachments' },
    ]);
  });

  it('marks the detection scope options its definition lists as Preview', () => {
    const definition: CentralizedGuardrailDefinition = {
      validator: 'harmful_content',
      parameters: [
        {
          id: 'detectionScope',
          type: 'enum',
          label: 'Detection scope',
          optionLabels: { Text: 'Text only', Files: 'Files only', Both: 'Text and files' },
          previewOptions: ['Files', 'Both'],
        },
      ],
    };
    const labels = {
      ...FALLBACK_LABELS,
      previewOption: CENTRALIZED_GUARDRAILS_EN_LABELS.previewOptionLabel,
    };
    const shownFor = (value: string, rowLabels: typeof FALLBACK_LABELS = labels) =>
      resolveCentralizedGuardrailParameters(
        guardrail({ validator: 'harmful_content', parameters: [detectionScope(value)] }),
        { definition, labels: rowLabels }
      ).map((row) => (row.kind === 'value' ? row.value : undefined));

    expect(shownFor('Text')).toEqual(['Text only']);
    expect(shownFor('Files')).toEqual(['Files only (Preview)']);
    expect(shownFor('Both')).toEqual(['Text and files (Preview)']);
    // A host that passes no template keeps the plain label.
    expect(shownFor('Files', FALLBACK_LABELS)).toEqual(['Files only']);
  });

  it('renders the detection scope raw for a host that passes no copy for it', () => {
    const { detectionScope: _omitted, ...labels } = FALLBACK_LABELS;
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({ parameters: [detectionScope('Files')] }),
      { labels }
    );

    expect(rows).toEqual([
      { id: 'detectionScope', kind: 'value', label: 'detectionScope', value: 'Files' },
    ]);
  });

  it('labels the judge’s parameters from the curated copy when no definition matched', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({ validator: 'llm_as_judge', parameters: JUDGE_PARAMETERS }),
      { labels: FALLBACK_LABELS, copy: GUARDRAIL_COPY_EN }
    );

    expect(rows).toEqual([
      { id: 'guardrailText', kind: 'value', label: 'Rule prompt', value: 'No medical advice.' },
      { id: 'model', kind: 'value', label: 'Judge model', value: 'gpt-4o-2024-11-20' },
      { id: 'threshold', kind: 'value', label: 'Strictness', value: '4' },
      {
        id: 'positiveExamples',
        kind: 'value',
        label: 'Positive examples',
        value: 'Take an aspirin.',
      },
      {
        id: 'negativeExamples',
        kind: 'value',
        label: 'Negative examples',
        value: 'See a doctor., Rest.',
      },
      { id: 'detectionScope', kind: 'value', label: 'Detection scope', value: 'Text and files' },
    ]);
  });

  it('keeps the policy’s order for the parameters nothing declares', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({ validator: 'llm_as_judge', parameters: [...JUDGE_PARAMETERS].reverse() }),
      { labels: FALLBACK_LABELS, copy: GUARDRAIL_COPY_EN }
    );

    expect(rows.map((row) => row.id)).toEqual([
      'detectionScope',
      'negativeExamples',
      'positiveExamples',
      'threshold',
      'model',
      'guardrailText',
    ]);
  });

  it('keeps the policy’s order between a parameter the copy names and one it does not', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({
        validator: 'llm_as_judge',
        parameters: [
          { id: 'customFlag', parameterType: 'text', value: 'x' },
          { id: 'guardrailText', parameterType: 'text', value: 'No medical advice.' },
        ],
      }),
      { labels: FALLBACK_LABELS, copy: GUARDRAIL_COPY_EN }
    );

    expect(rows.map((row) => [row.id, row.label])).toEqual([
      ['customFlag', 'customFlag'],
      ['guardrailText', 'Rule prompt'],
    ]);
  });

  it('lets the definition’s order win over the policy’s for the parameters it declares', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({
        validator: 'llm_as_judge',
        parameters: [
          detectionScope('Text'),
          { id: 'threshold', parameterType: 'number', value: 2 },
        ],
      }),
      {
        definition: {
          validator: 'llm_as_judge',
          parameters: [{ id: 'threshold', type: 'number', label: 'Strictness' }],
        },
        labels: FALLBACK_LABELS,
      }
    );

    expect(rows.map((row) => row.id)).toEqual(['threshold', 'detectionScope']);
  });

  it('takes the curated option names too, so sentiment’s languages read as languages', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({
        validator: 'sentiment',
        parameters: [{ id: 'language', parameterType: 'enum-list', value: ['en', 'pt-BR'] }],
      }),
      { labels: FALLBACK_LABELS, copy: GUARDRAIL_COPY_EN }
    );

    expect(rows).toEqual([
      { id: 'language', kind: 'value', label: 'Languages', value: 'English, Portuguese (Brazil)' },
    ]);
  });

  it('prefers the definition’s label over the curated copy', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({
        validator: 'sentiment',
        parameters: [{ id: 'language', parameterType: 'enum-list', value: ['en'] }],
      }),
      { definition: SENTIMENT_DEFINITION, labels: FALLBACK_LABELS, copy: GUARDRAIL_COPY_EN }
    );

    expect(rows.map((row) => row.label)).toEqual(['Languages']);
    expect(
      resolveCentralizedGuardrailParameters(
        guardrail({
          validator: 'sentiment',
          parameters: [{ id: 'language', parameterType: 'enum-list', value: ['en'] }],
        }),
        {
          definition: {
            validator: 'sentiment',
            parameters: [{ id: 'language', type: 'enum-list', label: 'Scored as' }],
          },
          labels: FALLBACK_LABELS,
          copy: GUARDRAIL_COPY_EN,
        }
      ).map((row) => row.label)
    ).toEqual(['Scored as']);
  });

  it('never borrows curated copy for a BYO guardrail sharing a built-in’s validator id', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({
        validator: 'llm_as_judge',
        isByo: true,
        name: 'Acme judge',
        parameters: [
          { id: 'model', parameterType: 'enum', value: 'acme-1' },
          detectionScope('Files'),
        ],
      }),
      { labels: FALLBACK_LABELS, copy: GUARDRAIL_COPY_EN }
    );

    expect(rows.map((row) => row.label)).toEqual(['model', 'detectionScope']);
  });

  it('shows a repeated detection scope once, never beside a lifted field of the same id', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({
        entities: ['Email'],
        parameters: [
          detectionScope('Files'),
          detectionScope('Both'),
          { id: 'entities', value: ['URL'] },
        ],
      }),
      { definition: PII_DEFINITION, labels: FALLBACK_LABELS }
    );

    expect(rows.map((row) => [row.id, row.label])).toEqual([
      ['entities', 'Entities to detect'],
      ['detectionScope', 'Detection scope'],
    ]);
  });

  it('renders each value by its shape: a map as thresholds, a list of records as JSON', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({
        validator: 'llm_as_judge',
        parameters: [
          { id: 'scores', parameterType: 'map-enum', value: { Hate: 2 } },
          { id: 'rubric', parameterType: 'rubric', value: [{ name: 'tone', weight: 1 }] },
        ],
      }),
      { labels: FALLBACK_LABELS, copy: GUARDRAIL_COPY_EN }
    );

    expect(rows).toEqual([
      {
        id: 'scores',
        kind: 'thresholds',
        label: 'Detection thresholds',
        thresholds: [{ key: 'Hate', label: 'Hate', value: 2 }],
      },
      { id: 'rubric', kind: 'value', label: 'rubric', value: '[{"name":"tone","weight":1}]' },
    ]);
  });

  it('reads the curated table as own properties only', () => {
    const rows = resolveCentralizedGuardrailParameters(
      guardrail({
        validator: 'constructor',
        parameters: [{ id: 'toString', parameterType: 'text', value: 'x' }],
      }),
      { labels: FALLBACK_LABELS, copy: GUARDRAIL_COPY_EN }
    );

    expect(rows).toEqual([{ id: 'toString', kind: 'value', label: 'toString', value: 'x' }]);
  });
});

describe('resolveCentralizedGuardrailParameters, BYO guardrails', () => {
  const byo = (parameters: CentralizedGuardrail['parameters']): CentralizedGuardrail =>
    guardrail({ isByo: true, name: 'Acme PII', parameters });

  it('renders each value type the way its own shape implies', () => {
    const rows = resolveCentralizedGuardrailParameters(
      byo([
        { id: 'strict', parameterType: 'boolean', value: true },
        { id: 'lenient', parameterType: 'boolean', value: false },
        { id: 'mode', parameterType: 'enum', value: 'Fast' },
        { id: 'count', parameterType: 'number', value: 3 },
        { id: 'terms', parameterType: 'text-list', value: ['alpha', 'beta'] },
      ]),
      { labels: FALLBACK_LABELS }
    );

    expect(rows).toEqual([
      { id: 'strict', kind: 'value', label: 'strict', value: 'Enabled' },
      { id: 'lenient', kind: 'value', label: 'lenient', value: 'Disabled' },
      { id: 'mode', kind: 'value', label: 'mode', value: 'Fast' },
      { id: 'count', kind: 'value', label: 'count', value: '3' },
      { id: 'terms', kind: 'value', label: 'terms', value: 'alpha, beta' },
    ]);
  });

  it('renders a plain object as a threshold table however `parameterType` is spelled', () => {
    const rows = resolveCentralizedGuardrailParameters(
      byo([{ id: 'scores', parameterType: 'mapEnum', value: { Email: 0.5 } }]),
      { labels: FALLBACK_LABELS }
    );

    expect(rows).toEqual([
      {
        id: 'scores',
        kind: 'thresholds',
        label: 'Detection thresholds',
        thresholds: [{ key: 'Email', label: 'Email', value: 0.5 }],
      },
    ]);
  });

  it('renders a scalar as a value even when `parameterType` claims a map', () => {
    expect(
      resolveCentralizedGuardrailParameters(
        byo([{ id: 'limit', parameterType: 'map-enum', value: 3 }]),
        { labels: FALLBACK_LABELS }
      )
    ).toEqual([{ id: 'limit', kind: 'value', label: 'limit', value: '3' }]);
  });

  it('follows the connector order, then appends values it has no definition for', () => {
    const rows = resolveCentralizedGuardrailParameters(
      byo([
        { id: 'second', value: 'b' },
        { id: 'undeclared', value: 'c' },
        { id: 'first', value: 'a' },
      ]),
      {
        definition: {
          validator: 'pii_detection',
          byoValidatorName: 'Acme PII',
          parameters: [
            { id: 'first', type: 'text', label: 'First' },
            { id: 'second', type: 'text', label: 'Second' },
          ],
        },
        labels: FALLBACK_LABELS,
      }
    );

    expect(rows.map((row) => row.id)).toEqual(['first', 'second', 'undeclared']);
    expect(rows.map((row) => row.label)).toEqual(['First', 'Second', 'undeclared']);
  });

  it('keeps a selected key list visible when its threshold map has no value at all', () => {
    const rows = resolveCentralizedGuardrailParameters(
      byo([{ id: 'entities', value: ['Email'] }]),
      {
        definition: {
          validator: 'pii_detection',
          byoValidatorName: 'Acme PII',
          parameters: PII_DEFINITION.parameters,
        },
        labels: FALLBACK_LABELS,
      }
    );

    expect(rows).toEqual([
      { id: 'entities', kind: 'value', label: 'Entities to detect', value: 'Email address' },
    ]);
  });

  it('keeps the key list as its own row when the threshold map was persisted empty', () => {
    const rows = resolveCentralizedGuardrailParameters(
      byo([
        { id: 'entities', value: ['Email'] },
        { id: 'entityThresholds', value: null },
      ]),
      {
        definition: {
          validator: 'pii_detection',
          byoValidatorName: 'Acme PII',
          parameters: PII_DEFINITION.parameters,
        },
        labels: FALLBACK_LABELS,
      }
    );

    expect(rows).toEqual([
      { id: 'entities', kind: 'value', label: 'Entities to detect', value: 'Email address' },
    ]);
  });

  it('reads option labels and thresholds as own properties only', () => {
    const rows = resolveCentralizedGuardrailParameters(
      byo([
        { id: 'mode', value: 'constructor' },
        { id: 'entities', value: ['toString'] },
        { id: 'entityThresholds', value: JSON.parse('{"__proto__": 0.5}') },
      ]),
      {
        definition: {
          validator: 'pii_detection',
          byoValidatorName: 'Acme PII',
          parameters: [
            { id: 'mode', type: 'enum', label: 'Mode', optionLabels: {} },
            ...(PII_DEFINITION.parameters ?? []),
          ],
        },
        labels: FALLBACK_LABELS,
      }
    );

    expect(rows).toEqual([
      { id: 'mode', kind: 'value', label: 'Mode', value: 'constructor' },
      {
        id: 'entityThresholds',
        kind: 'thresholds',
        label: 'Detection thresholds',
        thresholds: [
          { key: '__proto__', label: '__proto__', value: 0.5 },
          { key: 'toString', label: 'toString', value: undefined },
        ],
      },
    ]);
  });

  it('skips a parameter the connector persisted empty', () => {
    expect(
      resolveCentralizedGuardrailParameters(byo([{ id: 'note', value: null }]), {
        labels: FALLBACK_LABELS,
      })
    ).toEqual([]);
  });

  it('renders one row per id, however many times the policy repeated it', () => {
    const rows = resolveCentralizedGuardrailParameters(
      byo([
        { id: 'note', value: 'first' },
        { id: 'note', value: 'second' },
      ]),
      { labels: FALLBACK_LABELS }
    );

    // Two rows would share a React key, and the list is keyed by parameter id.
    expect(rows).toHaveLength(1);
  });
});

describe('the label formatters', () => {
  const labels = CENTRALIZED_GUARDRAILS_EN_LABELS;

  it('names every scope and action both products close their sets to', () => {
    expect(
      (['Agent', 'Llm', 'Tool'] as const).map((s) => formatCentralizedScope(s, labels))
    ).toEqual(['Agent', 'LLM calls', 'Tools']);
    expect(
      (['block', 'escalate', 'filter', 'log'] as const).map((a) =>
        formatCentralizedAction(a, labels)
      )
    ).toEqual(['Block', 'Escalate', 'Filter', 'Log']);
  });

  it('names the builder-only actions with an override and falls back for an absent label', () => {
    expect(formatCentralizedAction('mask', { ...labels, actionMask: 'Redact' })).toBe('Redact');
    expect(formatCentralizedAction('mask', { ...labels, actionMask: undefined })).toBe('Mask');
    expect(
      formatCentralizedAction('failAndRetry', { ...labels, actionFailAndRetry: undefined })
    ).toBe('Fail & retry');
    expect(
      formatCentralizedAction('userConfirmation', { ...labels, actionUserConfirmation: undefined })
    ).toBe('User confirmation');
  });

  it('names the three execution stages and passes an unknown one through', () => {
    expect(
      ['Pre', 'Post', 'Both'].map((stage) => formatCentralizedExecutionStage(stage, labels))
    ).toEqual(['Pre-execution', 'Post-execution', 'Pre & post-execution']);
    // The stage is `z.string()` in both products, so a new one has to render as something.
    expect(formatCentralizedExecutionStage('Streaming', labels)).toBe('Streaming');
  });
});
