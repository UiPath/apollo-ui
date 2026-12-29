import { describe, expect, expectTypeOf, it } from 'vitest';
import { findCatalogDrift, findCatalogOrphans } from './__fixtures__/catalog-coverage';
import type { CentralizedGuardrailsLabels, GuardrailFileSupportLabels } from './i18n';
import {
  CENTRALIZED_GUARDRAILS_EN_LABELS,
  CENTRALIZED_GUARDRAILS_EN_MESSAGES,
  CUSTOM_GUARDRAIL_BUILDER_EN_LABELS,
  CUSTOM_GUARDRAIL_BUILDER_EN_MESSAGES,
  CUSTOM_GUARDRAIL_BUILDER_REUSED_LABEL_KEYS,
  formatGuardrailFormMessage,
  GUARDRAIL_ACTION_EN_LABELS,
  GUARDRAIL_ACTION_LABEL_KEYS,
  GUARDRAIL_BUILDER_EN_LABELS,
  GUARDRAIL_CLASSIFIER_EN_LABELS,
  GUARDRAIL_CLASSIFIER_EN_MESSAGES,
  GUARDRAIL_FILE_SUPPORT_EN_LABELS,
  GUARDRAIL_FILE_SUPPORT_EN_MESSAGES,
  GUARDRAIL_FILTER_FIELD_SELECTOR_EN_LABELS,
  GUARDRAIL_FILTER_FIELD_SELECTOR_LABEL_KEYS,
  GUARDRAIL_FORM_EN_LABELS,
  GUARDRAIL_LIST_EN_LABELS,
  GUARDRAIL_LIST_EN_MESSAGES,
  GUARDRAIL_PALETTE_EN_LABELS,
  GUARDRAIL_PALETTE_EN_MESSAGES,
  GUARDRAIL_REMOVE_DIALOG_EN_LABELS,
  GUARDRAIL_REMOVE_DIALOG_EN_MESSAGES,
  GUARDRAIL_RULES_EN_LABELS,
  GUARDRAIL_RULES_EN_MESSAGES,
  GUARDRAIL_SCOPE_SELECTOR_EN_LABELS,
  GUARDRAIL_SCOPE_SELECTOR_LABEL_KEYS,
  type GuardrailBuilderLabels,
  type GuardrailPaletteLabels,
  type GuardrailValidatorFormLabels,
  resolveCentralizedGuardrailsLabels,
  resolveCustomGuardrailBuilderLabels,
  resolveGuardrailActionLabels,
  resolveGuardrailBuilderLabels,
  resolveGuardrailFileSupportLabels,
  resolveGuardrailFilterFieldSelectorLabels,
  resolveGuardrailFormLabels,
  resolveGuardrailListLabels,
  resolveGuardrailPaletteLabels,
  resolveGuardrailRemoveDialogLabels,
  resolveGuardrailRulesLabels,
  resolveGuardrailScopeSelectorLabels,
  resolveSubagentGuardrailDetailsLabels,
  SUBAGENT_GUARDRAIL_DETAILS_EN_LABELS,
  SUBAGENT_GUARDRAIL_DETAILS_EN_MESSAGES,
} from './i18n';

/**
 * Ids resolved from the builder's and the list's message blocks rather than twinned here. They
 * name the same thing with the same English, so a second id would reach translators twice and
 * drift.
 */
const REUSED_IDS = [
  'guardrails.builder.type-label',
  'guardrails.builder.description-label',
  'guardrails.builder.scopes-label',
  'guardrails.builder.scope-agent-label',
  'guardrails.builder.scope-llm-label',
  'guardrails.builder.scope-tool-label',
  'guardrails.builder.action-block-label',
  'guardrails.builder.action-escalate-label',
  'guardrails.builder.action-filter-label',
  'guardrails.builder.action-log-label',
  'guardrails.builder.action-mask-label',
  'guardrails.builder.action-fail-and-retry-label',
  'guardrails.builder.action-user-confirmation-label',
  'guardrails.list.provider',
  'guardrails.list.byo',
  'guardrails.list.status-unavailable',
  'guardrails.list.status-disabled',
];

