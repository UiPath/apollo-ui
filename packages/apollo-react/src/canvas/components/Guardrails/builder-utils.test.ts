import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type GuardrailAction,
  type GuardrailDefinition,
  type GuardrailEscalateRecipient,
  GuardrailRecipientType,
} from './builder-types';
import {
  createDefaultGuardrailAction,
  generateGuardrailId,
  getGuardrailActionErrorFields,
  getGuardrailSelectorErrorFields,
  initGuardrailBuilderFormData,
  isGuardrailScopeSupported,
} from './builder-utils';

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

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('generateGuardrailId', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('produces a v4 UUID', () => {
    expect(generateGuardrailId()).toMatch(UUID_V4);
  });

  it('mints a fresh id each time', () => {
    expect(generateGuardrailId()).not.toBe(generateGuardrailId());
  });

  it('builds a v4 UUID from getRandomValues without crypto.randomUUID (insecure contexts)', () => {
    // Single-digit bytes need padding; 0xff at 6 and 8 exercises both version and variant masks.
    const getRandomValues = vi.fn((bytes: Uint8Array) => {
      bytes.set([0, 1, 2, 3, 4, 5, 0xff, 7, 0xff, 9, 10, 11, 12, 13, 14, 15]);
      return bytes;
    });
    vi.stubGlobal('crypto', { getRandomValues });

    expect(generateGuardrailId()).toBe('00010203-0405-4f07-bf09-0a0b0c0d0e0f');
    expect(getRandomValues).toHaveBeenCalledTimes(1);
  });
});

describe('createDefaultGuardrailAction', () => {
  it('creates the per-type default payloads', () => {
    expect(createDefaultGuardrailAction('log')).toEqual({
      $actionType: 'log',
      severityLevel: 'Info',
    });
    expect(createDefaultGuardrailAction('block')).toEqual({ $actionType: 'block', reason: '' });
    expect(createDefaultGuardrailAction('filter')).toEqual({ $actionType: 'filter', fields: [] });
    expect(createDefaultGuardrailAction('escalate')).toEqual({
      $actionType: 'escalate',
      app: { id: '', version: '', name: '' },
      recipient: { type: GuardrailRecipientType.User, value: '', displayName: '' },
    });
    expect(createDefaultGuardrailAction('failAndRetry')).toEqual({
      $actionType: 'failAndRetry',
      maxFailedAttempts: 3,
    });
  });
});

describe('isGuardrailScopeSupported', () => {
  it('limits mask and fail & retry, and no other action', () => {
    const scopesOf = (type: GuardrailAction['$actionType']) =>
      (['Agent', 'Llm', 'Tool'] as const).filter((scope) => isGuardrailScopeSupported(type, scope));

    expect(scopesOf('mask')).toEqual(['Agent', 'Tool']);
    expect(scopesOf('failAndRetry')).toEqual(['Tool']);
    expect(scopesOf('userConfirmation')).toEqual(['Tool']);
    for (const type of ['log', 'block', 'filter', 'escalate'] as const) {
      expect(scopesOf(type)).toEqual(['Agent', 'Llm', 'Tool']);
    }
  });
});

describe('getGuardrailActionErrorFields', () => {
  it('flags an empty block reason', () => {
    expect(getGuardrailActionErrorFields({ $actionType: 'block', reason: '  ' })).toEqual([
      'blockReason',
    ]);
    expect(getGuardrailActionErrorFields({ $actionType: 'block', reason: 'why' })).toEqual([]);
  });

  it('flags an empty filter field selection', () => {
    expect(getGuardrailActionErrorFields({ $actionType: 'filter', fields: [] })).toEqual([
      'filterFields',
    ]);
    expect(getGuardrailActionErrorFields({ $actionType: 'filter', fields: [{}] })).toEqual([]);
  });

  it('flags missing escalate recipient and app', () => {
    const empty: GuardrailAction = {
      $actionType: 'escalate',
      app: { id: '', version: '', name: '' },
      recipient: { type: GuardrailRecipientType.User, value: '', displayName: '' },
    };
    expect(getGuardrailActionErrorFields(empty)).toEqual(['recipient', 'actionApp']);

    const filled: GuardrailAction = {
      $actionType: 'escalate',
      app: { id: 'app-1', version: '1', name: 'Escalation app' },
      recipient: { type: GuardrailRecipientType.StaticEmail, value: 'a@b.c' },
    };
    expect(getGuardrailActionErrorFields(filled)).toEqual([]);
  });

  it('treats a filled asset recipient as valid (validated on assetName)', () => {
    const assetRecipient: GuardrailAction = {
      $actionType: 'escalate',
      app: { id: 'app-1', version: '1', name: 'App' },
      recipient: { type: GuardrailRecipientType.AssetEmail, assetName: 'asset' },
    };
    expect(getGuardrailActionErrorFields(assetRecipient)).toEqual([]);
  });

  it('flags failed attempts that are not a whole number from 2 to 10', () => {
    const fieldsFor = (maxFailedAttempts: number) =>
      getGuardrailActionErrorFields({ $actionType: 'failAndRetry', maxFailedAttempts });

    for (const invalid of [Number.NaN, 1, 11, 2.5]) {
      expect(fieldsFor(invalid)).toEqual(['maxFailedAttempts']);
    }
    for (const valid of [2, 10]) expect(fieldsFor(valid)).toEqual([]);
  });

  it('never flags a log action', () => {
    expect(getGuardrailActionErrorFields({ $actionType: 'log', severityLevel: 'Info' })).toEqual(
      []
    );
  });
});

