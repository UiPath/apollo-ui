import type { FieldValues, UseFormReturn } from 'react-hook-form';
import type { ValueMode } from '@/components/ui/field-addons/value-mode-strings';
import type { VariablePickerItem } from '@/components/ui/variable-picker';
import type { FieldActionRegistry, FieldActionsPluginConfig } from './field-actions';
import type { MetadataFormStringOverrides, MetadataFormStrings } from './form-strings';
import type {
  FieldControlRegistration,
  ValueModeControlHandle,
  ValueModeRegistry,
  ValueModesPluginConfig,
} from './value-modes';

/**
 * Core Schema Types for Apollo-Wind Metadata Forms
 * Designed for enterprise automation workflows with extensibility
 *
 * Uses discriminated unions for type-safe field metadata
 */

// ============================================================================
// Field-Level Schema - Base Types
// ============================================================================

/**
 * Field option for select, multiselect, and radio fields
 */
export interface FieldOption {
  label: string;
  value: string | number | boolean;
  disabled?: boolean;
  /** Sub-label under the label. Shown by the `cards` radio variant. */
  description?: string;
  /** Short badge beside the label, such as a recommendation marker. */
  tag?: string;
}

/**
 * Grid layout configuration
 */
export interface GridConfig {
  span?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
  order?: number;
  breakpoint?: 'sm' | 'md' | 'lg' | 'xl';
}

/**
 * Data source for dynamic options
 */
export type DataSource =
  | { type: 'static'; options: FieldOption[] }
  | {
      type: 'fetch';
      url: string;
      method?: 'GET' | 'POST';
      transform?: string;
      params?: Record<string, unknown>;
    }
  | {
      type: 'remote';
      endpoint: string;
      method?: 'GET' | 'POST';
      params?: Record<string, unknown>;
      transform?: string;
    }
  | { type: 'computed'; dependency: string[]; compute: string };

/**
 * Condition for rules engine
 */
export interface FieldCondition {
  when: string; // Field path (e.g., "user.type")
  is?: unknown;
  isNot?: unknown;
  in?: unknown[];
  notIn?: unknown[];
  matches?: string; // Regex pattern
  custom?: string; // Expression string for jsep evaluation
  /**
   * `true` holds when the value is unset, `''`, an empty list, or an object with no keys; `false`
   * when it is none of those. Releases before this key ignore it, and the condition never holds.
   */
  empty?: boolean;
}

/**
 * Rule for conditional behavior
 */
export interface FieldRule {
  id: string;
  conditions: FieldCondition[];
  operator?: 'AND' | 'OR';
  effects: {
    visible?: boolean;
    disabled?: boolean;
    required?: boolean;
    value?: unknown;
    options?: DataSource;
    validate?: ValidationConfig;
  };
}

/**
 * Validation error messages
 * Used within ValidationConfig for custom error text
 */
export interface ValidationMessages {
  required?: string;
  minLength?: string;
  maxLength?: string;
  pattern?: string;
  min?: string;
  max?: string;
  email?: string;
  url?: string;
  integer?: string;
  positive?: string;
  negative?: string;
  minItems?: string;
  maxItems?: string;
  custom?: string;
}

/**
 * Validation configuration - JSON-serializable
 *
 * Maps 1:1 to JSON for database storage and API transmission.
 * Converted to Zod schema at runtime for actual validation.
 *
 * @example
 * // Simple required email
 * { required: true, email: true, messages: { email: "Invalid email" } }
 *
 * @example
 * // Password with constraints
 * {
 *   required: true,
 *   minLength: 8,
 *   pattern: "^(?=.*[A-Z])(?=.*[0-9]).*$",
 *   messages: {
 *     minLength: "Password must be at least 8 characters",
 *     pattern: "Must contain uppercase letter and number"
 *   }
 * }
 */
export interface ValidationConfig {
  // Presence
  required?: boolean;

  // String constraints
  minLength?: number;
  maxLength?: number;
  pattern?: string; // Regex pattern as string
  email?: boolean; // Apply email validation
  url?: boolean; // Apply URL validation

  // Number constraints
  min?: number;
  max?: number;
  integer?: boolean;
  positive?: boolean;
  negative?: boolean;

  // Array constraints (for multiselect, file)
  minItems?: number;
  maxItems?: number;

  // File constraints
  maxFileSize?: number; // In bytes
  allowedTypes?: string[]; // MIME types or extensions like ".pdf", "image/*"