describe('resolveGuardrailActionLabels', () => {
  it('returns the English defaults when there is nothing to merge', () => {
    expect(resolveGuardrailActionLabels()).toEqual(GUARDRAIL_ACTION_EN_LABELS);
  });

  it('layers the catalog over the defaults and the overrides over both', () => {
    const labels = resolveGuardrailActionLabels(
      { actionTypeLabel: 'Aktionstyp', severityLabel: 'Schweregrad' },
      { severityLabel: 'Stufe' }
    );

    expect(labels.actionTypeLabel).toBe('Aktionstyp');
    expect(labels.severityLabel).toBe('Stufe');
    expect(labels.assignToLabel).toBe(GUARDRAIL_ACTION_EN_LABELS.assignToLabel);
  });

  it('never lets an absent string blank a default', () => {
    const labels = resolveGuardrailActionLabels(
      { actionTypeLabel: undefined },
      { severityLabel: undefined }
    );

    expect(labels.actionTypeLabel).toBe('Action type');
    expect(labels.severityLabel).toBe('Severity level');
  });
});

describe('GUARDRAIL_ACTION_EN_LABELS', () => {
  it('takes its English from the builder block, id for id', () => {
    for (const key of GUARDRAIL_ACTION_LABEL_KEYS) {
      expect(GUARDRAIL_ACTION_EN_LABELS[key]).toBe(GUARDRAIL_BUILDER_EN_LABELS[key]);
    }
    expect(Object.keys(GUARDRAIL_ACTION_EN_LABELS)).toHaveLength(
      GUARDRAIL_ACTION_LABEL_KEYS.length
    );
  });
});

describe('resolveGuardrailListLabels', () => {
  it('returns the English defaults when there is nothing to merge', () => {
    expect(resolveGuardrailListLabels()).toEqual(GUARDRAIL_LIST_EN_LABELS);
  });

  it('layers the catalog over the defaults and the overrides over both', () => {
    const labels = resolveGuardrailListLabels(
      { title: 'Absicherungen', add: 'Hinzufügen' },
      { add: 'Neu' }
    );

    expect(labels.title).toBe('Absicherungen');
    expect(labels.add).toBe('Neu');
    expect(labels.empty).toBe(GUARDRAIL_LIST_EN_LABELS.empty);
  });

  it('never lets an absent string blank a default', () => {
    const labels = resolveGuardrailListLabels({ title: undefined }, { add: undefined });

    expect(labels.title).toBe('Guardrails');
    expect(labels.add).toBe('Add');
  });
});

describe('GUARDRAIL_LIST_EN_LABELS', () => {
  it('carries the template convention the row interpolates with', () => {
    expect(GUARDRAIL_LIST_EN_LABELS.reorderItem).toBe('Reorder guardrail {{name}}');
    expect(
      formatGuardrailFormMessage(GUARDRAIL_LIST_EN_LABELS.editRow, { name: 'PII detection 1' })
    ).toBe('Edit PII detection 1');
    expect(
      formatGuardrailFormMessage(GUARDRAIL_LIST_EN_LABELS.removeRow, { name: 'PII detection 1' })
    ).toBe('Remove PII detection 1');
  });
});

describe('resolveGuardrailRulesLabels', () => {
  it('returns the English defaults when there is nothing to merge', () => {
    expect(resolveGuardrailRulesLabels()).toEqual(GUARDRAIL_RULES_EN_LABELS);
  });

  it('layers the catalog over the defaults and the overrides over both', () => {
    const labels = resolveGuardrailRulesLabels(
      { addRule: 'Regel hinzufügen', operatorLabel: 'Operator (de)' },
      { operatorLabel: 'Vergleich' }
    );

    expect(labels.addRule).toBe('Regel hinzufügen');
    expect(labels.operatorLabel).toBe('Vergleich');
    expect(labels.valueLabel).toBe(GUARDRAIL_RULES_EN_LABELS.valueLabel);
  });

  it('never lets an absent string blank a default', () => {
    const labels = resolveGuardrailRulesLabels({ addRule: undefined }, { allFields: undefined });

    expect(labels.addRule).toBe('Add rule');
    expect(labels.allFields).toBe('All fields');
  });

  it('keeps the English templates in the `{{token}}` convention the components format', () => {
    expect(formatGuardrailFormMessage(GUARDRAIL_RULES_EN_LABELS.ruleTitle, { position: 2 })).toBe(
      'Rule 2'
    );
    expect(formatGuardrailFormMessage(GUARDRAIL_RULES_EN_LABELS.fieldsSelected, { count: 3 })).toBe(
      '3 fields selected'
    );
    expect(
      formatGuardrailFormMessage(GUARDRAIL_RULES_EN_LABELS.removeField, { name: 'Summary' })
    ).toBe('Remove field Summary');
    // The catalogs store the ICU source instead, which is what translators receive.
    expect(GUARDRAIL_RULES_EN_MESSAGES['guardrails.rules.delete-rule']).toBe(
      'Delete rule {position}'
    );
  });
});

