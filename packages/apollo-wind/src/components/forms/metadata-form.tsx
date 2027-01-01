import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { type FieldValues, FormProvider, useForm, useFormState, useWatch } from 'react-hook-form';
import { z } from 'zod/v4';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import {
  PanelTabs,
  PanelTabsContent,
  PanelTabsList,
  PanelTabsTrigger,
} from '@/components/ui/panel-tabs';
import { TooltipProvider } from '@/components/ui/tooltip';
import { deepEqual, get } from '@/lib';
import { FieldIdScopeContext } from './aria-ids';
import { DataFetcher } from './data-fetcher';
import { buildFieldActionRegistry } from './field-actions';
import { FormFieldRenderer } from './field-renderer';
import type {
  CustomComponents,
  CustomFieldComponentProps,
  DataSource,
  FieldCondition,
  FieldOption,
  FormContext,
  FormPlugin,
  FormSchema,
  FormSection as FormSectionType,
} from './form-schema';
import { buildFormStrings } from './form-strings';
import { LiteralValueContext } from './literal-value-context';
import { RulesEngine } from './rules-engine';
import { type ModeValidator, modeAwareSchema, validationConfigToZod } from './validation-converter';
import {
  buildValueModeRegistry,
  codecContext,
  isEmptyModeValue,
  literalValueOf,
  literalValues,
  resolveCodec,
  type ValueModeCodec,
  type ValueModeRegistry,
} from './value-modes';

// Re-exported so packages composing MetadataForm's custom fields (e.g. apollo-react's
// guardrails) subscribe through the same react-hook-form instance — a second RHF copy
// would read a different FormProvider context and see no values.
export { useWatch } from 'react-hook-form';

/**
 * Core MetadataForm Component
 * Renders forms from JSON/object schema with full RHF integration
 */

export interface MetadataFormProps {
  schema: FormSchema;
  /**
   * Keep each plugin object stable (a module constant or memoized): a new plugin object rebuilds
   * the registries, re-renders every field and, when its codecs or validators change, rebuilds the
   * validation schema. A new array holding the same plugins is fine.
   */
  plugins?: FormPlugin[];
  onSubmit?: (data: unknown) => void | Promise<void>;
  className?: string;
  disabled?: boolean;
  /** Disable browser autocomplete suggestions. Defaults to undefined (browser default). */
  autoComplete?: 'off' | 'on';
  /**
   * Presentation for multi-step schemas. `'wizard'` (default) shows Previous/Next
   * navigation with a Submit button on the final step. `'tabs'` renders the steps
   * as a tab bar over a single form instance, so values and validation are shared
   * across every step. Ignored for single-page (`sections`) schemas.
   */
  stepVariant?: 'wizard' | 'tabs';
  /**
   * Visual treatment for each titled section. `'card'` (default) wraps every
   * section in a bordered, rounded, horizontally-padded box. `'plain'` drops the
   * border, rounding, and horizontal padding so sections read as flush headers
   * over their content, separated by a full-width hairline divider between
   * consecutive sections — used by hosts (e.g. the canvas properties panel) that
   * already frame the form and want a borderless list. Applies to both
   * collapsible (accordion) and non-collapsible sections across every layout
   * (single-page, wizard, tabs).
   */
  sectionVariant?: 'card' | 'plain';
  /**
   * Controlled active step id for the `tabs` step variant. When provided the
   * caller owns which tab is selected — persist it across remounts to keep the
   * user on the same tab when switching between nodes. If the id isn't one of
   * the currently visible steps, the form shows the first tab without mutating
   * the caller's value. Omit for uncontrolled (internal) tab state.
   */
  activeStepId?: string;
  /**
   * Fires with the step id whenever the user selects a tab, in both controlled
   * and uncontrolled mode. Pair it with `activeStepId` to persist the selection.
   */
  onActiveStepChange?: (stepId: string) => void;
  /**
   * Render a `<div>` instead of a `<form>` — for hosts that embed the form inside their own
   * chrome and own submission. Enter is swallowed for single-line inputs so it cannot trigger
   * the host form's implicit submission, and schema submit actions become plain buttons.
   *
   * Suppressing the action row is the schema's job, not this prop's: pass `actions: []`.
   */
  container?: 'form' | 'div';
  /**
   * Names of fields (matching `field.name`) to flag as changed, e.g. after an agent edit.
   * Each gets an accent and a screen-reader label. Omit to flag none.
   */
  changedFields?: readonly string[];
  /** Screen-reader text for a changed field. Defaults to "Changed"; pass a translated string. */
  changedFieldLabel?: string;
}

// Stable default to prevent re-renders
const DEFAULT_PLUGINS: FormPlugin[] = [];