  // Custom validation (jsep expression evaluated at runtime).
  // Single-field only: the scope is `{ value }`, this field's value. The converter builds one
  // zod schema per field, so sibling values are not in scope here and a cross-field expression
  // would silently read `undefined`. Cross-field logic belongs in `rules`, which RulesEngine
  // evaluates against the whole form. Example: "value > 0 && value < 100".
  custom?: string;

  // Error messages (optional overrides for each constraint)
  messages?: ValidationMessages;
}

// ============================================================================
// Value modes
// ============================================================================

/** A value mode's id. apollo-wind ships `literal`, `expression`, `variable` and `prompt`. */
/** A built-in mode or one a plugin defines. Built-in ids autocomplete; any string is accepted. */
export type ValueModeId = ValueMode | (string & {});

/**
 * A control by the name it is registered under in `FormPlugin.valueModes.controlRegistry`, optionally
 * with props of its own. A name rather than the component keeps the schema JSON-serializable.
 *
 * @example 'rich-text'
 * @example { component: 'rich-text', componentProps: { toolbar: false } }
 */
export type ValueModeControlRef =
  | string
  | { component: string; componentProps?: Record<string, unknown> };

/**
 * The modes a field's value can be written in, such as a fixed value or an expression.
 * JSON-serializable: behaviour and geometry come from `FormPlugin.valueModes`.
 *
 * Stored shape, with the default codec:
 * - every write is an envelope, `{ $mode, value }`, fixed values included;
 * - a cleared value keeps its envelope without `value`, `{ $mode }`, so its mode survives;
 * - a raw value is read as a fixed value, on read only: it lets existing data load, and the first
 *   write wraps it. Whatever reads the form's values (submit handlers, plugins, saved drafts) must
 *   expect the envelope once a field adopts value modes; that migration is the host's to make.
 *
 * Rules, conditions and data sources read a field's fixed value only. In any other mode its value
 * is `VALUE_MODE_OPAQUE`: set, but equal to nothing, whatever the codec stores.
 */
export interface ValueModesConfig {
  /** Offered modes in menu order. The first is the mode of an empty value without `defaultMode`. */
  modes: ValueModeId[];
  /** The mode of an empty value. */
  defaultMode?: ValueModeId;
  /** Whether the menu offers the modes. Defaults to more than one mode. */
  switchable?: boolean;
  /**
   * The value's type as the modes describe it, such as `object` or `array`. Picks the built-in
   * Fixed value description and reaches the codec as `CodecContext.expectedType`. Defaults to
   * the field type's own (`number`, `boolean`) or a custom field's `valueType`.
   */
  expectedType?: string;
  /** Whether a glyph ahead of the value marks a mode other than `literal`. Defaults to true. */
  indicator?: boolean;
  /**
   * This field's control per mode, `literal` included: keys are mode ids, values name controls
   * registered in `FormPlugin.valueModes.controlRegistry`. Takes precedence over the plugin's
   * `literalControls` and the mode definition's `control`.
   *
   * @example { literal: 'rich-text', expression: 'code' }
   */
  controls?: Partial<Record<ValueModeId, ValueModeControlRef>>;
  /** A codec registered in `FormPlugin.valueModes.codecs`. Defaults to `'default'`. */
  codec?: string;
  /** Per-field overrides of a mode's title and description. */
  labels?: Partial<Record<ValueModeId, { title?: string; description?: string }>>;
}

/**
 * Base metadata common to all field types
 */
interface BaseFieldMetadata {
  name: string;
  label: string;
  placeholder?: string;
  description?: string;
  defaultValue?: unknown;
  validation?: ValidationConfig;
  dataSource?: DataSource;
  rules?: FieldRule[];
  grid?: GridConfig;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  /** Info tooltip rendered next to the field label. */
  tooltip?: string;
  /** Accessible name of the tooltip trigger (default 'More information'). */
  tooltipAriaLabel?: string;
  /** Renders the field with a mode menu and writes its value through a codec. */
  valueModes?: ValueModesConfig;
  /** Actions behind the label, by id from `FormPlugin.fieldActions.header`, in render order. */
  headerActions?: string[];
  /** Rows of the trailing menu, by id from `FormPlugin.fieldActions.menu`, in render order. */
  menuActions?: string[];
  /** Text after the label, such as the value's type. Renders the field anatomy's header. */
  badge?: string;
}

// ============================================================================
// Field-Specific Metadata (Discriminated Union)
// ============================================================================

export interface TextFieldMetadata extends BaseFieldMetadata {
  type: 'text';
}

