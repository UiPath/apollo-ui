import { z } from 'zod';
import { toDateValue } from '@/lib/date-value';
import type { CustomValueType, FieldType, ValidationConfig, ValueModeId } from './form-schema';
import { type CodecContext, isDecodedEmpty, type ValueModeCodec } from './value-modes';

export type { CustomValueType };

import { RulesEngine } from './rules-engine';

/**
 * Validation Converter
 *
 * Converts JSON-serializable ValidationConfig to Zod schemas at runtime.
 * This is the bridge between declarative validation config and runtime validation.
 */

/**
 * Convert a ValidationConfig to a Zod schema based on field type
 *
 * @param config - The validation configuration (JSON-serializable)
 * @param fieldType - The field type to determine base schema
 * @returns A Zod schema for runtime validation
 *
 * @example
 * const schema = validationConfigToZod(
 *   { required: true, minLength: 2, email: true },
 *   "email"
 * );
 * // Returns: z.string().min(2).email()
 */
export function validationConfigToZod(
  config: ValidationConfig | undefined,
  fieldType: FieldType,
  /**
   * Declared shape of a `type: 'custom'` field's value. Custom fields otherwise validate as
   * `z.any()`, where `required` and the array constraints are no-ops.
   */
  customValueType?: CustomValueType
): z.ZodTypeAny {
  if (fieldType === 'display') return z.any();
  // Get base schema for field type
  let schema = getBaseSchemaForType(fieldType, customValueType);

  // If no config, return optional base schema
  if (!config) {
    return withDateParsing(schema.nullish(), fieldType);
  }

  // Apply type-specific constraints
  schema = applyStringConstraints(schema, config, fieldType, customValueType);
  schema = applyNumberConstraints(schema, config, fieldType, customValueType);
  schema = applyArrayConstraints(schema, config, fieldType, customValueType);

  // Apply required/optional
  if (config.required) {
    const requiredMessage = config.messages?.required || 'This field is required';

    // Strings: `.min(n)` accepts whitespace, so required goes through the shared predicate that
    // the conditional-required superRefine also uses — otherwise the same `required: true`
    // means different things depending on whether the field happens to carry rules. A
    // `.refine` rather than `.trim().min(1)`, which would mutate the submitted value.
    //
    // Applied irrespective of `minLength`: gating on its absence left `{ required: true,
    // minLength: 3 }` accepting '   ', since three spaces satisfy `.min(3)` — so declaring a
    // length constraint silently turned the emptiness check off.
    if (isStringType(fieldType, customValueType)) {
      schema = schema.refine((value) => !isEmptyFieldValue(value), { message: requiredMessage });
    }
    // Arrays: an empty array is a filled-in field to zod, so a required multiselect or
    // string-list would otherwise submit with nothing selected. An explicit `minItems` below
    // one is no effective constraint, so required still has to apply its own.
    if (
      isArrayType(fieldType, customValueType) &&
      (config.minItems == null || config.minItems < 1)
    ) {
      schema = (schema as z.ZodArray<z.ZodTypeAny>).min(1, requiredMessage);
    }
    // An unrecognised date reaches the schema as undefined, so missing is its only failure.
    if (isDateType(fieldType)) {
      schema = z.date({ error: requiredMessage });
    }
    return withDateParsing(applyCustomExpression(schema, config), fieldType);
  }

  // `null` too: it is a cleared field's value, as react-hook-form expects one to be.
  return withDateParsing(applyCustomExpression(schema, config).nullish(), fieldType);
}

function isDateType(fieldType: FieldType): boolean {
  return fieldType === 'date' || fieldType === 'datetime';
}

// Outside the optional wrapper: an unrecognised value must read as absent, not fail `z.date()`.
function withDateParsing(schema: z.ZodTypeAny, fieldType: FieldType): z.ZodTypeAny {
  return isDateType(fieldType) ? z.preprocess(toDateValue, schema) : schema;
}

export interface ModeAwareSchemaOptions {
  codec: ValueModeCodec;
  context: CodecContext;
  /** Whether the value, in any mode, must be non-empty. */
  required: boolean;
  requiredMessage?: string;
  /** Validation per mode other than `literal`, from `ValueModeDefinition.validate`. */
  validators?: Partial<Record<ValueModeId, ModeValidator>>;
}

export type ModeValidator = (value: unknown, ctx: CodecContext) => string | undefined;

/**
 * Validation for a field with value modes. A `literal` value is decoded and validated by the
 * field type's own schema; a value in any other mode is checked for `required` and by its mode.
 */