export function MetadataForm({
  schema,
  plugins = DEFAULT_PLUGINS,
  onSubmit,
  className,
  disabled = false,
  autoComplete,
  stepVariant = 'wizard',
  sectionVariant = 'card',
  activeStepId,
  onActiveStepChange,
  container = 'form',
  changedFields,
  changedFieldLabel,
}: MetadataFormProps) {
  // Prefixes every field id, so a second form over the same schema (a docked panel and its
  // expanded dialog) does not point its labels at the first form's controls.
  const fieldIdScope = `${useId()}-`;
  const [currentStep, setCurrentStep] = useState(0);
  const [customComponents, setCustomComponents] = useState<
    Record<string, React.ComponentType<CustomFieldComponentProps>>
  >({});
  const [isInitialized, setIsInitialized] = useState(false);

  // Stabilize schema reference using deep equality
  const schemaRef = useRef(schema);
  const stableSchema = useMemo(() => {
    if (deepEqual(schemaRef.current, schema)) {
      return schemaRef.current;
    }
    schemaRef.current = schema;
    return schema;
  }, [schema]);

  // Radix throws when a tooltip renders with no ancestor provider, and `tooltip` field
  // metadata puts one inside the form — so the form supplies its own when the schema uses
  // it. Scoped to schemas that need it: a provider only carries delay settings, and an
  // unconditional one would silently override a host's own configuration.
  const hasFieldTooltip = useMemo(() => {
    const sections = [
      ...(stableSchema.sections ?? []),
      ...(stableSchema.steps ?? []).flatMap((step) => step.sections),
    ];
    // A header action can open a tooltip of its own (AI assist does).
    return sections.some((section) =>
      section.fields.some(
        (field) =>
          field.tooltip !== undefined || field.valueModes !== undefined || !!field.headerActions
      )
    );
  }, [stableSchema]);

  // Registries are rebuilt only when a plugin is swapped, not when the host passes a new array
  // holding the same plugins.
  const stablePlugins = useShallowStable(plugins);
  const valueModeRegistry = useMemo(() => buildValueModeRegistry(stablePlugins), [stablePlugins]);
  const fieldActionRegistry = useMemo(
    () => buildFieldActionRegistry(stablePlugins),
    [stablePlugins]
  );
  const formStrings = useMemo(() => buildFormStrings(stablePlugins), [stablePlugins]);
  const readLiteralValue = useCallback(
    (name: string, stored: unknown) =>
      literalValueOf(name, stored, stableSchema, valueModeRegistry.codecs),
    [stableSchema, valueModeRegistry]
  );
  const formVariables = useMemo(
    () => [...stablePlugins].reverse().find((plugin) => plugin.variables)?.variables,
    [stablePlugins]
  );

  // Keyed on what validation reads alone: a plugin change that leaves it as it was keeps the schema.
  const codecs = useShallowStable(valueModeRegistry.codecs);
  const validators = useShallowStable(modeValidators(valueModeRegistry));
  const requiredMessage = formStrings.validation.required;
  const zodSchema = useMemo(
    () => buildZodSchema(stableSchema, { codecs, validators, requiredMessage }),
    [stableSchema, codecs, validators, requiredMessage]
  );

  // Initialize React Hook Form
  const form = useForm<FieldValues>({
    resolver: standardSchemaResolver(zodSchema),
    defaultValues: stableSchema.initialData || {},
    mode: stableSchema.mode || 'onSubmit',
    reValidateMode: stableSchema.reValidateMode || 'onChange',
  });

  const { watch, handleSubmit, reset } = form;

  // Use ref to store values - prevents context recreation on every render
  const valuesRef = useRef<Record<string, unknown>>(form.getValues());

  // Stable refs for plugins and onSubmit to use in memoized callbacks
  const pluginsRef = useRef(plugins);
  pluginsRef.current = plugins;
  const onSubmitRef = useRef(onSubmit);
  onSubmitRef.current = onSubmit;

  // Keyed on the names, not the array, so an inline array does not rebuild the context.
  const changedFieldsKey = changedFields?.join('\0') ?? '';
  const changedFieldSet = useMemo(
    () => (changedFieldsKey ? new Set(changedFieldsKey.split('\0')) : undefined),
    [changedFieldsKey]
  );

  // Build form context - STABLE reference (values accessed via ref/getters). It changes with the
  // registries, so a swapped plugin reaches every field.
  const context: FormContext = useMemo(() => {
    // What conditions and data sources read: fields with value modes by their literal value.
    const readValues = (values: Record<string, unknown>) =>
      literalValues(values, stableSchema, valueModeRegistry.codecs);
    return {
      schema: stableSchema,
      form,
      changedFields: changedFieldSet,
      changedFieldLabel,
      // Use getter to always return latest values without recreating context
      get values() {
        return valuesRef.current;
      },
      get errors() {
        return form.formState.errors;
      },
      get isSubmitting() {
        return form.formState.isSubmitting;
      },
      get isDirty() {
        return form.formState.isDirty;
      },
      currentStep: stableSchema.steps ? currentStep : undefined,

      evaluateConditions: (conditions: FieldCondition[]) =>
        RulesEngine.evaluateConditions(conditions, readValues(valuesRef.current), 'AND'),

      fetchData: async (source: DataSource) => {
        const result = await DataFetcher.fetch(source, readValues(valuesRef.current));
        return result as FieldOption[];
      },

      registerCustomComponent: (
        name: string,
        component: React.ComponentType<CustomFieldComponentProps>
      ) => {
        setCustomComponents((prev) => ({ ...prev, [name]: component }));
      },

      valueModes: valueModeRegistry,
      fieldActions: fieldActionRegistry,
      strings: formStrings,
      variables: formVariables,
    };
  }, [
    stableSchema,
    form,
    currentStep,
    changedFieldSet,
    changedFieldLabel,
    valueModeRegistry,
    fieldActionRegistry,
    formStrings,
    formVariables,
  ]);

  // Ref for context to use in useEffects without causing dependency loops
  const contextRef = useRef(context);
  contextRef.current = context;

  // Suppresses the plugin fan-out while initialization's `reset` writes schema data — safe
  // because react-hook-form notifies watch subscribers synchronously inside reset/setValue.
  const initializingRef = useRef(false);

  // valuesRef is written before the plugin fan-out: context.values must be current.
  useEffect(() => {
    const subscription = watch((value, { name }) => {
      valuesRef.current = value as Record<string, unknown>;

      if (!name) return;

      // Suppressed only while initialization's `reset` writes schema data — gating on the
      // whole mount swallowed a plugin's first keystroke, since init resolves asynchronously.
      if (initializingRef.current) return;

      pluginsRef.current.forEach((plugin) => {
        plugin.onValueChange?.(name, get(value, name), contextRef.current);
      });
    });

    return () => subscription.unsubscribe();
  }, [watch]);

  // Initialize form - runs once on mount only
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally runs once on mount - use key prop to reinitialize with new schema
  useEffect(() => {
    // Guard: only initialize once (use key prop to reinitialize with new schema)
    if (isInitialized) return;

    const initializeForm = async () => {
      // Load initial data
      if (stableSchema.initialData) {
        const data = await loadInitialData(stableSchema.initialData, contextRef.current);
        initializingRef.current = true;
        try {
          reset(data);
        } finally {
          initializingRef.current = false;
        }
      }

      // Plugin initialization. Only actually await a hook that returns a promise: awaiting a
      // synchronous one defers `setIsInitialized` into a microtask, which lands outside
      // React's act() scope and makes every synchronous host test emit an act warning.
      for (const plugin of plugins) {
        const result = plugin.onFormInit?.(contextRef.current);
        if (result instanceof Promise) await result;
      }

      setIsInitialized(true);
    };

    initializeForm();
  }, [isInitialized]);

  // Built once, so plugins/onSubmit/context are read from refs at call time.
  const handleFormSubmit = useMemo(
    () =>
      handleSubmit(async (data) => {
        // Plugin submit hooks
        let finalData = data;
        for (const plugin of pluginsRef.current) {
          if (plugin.onSubmit) {
            finalData = (await plugin.onSubmit(finalData, contextRef.current)) || finalData;
          }
        }

        // Execute submit
        if (onSubmitRef.current) {
          await onSubmitRef.current(finalData);
        }
      }),
    [handleSubmit]
  );

  // Stable reset callback
  const handleReset = useCallback(() => reset(), [reset]);

  // Custom components registered by plugins. `FormPlugin.components` is honoured from the
  // first render; `registerCustomComponent` entries win on name collisions once registered.
  const allCustomComponents = useMemo(() => {
    const fromPlugins: CustomComponents = {};
    for (const plugin of stablePlugins) {
      Object.assign(fromPlugins, plugin.components);
    }
    return { ...fromPlugins, ...customComponents };
  }, [stablePlugins, customComponents]);

  // Without an owning <form> the inputs still belong to whatever form the host wrapped us in,
  // so Enter would trigger *its* implicit submission. Swallow it for single-line controls
  // (textareas keep Enter for newlines, buttons keep it for activation). Bound natively rather
  // than via onKeyDown: the wrapper is a passive container, not a widget, so it has no ARIA
  // role to declare — and a11y linters rightly reject an interaction handler on a bare div.
  const enterSwallowRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = enterSwallowRef.current;
    if (!node) return;

    const swallowEnter = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || event.defaultPrevented) return;
      const target = event.target as HTMLElement;
      if (target instanceof HTMLInputElement && target.type !== 'button') {
        event.preventDefault();
      }
    };

    node.addEventListener('keydown', swallowEnter);
    return () => node.removeEventListener('keydown', swallowEnter);
    // `container` is the dependency, not a lint appeasement: the wrapper div only exists in
    // 'div' mode, so a form -> div switch would otherwise leave the listener uninstalled (the
    // ref was null on mount) and let an ancestor form submit on Enter.
  }, [container]);

  // Render based on form structure
  const renderContent = () => {
    if (stableSchema.steps) {
      if (stepVariant === 'tabs') {
        return (
          <TabbedStepForm
            schema={stableSchema}
            context={context}
            customComponents={allCustomComponents}
            disabled={disabled}
            sectionVariant={sectionVariant}
            activeStepId={activeStepId}
            onActiveStepChange={onActiveStepChange}
            onReset={handleReset}
            onSubmit={container === 'div' ? handleFormSubmit : undefined}
          />
        );
      }
      return (
        <MultiStepForm
          schema={stableSchema}
          context={context}
          currentStep={currentStep}
          setCurrentStep={setCurrentStep}
          customComponents={allCustomComponents}
          disabled={disabled}
          sectionVariant={sectionVariant}
          onSubmit={container === 'div' ? handleFormSubmit : undefined}
        />
      );
    }

    return (
      <SinglePageForm
        schema={stableSchema}
        context={context}
        customComponents={allCustomComponents}
        disabled={disabled}
        sectionVariant={sectionVariant}
      />
    );
  };

  const content = (
    <>
      {renderContent()}

      {/* Wizard forms own their navigation/Submit, and tabbed forms render
          FormActions inside TabbedStepForm so it's suppressed when no tab is
          visible. Only single-page forms render FormActions here. */}
      {!stableSchema.steps && (
        <FormActions
          schema={stableSchema}
          context={context}
          onReset={handleReset}
          onSubmit={container === 'div' ? handleFormSubmit : undefined}
        />
      )}
    </>
  );

  const body =
    container === 'div' ? (
      // Without an owning <form> the inputs still belong to whatever form the host wrapped
      // us in, so Enter would trigger *its* implicit submission. Swallow it for single-line
      // controls (textareas keep Enter for newlines, buttons keep it for activation).
      <div className={className} ref={enterSwallowRef}>
        {content}
      </div>
    ) : (
      <form onSubmit={handleFormSubmit} className={className} autoComplete={autoComplete}>
        {content}
      </form>
    );

  return (
    <FormProvider {...form}>
      <LiteralValueContext.Provider value={readLiteralValue}>
        <FieldIdScopeContext.Provider value={fieldIdScope}>
          {hasFieldTooltip ? <TooltipProvider>{body}</TooltipProvider> : body}
        </FieldIdScopeContext.Provider>
      </LiteralValueContext.Provider>
    </FormProvider>
  );
}