export interface EmailFieldMetadata extends BaseFieldMetadata {
  type: 'email';
}

export interface TextareaFieldMetadata extends BaseFieldMetadata {
  type: 'textarea';
  rows?: number;
  /** Autosize floor in rows; takes precedence over `rows` when set. */
  minRows?: number;
  /** DOM maxLength character cap. */
  maxLength?: number;
}

export interface NumberFieldMetadata extends BaseFieldMetadata {
  type: 'number';
  min?: number;
  max?: number;
  step?: number;
}

export interface SelectFieldMetadata extends BaseFieldMetadata {
  type: 'select';
  options?: FieldOption[];
}

export interface MultiSelectFieldMetadata extends BaseFieldMetadata {
  type: 'multiselect';
  options?: FieldOption[];
  /** `chips` renders the options as a row of toggleable chips instead of a searchable dropdown. */
  variant?: 'default' | 'chips';
  maxSelected?: number;
  /** Shown when the search matches nothing (default 'No items found.'). */
  emptyMessage?: string;
  /** Placeholder of the search input (default 'Search...'). */
  searchPlaceholder?: string;
}

export interface RadioFieldMetadata extends BaseFieldMetadata {
  type: 'radio';
  options?: FieldOption[];
  /** `segmented`, `cards` (shows option `description`) or `chips`. All keep radio semantics. */
  variant?: 'default' | 'segmented' | 'cards' | 'chips';
  /**
   * Keeps the label for screen readers only, for a group already named by its section title.
   * The required mark and the tooltip go with it.
   */
  labelHidden?: boolean;
}

export interface CheckboxFieldMetadata extends BaseFieldMetadata {
  type: 'checkbox';
}

export interface SwitchFieldMetadata extends BaseFieldMetadata {
  type: 'switch';
}

/**
 * True / False radios with an unset state: a boolean that may have no value, which a switch or
 * checkbox cannot show.
 */
export interface BooleanFieldMetadata extends BaseFieldMetadata {
  type: 'boolean';
}

/**
 * Reference to another form field's value, used to drive a numeric property
 * (e.g. a slider's `max`) at render time.
 */
export interface FieldRef {
  /** Form field path to watch (react-hook-form name). */
  fromField: string;
  /** Used when the watched value is missing or not a finite positive number. */
  fallback?: number;
}

export interface SliderFieldMetadata extends BaseFieldMetadata {
  type: 'slider';
  min?: number;
  max?: number;
  /**
   * Dynamic upper bound sourced from another form field. Takes precedence
   * over `max` when present. The watched field's value is used as the slider's
   * `max` when it's a finite positive number; otherwise `fallback` is used.
   */
  maxRef?: FieldRef;
  step?: number;
}

export interface DateFieldMetadata extends BaseFieldMetadata {
  type: 'date';
}

export interface DateTimeFieldMetadata extends BaseFieldMetadata {
  type: 'datetime';
  use12Hour?: boolean;
}

export interface FileFieldMetadata extends BaseFieldMetadata {
  type: 'file';
  accept?: string;
  multiple?: boolean;
  maxSize?: number;
  showPreview?: boolean;
}

export interface StringListFieldMetadata extends BaseFieldMetadata {
  type: 'string-list';
  /** Cap on how many rows can be added; the Add button hides at the cap. */
  maxItems?: number;
  /** Per-row character cap (DOM maxLength on each row's textarea). */
  maxLength?: number;
  /** Autosize floor for each row's textarea (default 2). */
  minRows?: number;
  /** Label of the Add button (default 'Add'). */
  addItemLabel?: string;
  /**
   * Aria-label template of each row's remove button; `{{label}}` and `{{position}}` are
   * interpolated (default 'Remove {{label}} {{position}}').
   */
  removeItemAriaLabel?: string;
}

/**
 * A read-only value shown with the field's label. Reads the form value, renders no input and is
 * never validated.
 */
export interface DisplayFieldMetadata extends BaseFieldMetadata {
  type: 'display';
  /** `markdown` renders the value as markdown. Default `text`. */
  format?: 'text' | 'markdown';
  /** Shows the value in a tinted callout instead of inline text. */
  callout?: boolean;
  /** Shown when the value is empty. Without it an empty value renders nothing. */
  emptyText?: string;
  /** Shows the label of the option matching the value, joined for array values. */
  options?: FieldOption[];
  /** `strong` shows the value bold, for amounts and other key figures. */
  emphasis?: 'default' | 'strong';
  /** Shows a trailing parenthetical of the value, such as `$12,450 (threshold $10,000)`, as a hint line under it. */
  trailingHint?: boolean;
}