describe('GUARDRAIL_CLASSIFIER_EN_LABELS', () => {
  it('keeps the `{{category}}` token the picker formats', () => {
    expect(
      formatGuardrailFormMessage(GUARDRAIL_CLASSIFIER_EN_LABELS.selectAllInCategory, {
        category: 'PII',
      })
    ).toBe('Select all in PII');
  });
});

describe('GUARDRAIL_FILTER_FIELD_SELECTOR_EN_LABELS', () => {
  it('takes its English from the rules block, id for id', () => {
    for (const key of GUARDRAIL_FILTER_FIELD_SELECTOR_LABEL_KEYS) {
      expect(GUARDRAIL_FILTER_FIELD_SELECTOR_EN_LABELS[key]).toBe(GUARDRAIL_RULES_EN_LABELS[key]);
    }
    expect(Object.keys(GUARDRAIL_FILTER_FIELD_SELECTOR_EN_LABELS)).toHaveLength(
      GUARDRAIL_FILTER_FIELD_SELECTOR_LABEL_KEYS.length
    );
  });

  it('layers like every other set', () => {
    const labels = resolveGuardrailFilterFieldSelectorLabels(
      { filterFieldsLabel: 'Zu filternde Felder' },
      { selectFields: undefined }
    );

    expect(labels.filterFieldsLabel).toBe('Zu filternde Felder');
    expect(labels.selectFields).toBe('Select fields');
  });
});

describe('resolveGuardrailPaletteLabels', () => {
  it('returns the English defaults when there is nothing to merge', () => {
    expect(resolveGuardrailPaletteLabels()).toEqual(GUARDRAIL_PALETTE_EN_LABELS);
  });

  it('layers the catalog over the defaults and the overrides over both', () => {
    const labels = resolveGuardrailPaletteLabels(
      { empty: 'Keine Leitplanken verfügbar', preview: 'Vorschau' },
      { preview: 'Beta' }
    );

    expect(labels.empty).toBe('Keine Leitplanken verfügbar');
    expect(labels.preview).toBe('Beta');
    expect(labels.loading).toBe(GUARDRAIL_PALETTE_EN_LABELS.loading);
  });

  it('never lets an absent string blank a default', () => {
    const labels = resolveGuardrailPaletteLabels({ empty: undefined }, { preview: undefined });

    expect(labels.empty).toBe('No guardrails available');
    expect(labels.preview).toBe('Preview');
  });
});

describe('resolveGuardrailRemoveDialogLabels', () => {
  it('returns the English defaults when there is nothing to merge', () => {
    expect(resolveGuardrailRemoveDialogLabels()).toEqual(GUARDRAIL_REMOVE_DIALOG_EN_LABELS);
  });

  it('layers the catalog over the defaults and the overrides over both', () => {
    const labels = resolveGuardrailRemoveDialogLabels(
      { title: 'Leitplanke entfernen', remove: 'Entfernen' },
      { remove: 'Löschen' }
    );

    expect(labels.title).toBe('Leitplanke entfernen');
    expect(labels.remove).toBe('Löschen');
    expect(labels.cancel).toBe(GUARDRAIL_REMOVE_DIALOG_EN_LABELS.cancel);
  });

  it('never lets an absent string blank a default', () => {
    const labels = resolveGuardrailRemoveDialogLabels(
      { title: undefined },
      { stillApplicable: undefined }
    );

    expect(labels.title).toBe('Remove guardrail');
    expect(labels.stillApplicable).toBe('It will still be applicable to:');
  });
});