export function modeAwareSchema(
  literalSchema: z.ZodTypeAny,
  { codec, context, required, requiredMessage, validators }: ModeAwareSchemaOptions
): z.ZodTypeAny {
  return z.any().superRefine((stored: unknown, ctx: z.RefinementCtx) => {
    const decoded = codec.decode(stored, context);
    const empty = isDecodedEmpty(codec, decoded, context);
    // One message for a missing value in every mode, rather than the field type's own error.
    if (empty && required) {
      ctx.addIssue({ code: 'custom', message: requiredMessage || 'This field is required' });
      return;
    }
    if (empty) return;
    if (decoded.mode === 'literal') {
      const result = literalSchema.safeParse(decoded.value);
      if (!result.success) {
        for (const issue of result.error.issues) {
          ctx.addIssue({ code: 'custom', message: issue.message, path: issue.path });
        }
      }
      return;
    }
    const message = validators?.[decoded.mode]?.(decoded.value, context);
    if (message) ctx.addIssue({ code: 'custom', message });
  });
}

/**
 * `ValidationConfig.custom` — a jsep expression evaluated against `{ value }`. Declared and
 * serialized since the schema's first version but never enforced until now.
 *
 * The evaluator handles literals, identifiers, member access, and binary/unary/conditional
 * operators. Anything else — notably calls, so `value.some(...)` and `value.trim().length > 0`
 * — parses cleanly and then throws while evaluating. Treating that throw as "the check
 * failed" would pin the field permanently invalid and log on every keystroke, so an
 * expression the evaluator cannot handle is not enforced at all: a schema authoring mistake
 * must not block the user.
 */
function applyCustomExpression(schema: z.ZodTypeAny, config: ValidationConfig): z.ZodTypeAny {
  if (!config.custom) return schema;
  const expression = config.custom;
  const message = config.messages?.custom || 'This value is not valid';

  return schema.superRefine((value: unknown, ctx: z.RefinementCtx) => {
    const result = RulesEngine.tryEvaluateExpression(expression, { value });
    if (!result.ok) return;
    if (!result.value) {
      ctx.addIssue({ code: 'custom', message });
    }
  });
}

/**
 * Get the base Zod schema for a field type
 */
function getBaseSchemaForType(
  fieldType: FieldType,
  customValueType?: CustomValueType
): z.ZodTypeAny {
  switch (fieldType) {
    case 'text':
    case 'textarea':
      return z.string();

    case 'email':
      return z.string().email();

    case 'number':
    case 'slider':
      return z.coerce.number();

    case 'checkbox':
    case 'switch':
    case 'boolean':
      return z.boolean();

    case 'select':
    case 'radio':
      return z.string();

    case 'multiselect':
    case 'string-list':
      return z.array(z.string());

    case 'date':
    case 'datetime':
      // Parsed by `withDateParsing`; coercion would turn numbers and locale strings into dates.
      return z.date();

    case 'display':
      return z.any();

    case 'file':
      // File validation is typically handled separately by the file input
      return z.any();

    case 'custom':
      switch (customValueType) {
        case 'string':
          return z.string();
        case 'number':
          return z.number();
        case 'boolean':
          return z.boolean();
        case 'string-array':
          return z.array(z.string());
        default:
          // Undeclared shape: nothing can be enforced, so `required` stays a no-op by design.
          return z.any();
      }

    default:
      return z.string();
  }
}

/**
 * Check if field type uses string schema
 */
/**
 * The one definition of "empty" for a required field. Exported so the resolver and the
 * conditional-required `superRefine` in metadata-form agree — they used to disagree, with
 * the narrower resolver path missing whitespace-only strings.
 */