/** Value shapes a `type: 'custom'` field can declare so metadata constraints apply to it. */
export type CustomValueType = 'string' | 'number' | 'boolean' | 'string-array';

export interface CustomFieldMetadata extends BaseFieldMetadata {
  type: 'custom';
  component: string;
  componentProps?: Record<string, unknown>;
  /**
   * Shape of the value the component owns. Without it the field validates as `z.any()`, so
   * `required` (and `minItems` for lists) silently does nothing — declare it and the normal
   * metadata constraints apply to custom components like any other field.
   */
  valueType?: CustomValueType;
}

/**
 * Discriminated union of all field types
 * TypeScript will enforce that only valid properties exist for each type
 */
export type FieldMetadata =
  | TextFieldMetadata
  | EmailFieldMetadata
  | TextareaFieldMetadata
  | NumberFieldMetadata
  | SelectFieldMetadata
  | MultiSelectFieldMetadata
  | RadioFieldMetadata
  | CheckboxFieldMetadata
  | SwitchFieldMetadata
  | BooleanFieldMetadata
  | SliderFieldMetadata
  | DateFieldMetadata
  | DateTimeFieldMetadata
  | FileFieldMetadata
  | StringListFieldMetadata
  | DisplayFieldMetadata
  | CustomFieldMetadata;

/**
 * Extract the field type from FieldMetadata
 */
export type FieldType = FieldMetadata['type'];

// ============================================================================
// Type Guards
// ============================================================================

export function hasOptions(
  field: FieldMetadata
): field is SelectFieldMetadata | MultiSelectFieldMetadata | RadioFieldMetadata {
  return field.type === 'select' || field.type === 'multiselect' || field.type === 'radio';
}

export function hasMinMaxStep(
  field: FieldMetadata
): field is NumberFieldMetadata | SliderFieldMetadata {
  return field.type === 'number' || field.type === 'slider';
}

export function isFileField(field: FieldMetadata): field is FileFieldMetadata {
  return field.type === 'file';
}

export function isCustomField(field: FieldMetadata): field is CustomFieldMetadata {
  return field.type === 'custom';
}

// ============================================================================
// Form-Level Schema
// ============================================================================

export interface FormSection {
  id: string;
  title?: string;
  description?: string;
  fields: FieldMetadata[];
  collapsible?: boolean;
  defaultExpanded?: boolean;
  conditions?: FieldCondition[]; // Show/hide entire section
  /** `overline` draws the title as a small uppercase label inside the card. */
  titleStyle?: 'default' | 'overline';
}

export interface FormStep {
  id: string;
  title: string;
  description?: string;
  sections: FormSection[];
  validation?: 'onChange' | 'onBlur' | 'onSubmit';
  canSkip?: boolean;
  conditions?: FieldCondition[]; // Show/hide entire step
  /**
   * Message shown (in the `tabs` step variant) when this step has no visible
   * sections. A step that sets this stays in the tab bar even while empty and
   * renders the message in place of its content — e.g. a "Parameters" tab that
   * always shows, reading "No available parameters" for a node with no inputs.
   * Steps without both sections and `emptyState` are hidden from the tab bar.
   */
  emptyState?: string;
}

export interface FormAction {
  id: string;
  type: 'submit' | 'save-draft' | 'reset' | 'custom';
  label: string;
  variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'ghost';
  loading?: boolean;
  disabled?: boolean;
  conditions?: FieldCondition[];
}

/**
 * Base form schema with common properties
 */
interface BaseFormSchema {
  id: string;
  title: string;
  description?: string;
  version?: string;

  // Initial data
  initialData?: Record<string, unknown>;

  // Behavior
  mode?: 'onChange' | 'onBlur' | 'onSubmit' | 'all';
  reValidateMode?: 'onChange' | 'onBlur' | 'onSubmit';

  // Actions
  actions?: FormAction[];

  // Layout
  layout?: {
    columns?: number;
    gap?: number;
    variant?: 'default' | 'compact' | 'spacious';
  };

  // Metadata
  metadata?: Record<string, unknown>;
}

/**
 * Single-page form schema
 */
export interface SinglePageFormSchema extends BaseFormSchema {
  sections: FormSection[];
  steps?: never;
}

/**
 * Multi-step form schema
 */
export interface MultiStepFormSchema extends BaseFormSchema {
  steps: FormStep[];
  sections?: never;
}