// ============================================================================
// Supporting Components
// ============================================================================

// Field names a set of `conditions` reads, including those inside `custom` expressions.
function conditionDependencies(conditionGroups: Array<FieldCondition[] | undefined>): string[] {
  const fields = new Set<string>();
  for (const conditions of conditionGroups) {
    for (const condition of conditions || []) {
      for (const name of RulesEngine.conditionFields(condition)) fields.add(name);
    }
  }
  return Array.from(fields);
}

// Conditions are evaluated during render from context.values, and these
// components are memo'd behind stable props, so the subscription must live here.
function useConditionDependencies(context: FormContext, conditionFields: string[]) {
  useWatch({ control: context.form.control, name: conditionFields });
}

interface SinglePageFormProps {
  schema: FormSchema;
  context: FormContext;
  customComponents: CustomComponents;
  disabled?: boolean;
  sectionVariant?: 'card' | 'plain';
}

const SinglePageForm = React.memo(function SinglePageForm({
  schema,
  context,
  customComponents,
  disabled,
  sectionVariant,
}: SinglePageFormProps) {
  const sections = schema.sections || [];

  const conditionFields = useMemo(
    () => conditionDependencies(schema.sections?.map((section) => section.conditions) ?? []),
    [schema]
  );
  useConditionDependencies(context, conditionFields);

  // Filter visible sections
  const visibleSections = sections.filter(
    (section) => !section.conditions || context.evaluateConditions(section.conditions)
  );

  return (
    // Plain sections carry their own vertical rhythm (py-4 + divider), so the
    // list adds no extra gap; card sections are spaced apart as separate boxes.
    <div
      className={
        sectionVariant === 'plain'
          ? undefined
          : visibleSections.some((section) => section.titleStyle === 'overline')
            ? 'space-y-4'
            : 'space-y-2'
      }
    >
      {visibleSections.map((section) => (
        <FormSection
          key={section.id}
          section={section}
          context={context}
          customComponents={customComponents}
          disabled={disabled}
          sectionVariant={sectionVariant}
        />
      ))}
    </div>
  );
});