describe('GUARDRAIL_REMOVE_DIALOG_EN_LABELS', () => {
  it('carries the template convention the dialog interpolates with', () => {
    expect(
      formatGuardrailFormMessage(GUARDRAIL_REMOVE_DIALOG_EN_LABELS.confirmPrompt, {
        name: 'PII detection',
      })
    ).toBe('Please, confirm you’d like to remove "PII detection" guardrail');
    expect(
      formatGuardrailFormMessage(GUARDRAIL_REMOVE_DIALOG_EN_LABELS.removedForTool, {
        toolName: 'Send email',
      })
    ).toBe('The guardrail will be removed for tool "Send email".');
    // The catalogs store the ICU source instead, which is what translators receive.
    expect(
      GUARDRAIL_REMOVE_DIALOG_EN_MESSAGES['guardrails.remove-dialog.confirm-prompt']
    ).toContain('{name}');
  });
});

describe('resolveCentralizedGuardrailsLabels', () => {
  it('returns the English defaults when there is nothing to merge', () => {
    expect(resolveCentralizedGuardrailsLabels()).toEqual(CENTRALIZED_GUARDRAILS_EN_LABELS);
  });

  it('layers the catalog over the defaults and the overrides over both', () => {
    const labels = resolveCentralizedGuardrailsLabels(
      { title: 'Zentralisierte Leitplanken', provider: 'Anbieter' },
      { provider: 'Provider (host)' }
    );

    expect(labels.title).toBe('Zentralisierte Leitplanken');
    expect(labels.provider).toBe('Provider (host)');
    expect(labels.scopes).toBe(CENTRALIZED_GUARDRAILS_EN_LABELS.scopes);
  });

  it('never lets an absent string blank a default', () => {
    const labels = resolveCentralizedGuardrailsLabels(
      { title: undefined },
      { originUiPath: undefined }
    );

    expect(labels.title).toBe('Centralized guardrails');
    expect(labels.originUiPath).toBe('UiPath managed');
  });

  it('keeps the English templates in the `{{token}}` convention the component formats', () => {
    expect(CENTRALIZED_GUARDRAILS_EN_LABELS.policyCaption).toContain('{{policyName}}');
    expect(CENTRALIZED_GUARDRAILS_EN_LABELS.viewDetails).toContain('{{name}}');
    // The catalogs store the ICU source instead, which is what translators receive.
    expect(CENTRALIZED_GUARDRAILS_EN_MESSAGES['guardrails.centralized.policy-caption']).toContain(
      '{policyName}'
    );
  });
});

describe('resolveSubagentGuardrailDetailsLabels', () => {
  it('returns the English defaults when there is nothing to merge', () => {
    expect(resolveSubagentGuardrailDetailsLabels()).toEqual(SUBAGENT_GUARDRAIL_DETAILS_EN_LABELS);
  });

  it('lets an override win over the catalog, and never blanks a default', () => {
    const labels = resolveSubagentGuardrailDetailsLabels(
      { originTool: 'Werkzeug-Guardrail', originAgent: undefined },
      { originTool: 'Tool rule' }
    );

    expect(labels.originTool).toBe('Tool rule');
    expect(labels.originAgent).toBe('Main agent');
  });

  it('keeps the English templates in the `{{token}}` convention the component formats', () => {
    expect(SUBAGENT_GUARDRAIL_DETAILS_EN_LABELS.noticeTool).toContain('{{toolName}}');
    expect(SUBAGENT_GUARDRAIL_DETAILS_EN_LABELS.whyApplies).toContain('{{subagentName}}');
    expect(SUBAGENT_GUARDRAIL_DETAILS_EN_LABELS.reasonTool).toContain('{{tools}}');
    expect(SUBAGENT_GUARDRAIL_DETAILS_EN_MESSAGES['guardrails.subagent.reason-tool']).toContain(
      '{tools}'
    );
  });
});