describe('getGuardrailSelectorErrorFields', () => {
  it('requires at least one scope', () => {
    expect(getGuardrailSelectorErrorFields({ scopes: [] })).toEqual(['scopes']);
  });

  it('requires tools when the Tool scope is selected', () => {
    expect(getGuardrailSelectorErrorFields({ scopes: ['Tool'] })).toEqual(['toolNames']);
    expect(getGuardrailSelectorErrorFields({ scopes: ['Tool'], matchNames: [] })).toEqual([
      'toolNames',
    ]);
    expect(getGuardrailSelectorErrorFields({ scopes: ['Tool'], matchNames: ['ToolA'] })).toEqual(
      []
    );
  });

  it('accepts non-Tool scopes without matchNames', () => {
    expect(getGuardrailSelectorErrorFields({ scopes: ['Agent', 'Llm'] })).toEqual([]);
  });
});

describe('getGuardrailActionErrorFields — asset recipients', () => {
  it('treats a filled assetName as a valid recipient and an empty one as invalid', () => {
    const base = {
      $actionType: 'escalate' as const,
      app: { id: 'app1', version: '1', name: 'App' },
    };
    expect(
      getGuardrailActionErrorFields({
        ...base,
        recipient: { type: GuardrailRecipientType.AssetEmail, assetName: 'EmailAsset' },
      })
    ).toEqual([]);
    expect(
      getGuardrailActionErrorFields({
        ...base,
        recipient: { type: GuardrailRecipientType.AssetGroupName, assetName: '  ' },
      })
    ).toEqual(['recipient']);
  });
});

describe('getGuardrailActionErrorFields — recipient types it does not model', () => {
  it.each([
    [7, { type: 7, argumentName: '' }],
    [9, { type: 9, value: '', displayName: '' }],
    [11, { type: 11, value: '' }],
  ])('leaves type %i to the host instead of flagging or throwing', (_type, recipient) => {
    expect(
      getGuardrailActionErrorFields({
        $actionType: 'escalate',
        app: { id: 'app1', version: '1', name: 'App' },
        // Agents' types 7-11 reach the form through a host cast.
        recipient: recipient as unknown as GuardrailEscalateRecipient,
      })
    ).toEqual([]);
  });
});

describe('initGuardrailBuilderFormData', () => {
  it('copies an existing guardrail verbatim', () => {
    const existing = {
      id: 'g1',
      $guardrailType: 'builtInValidator' as const,
      name: 'Mine',
      description: 'desc',
      selector: { scopes: ['Tool' as const], matchNames: ['OtherTool'] },
      action: { $actionType: 'log' as const, severityLevel: 'Info' as const },
      enabledForEvals: false,
      validatorType: 'pii_detection',
      validatorParameters: [],
    };

    const form = initGuardrailBuilderFormData(makeDef(), 'Tool', existing, 'MyTool');
    expect(form.id).toBe('g1');
    expect(form.selector.matchNames).toEqual(['OtherTool']);
    expect(form.enabledForEvals).toBe(false);
  });

  it('sets matchNames when scope is Tool and toolName is provided', () => {
    const form = initGuardrailBuilderFormData(makeDef(), 'Tool', undefined, 'MyTool');
    expect(form.selector.scopes).toEqual(['Tool']);
    expect(form.selector.matchNames).toEqual(['MyTool']);
  });

  it('does not set matchNames when scope is Tool but no toolName', () => {
    const form = initGuardrailBuilderFormData(makeDef(), 'Tool');
    expect(form.selector.scopes).toEqual(['Tool']);
    expect(form.selector.matchNames).toBeUndefined();
  });

  it('falls back to the first allowedScope when the opening scope is not allowed (non-Agent too)', () => {
    // The palette filters by allowedScopes before opening, but a disallowed opening scope
    // must never seed a selector the user can't fix (the scope selector renders only for Agent).
    const form = initGuardrailBuilderFormData(
      makeDef({ allowedScopes: ['Agent', 'Llm'] }),
      'Tool',
      undefined,
      'MyTool'
    );
    expect(form.selector.scopes).toEqual(['Agent']);
    expect(form.selector.matchNames).toBeUndefined();
  });

  it('falls back to first allowedScope when Agent is not allowed', () => {
    const form = initGuardrailBuilderFormData(
      makeDef({ allowedScopes: ['Llm', 'Tool'] }),
      'Agent',
      undefined,
      'MyTool'
    );
    expect(form.selector.scopes).toEqual(['Llm']);
    expect(form.selector.matchNames).toBeUndefined();
  });

  it('sets matchNames when Agent scope falls back to Tool', () => {
    const form = initGuardrailBuilderFormData(
      makeDef({ allowedScopes: ['Tool'] }),
      'Agent',
      undefined,
      'MyTool'
    );
    expect(form.selector.scopes).toEqual(['Tool']);
    expect(form.selector.matchNames).toEqual(['MyTool']);
  });

  it('seeds defaults with null coercion for create mode', () => {
    const definition = makeDef({
      parameters: [
        { id: 'prompt', type: 'text', label: 'Prompt', required: true, defaultValue: null },
        {
          id: 'examples',
          type: 'text-list',
          label: 'Examples',
          required: false,
          defaultValue: null,
        },
      ],
    });
    const form = initGuardrailBuilderFormData(definition, 'Agent');

    expect(form.validatorParameters).toEqual([
      { $parameterType: 'text', id: 'prompt', value: '' },
      { $parameterType: 'text-list', id: 'examples', value: [] },
    ]);
    expect(form.action).toEqual({ $actionType: 'log', severityLevel: 'Info' });
    expect(form.enabledForEvals).toBe(true);
    expect(form.name).toBe('PII Detection');
  });
});