interface MultiStepFormProps extends SinglePageFormProps {
  currentStep: number;
  setCurrentStep: (step: number) => void;
  /** See `FormActionsProps.onSubmit` — supplied only for `container="div"`. */
  onSubmit?: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

const MultiStepForm = React.memo(function MultiStepForm({
  schema,
  context,
  currentStep,
  setCurrentStep,
  customComponents,
  disabled,
  sectionVariant,
  onSubmit,
}: MultiStepFormProps) {
  const steps = schema.steps || [];

  const conditionFields = useMemo(
    () => conditionDependencies(schema.steps?.map((step) => step.conditions) ?? []),
    [schema]
  );
  useConditionDependencies(context, conditionFields);

  // Find the next visible step starting from currentStep, skipping all hidden
  // steps in one pass to avoid intermediate renders / flicker.
  // Not memoized: the walk reads context.values via a ref no dep list can track.
  let visibleStepIndex = -1;
  for (let i = currentStep; i < steps.length; i++) {
    const candidate = steps[i];
    if (!candidate.conditions || context.evaluateConditions(candidate.conditions)) {
      visibleStepIndex = i;
      break;
    }
  }

  // Jump to the first visible step if it differs from the current one
  useEffect(() => {
    if (visibleStepIndex !== -1 && visibleStepIndex !== currentStep) {
      setCurrentStep(visibleStepIndex);
    }
  }, [visibleStepIndex, currentStep, setCurrentStep]);

  const step = visibleStepIndex !== -1 ? steps[visibleStepIndex] : undefined;

  if (!step || visibleStepIndex !== currentStep) return null;

  return (
    <div className="space-y-6">
      {/* Step indicator */}
      <div className="flex items-center justify-between">
        <div>
          {/* Compact density: the host header 3 size. */}
          <h2 className="text-2xl text-[length:min(1.5rem,var(--apollo-host-font-header-3-size,1.5rem))] leading-[min(2rem,var(--apollo-host-font-header-3-line-height,2rem))] font-semibold">
            {step.title}
          </h2>
          {step.description && <p className="text-muted-foreground mt-1">{step.description}</p>}
        </div>
        <div className="text-sm text-muted-foreground">
          Step {currentStep + 1} of {steps.length}
        </div>
      </div>

      {/* Step content (plain sections carry their own rhythm, see SinglePageForm) */}
      <div className={sectionVariant === 'plain' ? undefined : 'space-y-2'}>
        {step.sections.map((section) => (
          <FormSection
            key={section.id}
            section={section}
            context={context}
            customComponents={customComponents}
            disabled={disabled}
            sectionVariant={sectionVariant}
          />
        ))}
      </div>

      {/* Step navigation */}
      <div className="flex justify-between pt-6">
        <Button
          type="button"
          onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
          disabled={currentStep === 0}
          variant="secondary"
        >
          Previous
        </Button>

        {currentStep < steps.length - 1 ? (
          <Button type="button" onClick={() => setCurrentStep(currentStep + 1)} variant="default">
            Next
          </Button>
        ) : (
          <Button type={onSubmit ? 'button' : 'submit'} onClick={onSubmit} variant="default">
            Submit
          </Button>
        )}
      </div>
    </div>
  );
});

interface TabbedStepFormProps extends SinglePageFormProps {
  onReset: () => void;
  activeStepId?: string;
  onActiveStepChange?: (stepId: string) => void;
  /** See `FormActionsProps.onSubmit` — supplied only for `container="div"`. */
  onSubmit?: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

function TabbedStepForm({
  schema,
  context,
  customComponents,
  disabled,
  sectionVariant,
  onReset,
  activeStepId,
  onActiveStepChange,
  onSubmit,
}: TabbedStepFormProps) {
  const steps = schema.steps || [];

  const conditionFields = useMemo(
    () =>
      conditionDependencies(
        schema.steps?.flatMap((step) => [
          step.conditions,
          ...step.sections.map((section) => section.conditions),
        ]) ?? []
      ),
    [schema]
  );
  useConditionDependencies(context, conditionFields);

  // Hide steps whose conditions evaluate to false, or that would render nothing:
  // a step needs at least one *currently visible* section (sections hidden by
  // their own `section.conditions` don't count, matching the render path and the
  // error-count walk below) or an `emptyState` message. A step with an
  // `emptyState` stays in the tab bar even while empty (e.g. an always-shown
  // "Parameters" tab) and renders that message in place of its sections.
  const visibleSteps = steps.filter((step) => {
    if (step.conditions && !context.evaluateConditions(step.conditions)) return false;
    const hasVisibleSection = step.sections.some(
      (section) => !section.conditions || context.evaluateConditions(section.conditions)
    );
    return hasVisibleSection || step.emptyState !== undefined;
  });

  // Subscribe to validation state so a tab's error badge updates live as errors
  // are set/cleared. This subscription is what re-renders the component (and
  // feeds `getFieldState` below) when only the error state changes.
  const formState = useFormState({ control: context.form.control });

  // Per-step error count = number of validation issues on that step. A plain
  // field contributes 1; a composite field whose error is an array of issues
  // (e.g. a connector editor holding many sub-fields) contributes one per issue,
  // so the badge reflects what the user sees inside it rather than always "1".
  // Fields on inactive tabs are counted too (their errors persist in form state
  // even while unmounted), so a badge surfaces a problem the user can't currently
  // see. Conditionally-hidden sections AND individually-hidden fields are skipped
  // (mirroring FormFieldRenderer) so a badge never points at something the form
  // isn't showing and the user can't reach to fix.
  //
  // Recomputed every render on purpose: `formState` (the reactive dependency) and
  // `visibleSteps` (a fresh array from `steps.filter`) both change per render, so
  // memoizing would never hit; the walk over sections/fields is cheap.
  const errorCountByStepId: Record<string, number> = {};
  for (const step of visibleSteps) {
    let count = 0;
    for (const section of step.sections) {
      if (section.conditions && !context.evaluateConditions(section.conditions)) {
        continue;
      }
      for (const field of section.fields) {
        if (field.rules && !RulesEngine.isFieldVisible(field.rules, context.values)) {
          continue;
        }
        const fieldError: unknown = context.form.getFieldState(field.name, formState).error;
        if (!fieldError) continue;
        count += Array.isArray(fieldError) ? fieldError.filter(Boolean).length : 1;
      }
    }
    errorCountByStepId[step.id] = count;
  }

  // Active tab: controlled by the caller when `activeStepId` is provided (so it
  // can persist across remounts — e.g. keep the user on the same tab when
  // switching nodes), otherwise internal state. Either way it's clamped to a
  // still-visible step, so a step that disappears (condition flips, manifest
  // swap, or a node-specific tab absent on the next node) falls back to the
  // first tab instead of stranding the form on a dead tab.
  const [internalTab, setInternalTab] = useState<string>('');
  const controlled = activeStepId !== undefined;
  const requestedTab = controlled ? activeStepId : internalTab;
  const currentTab = visibleSteps.some((step) => step.id === requestedTab)
    ? requestedTab
    : (visibleSteps[0]?.id ?? '');
  const selectTab = (stepId: string) => {
    if (!controlled) setInternalTab(stepId);
    onActiveStepChange?.(stepId);
  };

  // Uncontrolled only: settle internal state on the clamped value so a step that
  // disappeared and later reappears doesn't snap the user back to it. In
  // controlled mode the caller owns the value and we never overwrite it, so a
  // node-specific tab stays remembered for nodes that do have it.
  useEffect(() => {
    if (!controlled && internalTab !== currentTab) setInternalTab(currentTab);
  }, [controlled, internalTab, currentTab]);

  if (visibleSteps.length === 0) return null;

  return (
    <>
      {/* The panel tab shell (PanelTabs) owns the pinned tab row, the content
          inset, and the 12px gap under the tabs, so hand-built panels line up. */}
      <PanelTabs value={currentTab} onValueChange={selectTab}>
        <PanelTabsList>
          {visibleSteps.map((step) => {
            const errorCount = errorCountByStepId[step.id] ?? 0;
            return (
              <PanelTabsTrigger key={step.id} value={step.id}>
                {step.title}
                {errorCount > 0 && (
                  <span
                    role="img"
                    aria-label={`${errorCount} ${errorCount === 1 ? 'issue' : 'issues'}`}
                    title={`${errorCount} ${errorCount === 1 ? 'issue' : 'issues'}`}
                    className="grid h-4 min-w-4 place-items-center rounded-full bg-error px-1 text-[length:min(10px,var(--apollo-host-font-xs-size,10px))] font-semibold leading-none text-error-background"
                  >
                    {errorCount}
                  </span>
                )}
              </PanelTabsTrigger>
            );
          })}
        </PanelTabsList>

        {visibleSteps.map((step) => {
          const stepSections = step.sections.filter(
            (section) => !section.conditions || context.evaluateConditions(section.conditions)
          );
          const showEmptyState = stepSections.length === 0 && step.emptyState !== undefined;
          // Plain sections self-space and pad themselves: the first trims its
          // leading padding (`afterTabs`) to the shell's 6px. Card boxes have none,
          // so they take the shell's standard padding. A step with no visible
          // sections renders its `emptyState`.
          const selfPadded = !showEmptyState && sectionVariant === 'plain';
          const sections = stepSections.map((section, index) => (
            <FormSection
              key={section.id}
              section={section}
              context={context}
              customComponents={customComponents}
              disabled={disabled}
              sectionVariant={sectionVariant}
              afterTabs={index === 0}
            />
          ));
          return (
            <PanelTabsContent
              key={step.id}
              value={step.id}
              padded={!selfPadded}
              // Disabled fields leave nothing to focus, and Safari never makes a scroller a tab
              // stop on its own, so keep one for keyboard scrolling.
              tabIndex={disabled ? 0 : undefined}
              innerClassName={showEmptyState ? 'text-sm text-muted-foreground' : 'space-y-2'}
            >
              {showEmptyState ? (
                step.emptyState
              ) : selfPadded ? (
                <div className="pb-6 [padding-inline:var(--mf-content-inset,0px)]">{sections}</div>
              ) : (
                sections
              )}
            </PanelTabsContent>
          );
        })}
      </PanelTabs>
      <FormActions schema={schema} context={context} onReset={onReset} onSubmit={onSubmit} />
    </>
  );
}

interface FormSectionProps {
  section: FormSectionType;
  context: FormContext;
  customComponents: CustomComponents;
  disabled?: boolean;
  sectionVariant?: 'card' | 'plain';
  /**
   * First section of a tab, directly under the tab strip. A plain section then
   * trims its leading padding (pt-1.5 instead of 16px) so its content sits 12px
   * below the tabs, the same gap the tree panels use; the strip's own padding and
   * the tabs' gap make up the rest.
   */
  afterTabs?: boolean;
}

const FormSection = React.memo(function FormSection({
  section,
  context,
  customComponents,
  disabled,
  sectionVariant = 'card',
  afterTabs = false,
}: FormSectionProps) {
  const gridColumns = context.schema.layout?.columns || 1;
  const gap = context.schema.layout?.gap || 4;

  // `'card'` frames each section in a bordered, rounded, horizontally-padded box;
  // `'plain'` drops all of that — plus the accordion's default bottom border — and
  // instead separates stacked sections with a full-width hairline divider above
  // every section except the first, so groups stay distinguishable without boxes
  // (the host provides the frame + horizontal inset). Sections carry symmetric
  // vertical padding (py-4 header / pb-4 content) so the inter-section rhythm
  // (16px + divider + 16px) reads clearly against the tighter field gap; the
  // parent list renders plain sections with no extra gap of its own.
  const isPlain = sectionVariant === 'plain';
  // Lives on each section's OUTERMOST element (the Accordion root for
  // collapsible sections, not the AccordionItem — an item is always its
  // Accordion's first child) so `first:` resolves against the sibling list.
  const dividerClassName = 'border-t first:border-t-0';
  const isOverline = !isPlain && section.titleStyle === 'overline';
  const wrapperClassName = isPlain
    ? 'border-b-0'
    : isOverline
      ? 'rounded-xl border bg-surface px-4'
      : 'border rounded-lg px-3';
  // Plain: the header no longer underlines on hover — it reads as a section
  // label, not a link. Semibold (vs the field labels' medium) keeps the header
  // distinguishable from its own fields even when the collapse chevron is
  // absent. The chevron stays on the trailing edge (AccordionTrigger's own
  // `justify-between`) so it lands in the same place in every expandable
  // section, card or plain.
  // Compact density: each padding of a plain header loses half of what its box (the paddings and
  // the 18px host line) must lose, so the header is the host header height.
  const plainHeaderClassName = afterTabs
    ? 'pt-[max(0px,calc(var(--spacing)*1.5_-_max(0px,40px_-_var(--apollo-header-height,40px))/2))] pb-[max(0px,calc(var(--spacing)*4_-_max(0px,40px_-_var(--apollo-header-height,40px))/2))]'
    : 'pt-[max(0px,calc(var(--spacing)*4_-_max(0px,50px_-_var(--apollo-header-height,50px))/2))] pb-[max(0px,calc(var(--spacing)*4_-_max(0px,50px_-_var(--apollo-header-height,50px))/2))]';
  // Leading padding of a plain section's first line (header or bare fields). Bare fields take the
  // top padding of a header, so they start where a header would start.
  const plainTopClassName = afterTabs
    ? 'pt-[max(0px,calc(var(--spacing)*1.5_-_max(0px,40px_-_var(--apollo-header-height,40px))/2))]'
    : 'pt-[max(0px,calc(var(--spacing)*4_-_max(0px,50px_-_var(--apollo-header-height,50px))/2))]';
  const triggerClassName = isPlain
    ? `${plainHeaderClassName} text-sm font-semibold hover:no-underline`
    : isOverline
      ? 'pt-4 pb-3 text-xs font-bold uppercase tracking-wider text-foreground-muted hover:no-underline'
      : 'text-sm font-medium';

  const fieldsGrid = (
    <div
      className="grid"
      style={{
        gridTemplateColumns: `repeat(${gridColumns}, minmax(0, 1fr))`,
        gap: `${gap * 0.25}rem`,
      }}
    >
      {section.fields.map((field) => (
        <FormFieldRenderer
          key={field.name}
          field={field}
          context={context}
          customComponents={customComponents}
          disabled={disabled}
        />
      ))}
    </div>
  );

  // Titleless section: render fields directly, with no header (the sole-section
  // case where the host drops the title/collapse chrome). Card keeps its
  // long-standing behavior — bare fields, no extra padding — so existing
  // single-page/wizard layouts (e.g. contactFormSchema) are unchanged. Plain
  // adds the header-aligned pt-4/pb-4 and the between-sections divider so a
  // titleless section lines up with where a section header would sit. Any
  // tab-specific top inset for the card variant is supplied by the
  // TabbedStepForm content wrapper's pt-1.5, not here, so it can't leak into
  // non-tabbed layouts.
  if (!section.title) {
    return isPlain ? (
      <div className={`${dividerClassName} pb-4 ${plainTopClassName}`}>{fieldsGrid}</div>
    ) : (
      fieldsGrid
    );
  }

  // Shared inner content (without padding - wrapper handles that)
  const innerContent = (
    <div className="flex flex-col gap-4">
      {section.description && (
        <p className="text-sm text-muted-foreground">{section.description}</p>
      )}
      {fieldsGrid}
    </div>
  );

  // If collapsible, wrap in Accordion
  if (section.collapsible) {
    const defaultValue = section.defaultExpanded !== false ? [section.id] : [];

    return (
      <Accordion
        type="multiple"
        defaultValue={defaultValue}
        className={isPlain ? dividerClassName : undefined}
      >
        <AccordionItem value={section.id} className={wrapperClassName}>
          <AccordionTrigger className={triggerClassName}>{section.title}</AccordionTrigger>
          {/* AccordionContent adds pb-4 pt-0 internally, which both variants keep. */}
          <AccordionContent>{innerContent}</AccordionContent>
        </AccordionItem>
      </Accordion>
    );
  }

  // Non-collapsible section - match Accordion structure exactly, including the
  // plain variant's divider and left-packed semibold header.
  return (
    <div className={isPlain ? dividerClassName : wrapperClassName}>
      {/* Match AccordionPrimitive.Header (an h3) + Trigger structure, so the title is a
          heading whether or not the section collapses */}
      <h3 data-slot="form-section-header" className="flex">
        {/* A span, not a div: a heading may hold only phrasing content. Its flex class keeps the layout. */}
        <span
          className={
            isPlain
              ? `flex flex-1 items-center justify-start gap-2 header-min ${plainHeaderClassName} text-sm font-semibold`
              : isOverline
                ? 'flex flex-1 items-center justify-between pt-4 pb-3 header-min text-xs font-bold uppercase tracking-wider text-foreground-muted'
                : 'flex flex-1 items-center justify-between py-[max(0px,calc(var(--spacing)*4_-_max(0px,56px_-_var(--apollo-header-height,56px))/2))] header-min text-sm font-medium'
          }
        >
          {section.title}
        </span>
      </h3>
      {/* Match AccordionContent: outer has text-sm, inner has pb-4 pt-0 */}
      <div className="text-sm">
        <div className="pb-4 pt-0">{innerContent}</div>
      </div>
    </div>
  );
});

interface FormActionsProps {
  schema: FormSchema;
  context: FormContext;
  onReset: () => void;
  /**
   * Supplied only for `container="div"`, where there is no owning <form>: submit actions
   * render as plain buttons calling this instead of `type="submit"`, which would otherwise
   * submit whatever ancestor form the host embedded us in.
   */
  onSubmit?: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

const FormActions = React.memo(function FormActions({
  schema,
  context,
  onReset,
  onSubmit,
}: FormActionsProps) {
  // context is a stable reference and this component is memoized, so it has to
  // subscribe to the submit state and condition fields it reads itself.
  const { isSubmitting } = useFormState({ control: context.form.control });

  const conditionFields = useMemo(
    () => conditionDependencies(schema.actions?.map((action) => action.conditions) ?? []),
    [schema]
  );
  useConditionDependencies(context, conditionFields);

  const actions = schema.actions || [
    {
      id: 'submit',
      type: 'submit' as const,
      label: 'Submit',
      variant: 'default' as const,
    },
  ];

  // Don't render anything if no actions
  if (actions.length === 0) {
    return null;
  }

  return (
    <div className="flex gap-2 pt-6">
      {actions.map((action) => {
        // Evaluate action conditions
        if (action.conditions && !context.evaluateConditions(action.conditions)) {
          return null;
        }

        if (action.type === 'reset') {
          return (
            <Button
              key={action.id}
              type="button"
              onClick={onReset}
              variant={action.variant || 'secondary'}
              disabled={action.disabled}
            >
              {action.label}
            </Button>
          );
        }

        return (
          <Button
            key={action.id}
            type={action.type === 'submit' && !onSubmit ? 'submit' : 'button'}
            onClick={action.type === 'submit' && onSubmit ? onSubmit : undefined}
            variant={action.variant || 'default'}
            disabled={action.disabled || (action.type === 'submit' && isSubmitting)}
          >
            {action.loading && isSubmitting ? 'Loading...' : action.label}
          </Button>
        );
      })}
    </div>
  );
});

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Build a Zod schema from form metadata
 *
 * Converts ValidationConfig to Zod schemas for each field.
 * Falls back to type-based inference for fields without explicit validation.
 * Adds dynamic validation for conditional required fields using superRefine.
 */
/** Each mode's `validate`, by mode id. */
function modeValidators(registry: ValueModeRegistry): Record<string, ModeValidator> {
  const validators: Record<string, ModeValidator> = {};
  for (const [mode, definition] of Object.entries(registry.definitions)) {
    if (definition?.validate) validators[mode] = definition.validate;
  }
  return validators;
}

interface ZodSchemaOptions {
  codecs: Record<string, ValueModeCodec>;
  validators: Record<string, ModeValidator>;
  requiredMessage: string;
}

function buildZodSchema(
  schema: FormSchema,
  { codecs, validators, requiredMessage }: ZodSchemaOptions
): z.ZodObject<Record<string, z.ZodTypeAny>> {
  const shape: Record<string, z.ZodTypeAny> = {};

  const fields = schema.steps
    ? schema.steps.flatMap((step) => step.sections.flatMap((s) => s.fields))
    : schema.sections?.flatMap((s) => s.fields) || [];

  // Track fields that need dynamic validation:
  // 1. Fields with conditional required rules
  // 2. Fields with static required + conditional visibility (shouldn't validate when hidden)
  const dynamicValidationFields: Array<{
    field: (typeof fields)[0];
    name: string;
    rules: NonNullable<(typeof fields)[0]['rules']>;
    staticRequired: boolean;
    customRequiredMessage?: string;
  }> = [];

  fields.forEach((field) => {
    if (field.type === 'display') {
      shape[field.name] = z.any();
      return;
    }
    // Check if field has unconditional required rule
    const hasUnconditionalRequired = field.rules?.some(
      (rule) => rule.effects.required === true && rule.conditions.length === 0
    );

    // Check if field has conditional required rule (with conditions)
    const hasConditionalRequired = field.rules?.some(
      (rule) => rule.effects.required === true && rule.conditions.length > 0
    );

    // Check if field has visibility rules (show/hide)
    const hasVisibilityRules = field.rules?.some((rule) => rule.effects.visible !== undefined);

    // Check if field has static required via validation config
    const hasStaticRequired = field.validation?.required === true;

    // Any form of "required" (static, unconditional rule, or conditional rule)
    const hasAnyRequired = hasStaticRequired || hasUnconditionalRequired || hasConditionalRequired;

    // Track for dynamic validation if field has BOTH:
    // - Any form of required, AND
    // - Visibility rules (need to skip validation when hidden)
    // OR if field has conditional required rules (required state depends on other fields)
    if (field.rules && (hasConditionalRequired || (hasAnyRequired && hasVisibilityRules))) {
      dynamicValidationFields.push({
        field,
        name: field.name,
        rules: field.rules,
        staticRequired: hasStaticRequired || hasUnconditionalRequired || false,
        customRequiredMessage: field.validation?.messages?.required,
      });
    }

    // Build validation config, merging with required from rules
    // Only include required in base schema if field is ALWAYS visible AND has unconditional required
    // Fields with visibility rules must have required handled by superRefine
    const shouldIncludeRequiredInBase =
      (hasUnconditionalRequired || hasStaticRequired) && !hasVisibilityRules;

    const baseValidation = field.validation
      ? { ...field.validation, required: shouldIncludeRequiredInBase }
      : shouldIncludeRequiredInBase
        ? { required: true }
        : undefined;
    // The form's required message, under the field's own.
    const validationConfig = baseValidation?.required
      ? {
          ...baseValidation,
          messages: {
            ...baseValidation.messages,
            required: baseValidation.messages?.required || requiredMessage,
          },
        }
      : baseValidation;

    // Convert to Zod schema using the converter
    const fieldTypeSchema = validationConfigToZod(
      validationConfig,
      field.type,
      field.type === 'custom' ? field.valueType : undefined
    );
    shape[field.name] = field.valueModes
      ? modeAwareSchema(fieldTypeSchema, {
          codec: resolveCodec(codecs, field.valueModes),
          context: codecContext(field, field.valueModes),
          required: shouldIncludeRequiredInBase,
          requiredMessage: field.validation?.messages?.required ?? requiredMessage,
          validators,
        })
      : fieldTypeSchema;
  });

  const baseSchema = z.object(shape);

  // If no fields need dynamic validation, return base schema
  if (dynamicValidationFields.length === 0) {
    return baseSchema;
  }

  // Add dynamic validation for conditional required fields
  // Cast to maintain type compatibility with zodResolver
  return baseSchema.superRefine((data, ctx) => {
    const stored = data as Record<string, unknown>;
    const values = literalValues(stored, schema, codecs);

    for (const {
      field,
      name,
      rules,
      staticRequired,
      customRequiredMessage,
    } of dynamicValidationFields) {
      // Check if field is currently visible
      const isVisible = RulesEngine.isFieldVisible(rules, values);

      // If field is hidden, skip all required validation
      if (!isVisible) {
        continue;
      }

      // Evaluate rules to check required state
      const ruleResult = RulesEngine.applyRules(rules, values, {} as FormContext);

      // Field is required if:
      // 1. Rule sets required: true, OR
      // 2. Field has static validation.required and is visible
      const isRequired = ruleResult.required === true || staticRequired;

      if (isRequired) {
        // Shared with the resolver's required check so the two paths cannot disagree.
        if (isEmptyModeValue(stored[name], field, codecs)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: customRequiredMessage || requiredMessage,
            path: [name],
          });
        }
      }
    }
  }) as unknown as z.ZodObject<Record<string, z.ZodTypeAny>>;
}

/** `value` itself while it holds the same entries as last render, so memos keyed on it hold. */
function useShallowStable<T extends readonly unknown[] | Record<string, unknown>>(value: T): T {
  const ref = useRef(value);
  if (!shallowEqual(ref.current, value)) ref.current = value;
  return ref.current;
}

function shallowEqual(a: object, b: object): boolean {
  if (a === b) return true;
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  return (
    aKeys.length === bKeys.length &&
    aKeys.every(
      (key) =>
        key in b && (a as Record<string, unknown>)[key] === (b as Record<string, unknown>)[key]
    )
  );
}

async function loadInitialData(
  initialData: FormSchema['initialData'],
  _context: FormContext
): Promise<Record<string, unknown>> {
  if (!initialData) return {};
  // If initialData is a simple object, return it directly
  return initialData;
}