describe('resolveGuardrailScopeSelectorLabels', () => {
  it('returns the English defaults when there is nothing to merge', () => {
    expect(resolveGuardrailScopeSelectorLabels()).toEqual(GUARDRAIL_SCOPE_SELECTOR_EN_LABELS);
  });

  it('layers the catalog over the defaults and the overrides over both', () => {
    const labels = resolveGuardrailScopeSelectorLabels(
      { scopesLabel: 'Bereiche', toolsLabel: 'Werkzeuge' },
      { toolsLabel: 'Tools' }
    );

    expect(labels.scopesLabel).toBe('Bereiche');
    expect(labels.toolsLabel).toBe('Tools');
    expect(labels.scopeLlmLabel).toBe(GUARDRAIL_SCOPE_SELECTOR_EN_LABELS.scopeLlmLabel);
  });

  it('never lets an absent string blank a default', () => {
    const labels = resolveGuardrailScopeSelectorLabels(
      { scopesLabel: undefined },
      { scopeAgentLabel: undefined }
    );

    expect(labels.scopesLabel).toBe('Scopes');
    expect(labels.scopeAgentLabel).toBe('Agent');
  });
});

describe('GUARDRAIL_SCOPE_SELECTOR_EN_LABELS', () => {
  it('takes its English from the builder block, id for id', () => {
    for (const key of GUARDRAIL_SCOPE_SELECTOR_LABEL_KEYS) {
      expect(GUARDRAIL_SCOPE_SELECTOR_EN_LABELS[key]).toBe(GUARDRAIL_BUILDER_EN_LABELS[key]);
    }
    expect(Object.keys(GUARDRAIL_SCOPE_SELECTOR_EN_LABELS)).toHaveLength(
      GUARDRAIL_SCOPE_SELECTOR_LABEL_KEYS.length
    );
  });
});

describe('resolveCustomGuardrailBuilderLabels', () => {
  it('returns the English defaults when there is nothing to merge', () => {
    expect(resolveCustomGuardrailBuilderLabels()).toEqual(CUSTOM_GUARDRAIL_BUILDER_EN_LABELS);
  });

  it('layers the catalog over the defaults and the overrides over both', () => {
    const labels = resolveCustomGuardrailBuilderLabels(
      { addTitle: 'Benutzerdefinierte Leitplanke hinzufügen', save: 'Speichern' },
      { save: 'Sichern' }
    );

    expect(labels.addTitle).toBe('Benutzerdefinierte Leitplanke hinzufügen');
    expect(labels.save).toBe('Sichern');
    expect(labels.rulesRequiredError).toBe(CUSTOM_GUARDRAIL_BUILDER_EN_LABELS.rulesRequiredError);
  });

  it('never lets an absent string blank a default', () => {
    const labels = resolveCustomGuardrailBuilderLabels(
      { editTitle: undefined },
      { nameLabel: undefined }
    );

    expect(labels.editTitle).toBe('Edit custom guardrail');
    expect(labels.nameLabel).toBe('Guardrail name');
  });

  it('keeps the docs-link template in the `{{token}}` convention the help line splits on', () => {
    expect(CUSTOM_GUARDRAIL_BUILDER_EN_LABELS.helpDocs).toBe(
      'Learn more about Guardrail rules and actions {{docsLink}}'
    );
    // The catalogs store the ICU source instead, which is what translators receive.
    expect(CUSTOM_GUARDRAIL_BUILDER_EN_MESSAGES['guardrails.custom-builder.help-docs']).toContain(
      '{docsLink}'
    );
  });
});

describe('CUSTOM_GUARDRAIL_BUILDER_EN_LABELS', () => {
  it('takes the shared chrome from the builder block, key for key', () => {
    for (const key of CUSTOM_GUARDRAIL_BUILDER_REUSED_LABEL_KEYS) {
      expect(CUSTOM_GUARDRAIL_BUILDER_EN_LABELS[key]).toBe(GUARDRAIL_BUILDER_EN_LABELS[key]);
    }
  });

  it('declares an id of its own for every other string', () => {
    expect(Object.keys(CUSTOM_GUARDRAIL_BUILDER_EN_LABELS)).toHaveLength(
      CUSTOM_GUARDRAIL_BUILDER_REUSED_LABEL_KEYS.length +
        Object.keys(CUSTOM_GUARDRAIL_BUILDER_EN_MESSAGES).length
    );
    for (const id of Object.keys(CUSTOM_GUARDRAIL_BUILDER_EN_MESSAGES)) {
      expect(id.startsWith('guardrails.custom-builder.')).toBe(true);
    }
  });
});