/**
 * Form schema - either single-page or multi-step (discriminated union)
 */
export type FormSchema = SinglePageFormSchema | MultiStepFormSchema;

// ============================================================================
// Runtime Context Types
// ============================================================================

// Props interface for custom field components
export interface CustomFieldComponentProps {
  /**
   * The stored value; in the field anatomy (a field with `valueModes`, field actions or a badge),
   * the fixed value, decoded.
   */
  value: unknown;
  onChange: (value: unknown) => void;
  onBlur: () => void;
  name: string;
  field?: FieldMetadata;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  /**
   * In the field anatomy: the handle Insert variable writes through. A component registered as
   * `insertable` without a text input carrying `controlId` as its id attaches one.
   */
  controlRef?: React.Ref<ValueModeControlHandle>;
  /**
   * The id to put on the focusable control, which the label's `htmlFor` points at. It carries the
   * form's id prefix, so it differs from `name` and stays unique when the same schema is mounted twice.
   */
  controlId?: string;
  /** In the field anatomy: the label's id, for a component registered with `labelTarget: 'labelledby'`. */
  labelId?: string;
  /** Id of the changed-field note while the field is flagged; put it on the focusable control. */
  'aria-describedby'?: string;
  [key: string]: unknown; // Allow additional props from componentProps
}

/** Custom components by name, each bare or with its geometry inside the field anatomy. */
export type CustomComponents = Record<
  string,
  | React.ComponentType<CustomFieldComponentProps>
  | FieldControlRegistration<CustomFieldComponentProps>
>;

export interface FormContext<T extends FieldValues = FieldValues> {
  schema: FormSchema;
  form: UseFormReturn<T>;
  values: T;
  errors: Record<string, unknown>;
  isSubmitting: boolean;
  isDirty: boolean;
  currentStep?: number;
  /** Names of fields to flag as changed (see `MetadataFormProps.changedFields`). */
  changedFields?: ReadonlySet<string>;
  /** Screen-reader text announced on a changed field. */
  changedFieldLabel?: string;

  // Methods
  evaluateConditions: (conditions: FieldCondition[]) => boolean;
  fetchData: (source: DataSource) => Promise<FieldOption[]>;
  registerCustomComponent: (
    name: string,
    component: React.ComponentType<CustomFieldComponentProps>
  ) => void;

  /** Codecs, mode definitions and controls merged from every plugin. */
  valueModes?: ValueModeRegistry;
  /** Field actions merged from every plugin. */
  fieldActions?: FieldActionRegistry;
  /** Every plugin's `strings` over the English defaults. */
  strings?: MetadataFormStrings;
  /** The last plugin's `variables`. */
  variables?: FormVariables;
}

/**
 * The variables a form offers, rendered as supplied, to Insert variable and the `variable` mode's
 * control. A function is called each time a picker opens, never during render, so a host can hand
 * over a live source without re-rendering its fields.
 */
export type FormVariables =
  | VariablePickerItem[]
  | ((ctx: { field: FieldMetadata }) => VariablePickerItem[]);

// ============================================================================
// Extension/Plugin System
// ============================================================================

export interface FormPlugin<T extends FieldValues = FieldValues> {
  name: string;
  version?: string;

  // Lifecycle hooks
  onFormInit?: (context: FormContext<T>) => void | Promise<void>;
  onFieldRegister?: (field: FieldMetadata, context: FormContext<T>) => void;
  onValueChange?: (fieldName: string, value: unknown, context: FormContext<T>) => void;
  onSubmit?: (data: T, context: FormContext<T>) => T | Promise<T>;

  // Custom validators (JSON-serializable validation configs)
  validators?: Record<string, ValidationConfig>;

  // Custom components. A registration also gives the component's geometry inside the field
  // anatomy, for a custom field with value modes or field actions.
  components?: CustomComponents;

  /** Codecs, mode definitions and controls for fields with `valueModes`. */
  valueModes?: ValueModesPluginConfig;
  /** Actions for fields with `headerActions` or `menuActions`. */
  fieldActions?: FieldActionsPluginConfig;
  /**
   * Strings for every built-in, by group; later plugins win per string. A factory's own
   * `strings` still override these for its action.
   */
  strings?: MetadataFormStringOverrides;
  /** The form's variables; the last plugin that gives them wins. */
  variables?: FormVariables;

  // Rules engine extensions
  customConditions?: Record<string, (value: unknown, condition: unknown) => boolean>;
  customEffects?: Record<string, (field: FieldMetadata, context: FormContext<T>) => void>;
}