export function isEmptyFieldValue(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

function isStringType(fieldType: FieldType, customValueType?: CustomValueType): boolean {
  if (fieldType === 'custom') return customValueType === 'string';
  return ['text', 'textarea', 'email', 'select', 'radio'].includes(fieldType);
}

/**
 * Check if field type uses number schema
 */
function isNumberType(fieldType: FieldType, customValueType?: CustomValueType): boolean {
  if (fieldType === 'custom') return customValueType === 'number';
  return ['number', 'slider'].includes(fieldType);
}

/**
 * Check if field type uses array schema
 */
function isArrayType(fieldType: FieldType, customValueType?: CustomValueType): boolean {
  if (fieldType === 'custom') return customValueType === 'string-array';
  return ['multiselect', 'string-list'].includes(fieldType);
}

/**
 * Apply string-specific constraints to schema
 */
function applyStringConstraints(
  schema: z.ZodTypeAny,
  config: ValidationConfig,
  fieldType: FieldType,
  customValueType?: CustomValueType
): z.ZodTypeAny {
  if (!isStringType(fieldType, customValueType)) {
    return schema;
  }

  let stringSchema = schema as z.ZodString;

  // Min length
  if (config.minLength != null) {
    stringSchema = stringSchema.min(
      config.minLength,
      config.messages?.minLength || `Must be at least ${config.minLength} characters`
    );
  }

  // Max length
  if (config.maxLength != null) {
    stringSchema = stringSchema.max(
      config.maxLength,
      config.messages?.maxLength || `Must be at most ${config.maxLength} characters`
    );
  }

  // Pattern (regex)
  if (config.pattern) {
    try {
      const regex = new RegExp(config.pattern);
      stringSchema = stringSchema.regex(regex, config.messages?.pattern || 'Invalid format');
    } catch {
      // Invalid regex pattern, skip
      console.warn(`Invalid regex pattern: ${config.pattern}`);
    }
  }

  // Email validation (if not already email type)
  if (config.email && fieldType !== 'email') {
    stringSchema = stringSchema.email(config.messages?.email || 'Invalid email address');
  }

  // URL validation
  if (config.url) {
    stringSchema = stringSchema.url(config.messages?.url || 'Invalid URL');
  }

  return stringSchema;
}

/**
 * Apply number-specific constraints to schema
 */
function applyNumberConstraints(
  schema: z.ZodTypeAny,
  config: ValidationConfig,
  fieldType: FieldType,
  customValueType?: CustomValueType
): z.ZodTypeAny {
  if (!isNumberType(fieldType, customValueType)) {
    return schema;
  }

  let numberSchema = schema as z.ZodNumber;

  // Integer constraint
  if (config.integer) {
    numberSchema = numberSchema.int(config.messages?.integer || 'Must be a whole number');
  }

  // Min value
  if (config.min != null) {
    numberSchema = numberSchema.min(
      config.min,
      config.messages?.min || `Must be at least ${config.min}`
    );
  }

  // Max value
  if (config.max != null) {
    numberSchema = numberSchema.max(
      config.max,
      config.messages?.max || `Must be at most ${config.max}`
    );
  }

  // Positive
  if (config.positive) {
    numberSchema = numberSchema.positive(config.messages?.positive || 'Must be a positive number');
  }

  // Negative
  if (config.negative) {
    numberSchema = numberSchema.negative(config.messages?.negative || 'Must be a negative number');
  }

  return numberSchema;
}

/**
 * Apply array-specific constraints to schema
 */
function applyArrayConstraints(
  schema: z.ZodTypeAny,
  config: ValidationConfig,
  fieldType: FieldType,
  customValueType?: CustomValueType
): z.ZodTypeAny {
  if (!isArrayType(fieldType, customValueType)) {
    return schema;
  }

  let arraySchema = schema as z.ZodArray<z.ZodTypeAny>;

  // Min items
  if (config.minItems != null) {
    arraySchema = arraySchema.min(
      config.minItems,
      config.messages?.minItems || `Select at least ${config.minItems} item(s)`
    );
  }

  // Max items
  if (config.maxItems != null) {
    arraySchema = arraySchema.max(
      config.maxItems,
      config.messages?.maxItems || `Select at most ${config.maxItems} item(s)`
    );
  }

  return arraySchema;
}

/**
 * Build a complete Zod object schema from field validations
 *
 * @param fields - Array of field metadata with validation configs
 * @returns A Zod object schema for the entire form
 */
export function buildZodSchemaFromFields(
  fields: Array<{
    name: string;
    type: FieldType;
    validation?: ValidationConfig;
    /**
     * Declared shape of a `type: 'custom'` field. Accepted here as well as by
     * `validationConfigToZod`, otherwise a schema built through this helper validates every
     * typed custom field as `z.any()` and its `required` / `minItems` quietly do nothing.
     */
    valueType?: CustomValueType;
  }>
): z.ZodObject<Record<string, z.ZodTypeAny>> {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    shape[field.name] = validationConfigToZod(field.validation, field.type, field.valueType);
  }

  return z.object(shape);
}

/**
 * Merge multiple ValidationConfigs (for rule-based validation changes)
 *
 * @param base - Base validation config
 * @param override - Override validation config from rule effects
 * @returns Merged validation config
 */
export function mergeValidationConfigs(
  base: ValidationConfig | undefined,
  override: ValidationConfig | undefined
): ValidationConfig | undefined {
  if (!base && !override) return undefined;
  if (!base) return override;
  if (!override) return base;

  return {
    ...base,
    ...override,
    messages: {
      ...base.messages,
      ...override.messages,
    },
  };
}