describe('the other label sets still layer the same way', () => {
  // Every resolver shares one `mergeLabels`, so one case per set is enough to catch a wiring
  // mistake in the shared helper.
  it('merges builder labels', () => {
    const labels = resolveGuardrailBuilderLabels({ save: 'Speichern' }, { cancel: undefined });

    expect(labels.save).toBe('Speichern');
    expect(labels.cancel).toBe(GUARDRAIL_BUILDER_EN_LABELS.cancel);
  });

  // A host holding a complete label object from before the BYO display keys must still compile
  // and still get them: they are optional in the public shape and always resolve.
  it('resolves the BYO display keys for a complete label object written before them', () => {
    const { providerLabel: _provider, ...builderBefore } = GUARDRAIL_BUILDER_EN_LABELS;
    const builderLabels: GuardrailBuilderLabels = builderBefore;
    expect(resolveGuardrailBuilderLabels(undefined, builderLabels).providerLabel).toBe('Provider');

    const { byo: _byo, provider: _paletteProvider, ...paletteBefore } = GUARDRAIL_PALETTE_EN_LABELS;
    const paletteLabels: GuardrailPaletteLabels = paletteBefore;
    const resolved = resolveGuardrailPaletteLabels(undefined, paletteLabels);
    expect([resolved.byo, resolved.provider]).toEqual(['BYO', 'Provider']);
  });

  it('resolves the mask keys for a complete label object written before them', () => {
    const {
      actionMaskLabel: _mask,
      scopeLlmMaskDisabledHint: _hint,
      maskDetectionScopeTextOnlyError: _textOnly,
      ...builderBefore
    } = GUARDRAIL_BUILDER_EN_LABELS;
    const builderLabels: GuardrailBuilderLabels = builderBefore;
    const resolved = resolveGuardrailBuilderLabels(undefined, builderLabels);
    expect([
      resolved.actionMaskLabel,
      resolved.scopeLlmMaskDisabledHint,
      resolved.maskDetectionScopeTextOnlyError,
    ]).toEqual([
      'Mask',
      'LLM calls can be masked through the AI Trust Layer policy, not agent-level guardrails.',
      'Masking checks text only. Set the detection scope to Text.',
    ]);
    expect(resolveGuardrailActionLabels(undefined, builderLabels).actionMaskLabel).toBe('Mask');
  });

  it('resolves the fail & retry and user confirmation keys for an object written before them', () => {
    const {
      actionFailAndRetryLabel: _action,
      maxFailedAttemptsLabel: _attempts,
      maxFailedAttemptsHint: _attemptsHint,
      maxFailedAttemptsError: _attemptsError,
      failAndRetryOutputHint: _outputHint,
      failAndRetryScopesHint: _scopesHint,
      failAndRetryScopesWarning: _scopesWarning,
      actionUserConfirmationLabel: _userAction,
      userConfirmationOutputHint: _userOutputHint,
      userConfirmationScopesHint: _userScopesHint,
      userConfirmationScopesWarning: _userScopesWarning,
      userConfirmationQuestionsError: _userQuestionsError,
      ...builderBefore
    } = GUARDRAIL_BUILDER_EN_LABELS;
    const builderLabels: GuardrailBuilderLabels = builderBefore;
    expect(resolveGuardrailBuilderLabels(undefined, builderLabels)).toEqual(
      GUARDRAIL_BUILDER_EN_LABELS
    );
  });

  it('resolves the palette search and source keys for a label object written before them', () => {
    const {
      search: _search,
      clearSearch: _clearSearch,
      noMatches: _noMatches,
      sourceFilter: _sourceFilter,
      sourceAll: _sourceAll,
      sourceUipath: _sourceUipath,
      ...paletteBefore
    } = GUARDRAIL_PALETTE_EN_LABELS;
    const paletteLabels: GuardrailPaletteLabels = paletteBefore;
    const resolved = resolveGuardrailPaletteLabels(undefined, paletteLabels);
    expect([
      resolved.search,
      resolved.clearSearch,
      resolved.noMatches,
      resolved.sourceFilter,
      resolved.sourceAll,
      resolved.sourceUipath,
    ]).toEqual([
      'Search guardrails',
      'Clear search',
      'No matching guardrails',
      'Guardrail source',
      'All',
      'UiPath',
    ]);
  });

  it('resolves the preview keys for a complete form label object written before them', () => {
    const {
      previewOption: _chip,
      previewOptionLabel: _suffix,
      ...formBefore
    } = GUARDRAIL_FORM_EN_LABELS;
    const formLabels: GuardrailValidatorFormLabels = formBefore;
    const resolved = resolveGuardrailFormLabels(undefined, formLabels);
    expect([resolved.previewOption, resolved.previewOptionLabel]).toEqual([
      'Preview',
      '{{label}} (Preview)',
    ]);
  });

  it('merges validator form labels', () => {
    const labels = resolveGuardrailFormLabels({ addItem: 'Hinzufügen' }, { addItem: 'Add row' });

    expect(labels.addItem).toBe('Add row');
    expect(labels.enumPlaceholder).toBe(GUARDRAIL_FORM_EN_LABELS.enumPlaceholder);
  });
});

