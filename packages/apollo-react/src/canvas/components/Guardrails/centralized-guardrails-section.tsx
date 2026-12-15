import { Button, cn, HoverCard, HoverCardContent, HoverCardTrigger } from '@uipath/apollo-wind';
import { Info, ShieldCheck } from 'lucide-react';
import type * as React from 'react';
import type { GuardrailScope } from './builder-types';
import {
  findCentralizedByoDefinition,
  formatCentralizedScope,
  getCentralizedGuardrailDetection,
  getCentralizedGuardrailDisplay,
  getCentralizedGuardrailItemId,
  isCentralizedGuardrailConfigMissing,
} from './centralized-guardrail-utils';
import type { CentralizedGuardrail, CentralizedGuardrailDefinition } from './centralized-types';
import { CentralizedGuardrailRow } from './components/centralized-guardrail-row';
import { PolicyNameText } from './components/policy-name-text';
import { useGuardrailDefinitionCopy } from './definitions-copy';
import type { CentralizedGuardrailsLabels } from './i18n';
import { useCentralizedGuardrailsLabels } from './i18n';

export interface CentralizedGuardrailsSectionProps<
  TDefinition extends CentralizedGuardrailDefinition = CentralizedGuardrailDefinition,
> {
  /** Already filtered by `getApplicableCentralizedGuardrails`. */
  guardrails: CentralizedGuardrail[];
  /** Name of the AI Trust Layer policy enforcing them; shown in the caption. */
  policyName: string;
  /**
   * For provider names, configuration status and whether a row shows its detection scope: pass
   * them after file-support stripping. `undefined` while the catalog loads.
   */
  definitions?: TDefinition[];
  /** The host opens the details (a dialog, a panel overlay). */
  onSelect?: (guardrail: CentralizedGuardrail) => void;
  /** Documentation link inside the info popover. */
  docsHref?: string;
  /** Replace the localized scope names. Defaults to the family's own scope labels. */
  formatScope?: (scope: GuardrailScope) => string;
  /** Rendered when there are no guardrails. Defaults to nothing. */
  emptyState?: React.ReactNode;
  /** Drop the card's border and padding, for a host nesting this in its own section chrome. */
  unstyled?: boolean;
  /** Drop the heading, info popover and policy caption; the host supplies its own. */
  hideHeader?: boolean;
  labels?: Partial<CentralizedGuardrailsLabels>;
  className?: string;
}

function PolicyCaption({ template, policyName }: { template: string; policyName: string }) {
  return (
    <p className="pl-6 text-xs text-muted-foreground" data-slot="centralized-guardrails-policy">
      <PolicyNameText template={template} policyName={policyName} />
    </p>
  );
}

/** The read-only guardrails an AI Trust Layer policy enforces on an agent or a GenAI activity. */
export function CentralizedGuardrailsSection<
  TDefinition extends CentralizedGuardrailDefinition = CentralizedGuardrailDefinition,
>({
  guardrails,
  policyName,
  definitions,
  onSelect,
  docsHref,
  formatScope,
  emptyState,
  unstyled = false,
  hideHeader = false,
  labels: labelOverrides,
  className,
}: CentralizedGuardrailsSectionProps<TDefinition>) {
  const labels = useCentralizedGuardrailsLabels(labelOverrides);
  const copy = useGuardrailDefinitionCopy();

  if (guardrails.length === 0) {
    return emptyState === undefined ? null : <>{emptyState}</>;
  }

  // A policy can enforce several LLM-as-judge guardrails at one stage, which share an item id.
  const repeats = new Map<string, number>();

  // Compact density: the header padding loses half of what the 36px header box (8 + 20 + 8) must
  // lose, so the box is the host header height.
  return (
    <div
      data-slot="centralized-guardrails-section"
      className={cn(!unstyled && 'rounded-md border', className)}
    >
      {!hideHeader && (
        <div
          className={cn(
            'space-y-0.5',
            !unstyled &&
              'px-3 py-[max(0px,calc(var(--spacing)*2_-_max(0px,36px_-_var(--apollo-header-height,36px))/2))]'
          )}
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="text-sm font-medium">{labels.title}</span>
            <HoverCard openDelay={200}>
              <HoverCardTrigger asChild>
                <Button
                  variant="ghost"
                  size="3xs"
                  icon
                  className="size-5 text-muted-foreground"
                  aria-label={labels.info}
                >
                  <Info />
                </Button>
              </HoverCardTrigger>
              <HoverCardContent className="max-w-xs space-y-2 text-left text-xs">
                <p>{labels.info}</p>
                {docsHref !== undefined && (
                  <a
                    href={docsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-primary hover:underline"
                  >
                    {labels.docsLink}
                  </a>
                )}
              </HoverCardContent>
            </HoverCard>
          </div>
          <PolicyCaption template={labels.policyCaption} policyName={policyName} />
        </div>
      )}

      <div className={cn('space-y-2', !unstyled && 'p-3')}>
        {guardrails.map((guardrail) => {
          const itemId = getCentralizedGuardrailItemId(guardrail);
          const repeat = repeats.get(itemId) ?? 0;
          repeats.set(itemId, repeat + 1);
          const definition = findCentralizedByoDefinition(guardrail, definitions);
          const { name, description } = getCentralizedGuardrailDisplay(guardrail, {
            definition,
            copy,
          });
          return (
            <CentralizedGuardrailRow
              key={JSON.stringify([itemId, repeat])}
              guardrail={guardrail}
              name={name}
              description={description}
              definition={definition}
              isConfigMissing={isCentralizedGuardrailConfigMissing(guardrail, definitions)}
              scopeNames={guardrail.scopes.map(
                (scope) => formatScope?.(scope) ?? formatCentralizedScope(scope, labels)
              )}
              detection={getCentralizedGuardrailDetection(guardrail, definitions)}
              labels={labels}
              onSelect={onSelect === undefined ? undefined : () => onSelect(guardrail)}
            />
          );
        })}
      </div>
    </div>
  );
}