describe('the shared canvas catalog', () => {
  // Shared with every component's i18n test; `__fixtures__/catalog-coverage` says why these
  // two scans and not a translation-coverage one.
  it('carries every list message with the same English', () => {
    expect(findCatalogDrift(GUARDRAIL_LIST_EN_MESSAGES)).toEqual({ missing: [], drifted: [] });
  });

  it('carries no list message the source no longer declares', () => {
    expect(findCatalogOrphans(GUARDRAIL_LIST_EN_MESSAGES, 'guardrails.list.')).toEqual([]);
  });

  it('carries every palette message with the same English', () => {
    expect(findCatalogDrift(GUARDRAIL_PALETTE_EN_MESSAGES)).toEqual({ missing: [], drifted: [] });
  });

  it('carries no palette message the source no longer declares', () => {
    expect(findCatalogOrphans(GUARDRAIL_PALETTE_EN_MESSAGES, 'guardrails.palette.')).toEqual([]);
  });

  it('carries every remove-dialog message with the same English', () => {
    expect(findCatalogDrift(GUARDRAIL_REMOVE_DIALOG_EN_MESSAGES)).toEqual({
      missing: [],
      drifted: [],
    });
  });

  it('carries no remove-dialog message the source no longer declares', () => {
    expect(
      findCatalogOrphans(GUARDRAIL_REMOVE_DIALOG_EN_MESSAGES, 'guardrails.remove-dialog.')
    ).toEqual([]);
  });

  it('carries every centralized message with the same English', () => {
    expect(findCatalogDrift(CENTRALIZED_GUARDRAILS_EN_MESSAGES)).toEqual({
      missing: [],
      drifted: [],
    });
  });

  it('names a centralized detection scope the way the per-agent builder’s definition does', () => {
    // The builder's copy arrives on the backend definition; the centralized details need it
    // when the definition does not carry the parameter, so the two must read the same.
    expect([
      CENTRALIZED_GUARDRAILS_EN_LABELS.detectionScopeFallback,
      CENTRALIZED_GUARDRAILS_EN_LABELS.detectionScopeText,
      CENTRALIZED_GUARDRAILS_EN_LABELS.detectionScopeFiles,
      CENTRALIZED_GUARDRAILS_EN_LABELS.detectionScopeBoth,
    ]).toEqual(['Detection scope', 'Text only', 'Files only', 'Text and files']);
  });

  it('still accepts a centralized labels table without the detection scope labels', () => {
    type Legacy = Omit<
      CentralizedGuardrailsLabels,
      | 'detectionScopeFallback'
      | 'detectionScopeText'
      | 'detectionScopeFiles'
      | 'detectionScopeBoth'
      | 'scope'
      | 'detection'
      | 'detectionText'
      | 'detectionFiles'
    >;
    expectTypeOf<Legacy>().toExtend<CentralizedGuardrailsLabels>();
  });

  it('carries no centralized message the source no longer declares', () => {
    expect(
      findCatalogOrphans(CENTRALIZED_GUARDRAILS_EN_MESSAGES, 'guardrails.centralized.')
    ).toEqual([]);
  });

  it('carries every subagent details message with the same English', () => {
    expect(findCatalogDrift(SUBAGENT_GUARDRAIL_DETAILS_EN_MESSAGES)).toEqual({
      missing: [],
      drifted: [],
    });
  });

  it('carries no subagent details message the source no longer declares', () => {
    expect(
      findCatalogOrphans(SUBAGENT_GUARDRAIL_DETAILS_EN_MESSAGES, 'guardrails.subagent.')
    ).toEqual([]);
  });

  it('carries every rules message with the same English', () => {
    expect(findCatalogDrift(GUARDRAIL_RULES_EN_MESSAGES)).toEqual({ missing: [], drifted: [] });
  });

  it('carries no rules message the source no longer declares', () => {
    expect(findCatalogOrphans(GUARDRAIL_RULES_EN_MESSAGES, 'guardrails.rules.')).toEqual([]);
  });

  it('carries every classifier message with the same English', () => {
    expect(findCatalogDrift(GUARDRAIL_CLASSIFIER_EN_MESSAGES)).toEqual({
      missing: [],
      drifted: [],
    });
  });

  it('carries no classifier message the source no longer declares', () => {
    expect(findCatalogOrphans(GUARDRAIL_CLASSIFIER_EN_MESSAGES, 'guardrails.classifier.')).toEqual(
      []
    );
  });

  it('carries every custom builder message with the same English', () => {
    expect(findCatalogDrift(CUSTOM_GUARDRAIL_BUILDER_EN_MESSAGES)).toEqual({
      missing: [],
      drifted: [],
    });
  });

  it('carries no custom builder message the source no longer declares', () => {
    expect(
      findCatalogOrphans(CUSTOM_GUARDRAIL_BUILDER_EN_MESSAGES, 'guardrails.custom-builder.')
    ).toEqual([]);
  });

  it('carries every file-support message with the same English', () => {
    expect(findCatalogDrift(GUARDRAIL_FILE_SUPPORT_EN_MESSAGES)).toEqual({
      missing: [],
      drifted: [],
    });
  });

  it('carries no file-support message the source no longer declares', () => {
    expect(
      findCatalogOrphans(GUARDRAIL_FILE_SUPPORT_EN_MESSAGES, 'guardrails.file-support.')
    ).toEqual([]);
  });

  it('resolves the rules block’s one reused id from the validator form, with its English', () => {
    expect(GUARDRAIL_RULES_EN_MESSAGES['guardrails.form.more-information']).toBe(
      GUARDRAIL_FORM_EN_LABELS.moreInformation
    );
  });

  it('resolves the reused ids from the blocks that own them, with identical English', () => {
    const reused: Record<string, string> = {};
    for (const id of REUSED_IDS) {
      const message = CENTRALIZED_GUARDRAILS_EN_MESSAGES[id];
      expect(message).toBeDefined();
      reused[id] = message as string;
    }

    expect(findCatalogDrift(reused)).toEqual({ missing: [], drifted: [] });
  });
});

describe('resolveGuardrailFileSupportLabels', () => {
  it('returns the English defaults when given nothing', () => {
    expect(resolveGuardrailFileSupportLabels()).toEqual(GUARDRAIL_FILE_SUPPORT_EN_LABELS);
  });

  it('lets an override win over the catalog', () => {
    const resolved = resolveGuardrailFileSupportLabels(
      { notSupported: 'from catalog' },
      { notSupported: 'from host' }
    );

    expect(resolved.notSupported).toBe('from host');
  });

  it('keeps the format names nobody overrode', () => {
    // `formats` is nested, so a shallow merge would drop the four not restated.
    const resolved = resolveGuardrailFileSupportLabels(undefined, {
      formats: { Pdf: 'PDF files' } as GuardrailFileSupportLabels['formats'],
    });

    expect(resolved.formats).toEqual({
      ...GUARDRAIL_FILE_SUPPORT_EN_LABELS.formats,
      Pdf: 'PDF files',
    });
  });

  it('keeps the English `{{token}}` convention in the interpolated messages', () => {
    expect(GUARDRAIL_FILE_SUPPORT_EN_LABELS.supportedFormats).toContain('{{formats}}');
  });

  it('stores the catalog messages with ICU placeholders, not the {{token}} convention', () => {
    expect(GUARDRAIL_FILE_SUPPORT_EN_MESSAGES['guardrails.file-support.supported-formats']).toBe(
      'Reads file contents ({formats})'
    );
  });
});
