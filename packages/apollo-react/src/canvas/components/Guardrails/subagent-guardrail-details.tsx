import { Button } from '@uipath/apollo-wind';
import { formatCentralizedAction, formatCentralizedScope } from './centralized-guardrail-utils';
import type {
  CentralizedGuardrailActionType,
  CentralizedGuardrailDefinition,
  GuardrailDetailsGuardrail,
} from './centralized-types';
import { SubagentGuardrailOriginChip } from './components/subagent-guardrail-origin-chip';
import { GuardrailDetailsView } from './guardrail-details';
import type { CentralizedGuardrailsLabels, SubagentGuardrailDetailsLabels } from './i18n';
import {
  formatGuardrailFormMessage,
  useCentralizedGuardrailsLabels,
  useSubagentGuardrailDetailsLabels,
} from './i18n';

/** Where a guardrail running in a subagent is set, or where its editor opens. */
export type SubagentGuardrailLocation = { kind: 'agent' } | { kind: 'tool'; toolName: string };

export interface SubagentGuardrailDetailsProps<
  TDefinition extends CentralizedGuardrailDefinition = CentralizedGuardrailDefinition,
> {
  guardrail: GuardrailDetailsGuardrail;
  /** The guardrail definitions; `undefined` while the catalog is loading. */
  definitions?: TDefinition[];
  subagentName: string;
  /** Where the guardrail is set: the main agent, or one of its tools. */
  source: SubagentGuardrailLocation;
  /**
   * Whether it runs in the subagent. An LLM-scope guardrail always does; a Tool-scope one only
   * if the subagent can call one of its tools; an Agent-scope one never, as it runs on the main
   * agent only.
   */
  applies: boolean;
  /**
   * The tools that decide it: those the subagent can call when it applies, those it cannot
   * when it does not. Named in the Tool scope and in the reasons.
   */
  toolNames?: string[];
  /** Where "Edit" opens the guardrail's editor. No link when left out. */
  editTarget?: SubagentGuardrailLocation;
  onEdit?: () => void;
  /** Overrides the type name resolved from the definitions, e.g. for a custom rule. */
  typeName?: string;
  /** Overrides the description resolved from the definitions. */
  description?: string;
  /** Replace the localized action name. */
  formatAction?: (action: CentralizedGuardrailActionType) => string;
  labels?: Partial<CentralizedGuardrailsLabels>;
  subagentLabels?: Partial<SubagentGuardrailDetailsLabels>;
  className?: string;
}

/**
 * Read-only details of a guardrail set on the main agent or one of its tools, as it applies
 * to a subagent: content only, the host owns the shell. `GuardrailDetails` with a notice of
 * where it is set, an edit link, its origin chip and why it applies or does not.
 */
export function SubagentGuardrailDetails<
  TDefinition extends CentralizedGuardrailDefinition = CentralizedGuardrailDefinition,
>({
  guardrail,
  subagentName,
  source,
  applies,
  toolNames = [],
  editTarget,
  onEdit,
  formatAction,
  labels: labelOverrides,
  subagentLabels: subagentLabelOverrides,
  ...rest
}: SubagentGuardrailDetailsProps<TDefinition>) {
  const labels = useCentralizedGuardrailsLabels(labelOverrides);
  const subagentLabels = useSubagentGuardrailDetailsLabels(subagentLabelOverrides);
  const tools = toolNames.join(', ');

  const notice =
    source.kind === 'tool'
      ? formatGuardrailFormMessage(
          applies ? subagentLabels.noticeTool : subagentLabels.noticeToolNotApplied,
          { toolName: source.toolName }
        )
      : applies
        ? subagentLabels.noticeAgent
        : subagentLabels.noticeAgentNotApplied;

  const reasons = applies
    ? [
        ...(guardrail.scopes.includes('Llm') ? [subagentLabels.reasonLlm] : []),
        ...(toolNames.length > 0
          ? [formatGuardrailFormMessage(subagentLabels.reasonTool, { tools })]
          : []),
      ]
    : [
        ...(toolNames.length > 0
          ? [formatGuardrailFormMessage(subagentLabels.reasonToolNotApplied, { tools })]
          : []),
        ...(guardrail.scopes.includes('Agent') ? [subagentLabels.reasonAgent] : []),
      ];

  const editAction =
    editTarget && onEdit ? (
      <Button type="button" variant="link" className="h-auto p-0" onClick={onEdit}>
        {editTarget.kind === 'tool'
          ? formatGuardrailFormMessage(subagentLabels.editOnTool, {
              toolName: editTarget.toolName,
            })
          : subagentLabels.editOnAgent}
      </Button>
    ) : undefined;

  return (
    <GuardrailDetailsView
      {...rest}
      slot="subagent-guardrail-details"
      guardrail={guardrail}
      labels={labels}
      notice={notice}
      noticeAction={editAction}
      originChip={
        <SubagentGuardrailOriginChip origin={source.kind} labels={subagentLabelOverrides} />
      }
      fields={
        reasons.length > 0
          ? [
              {
                id: 'why',
                label: formatGuardrailFormMessage(
                  applies ? subagentLabels.whyApplies : subagentLabels.whyNotApplies,
                  { subagentName }
                ),
                content: reasons.join('; '),
              },
            ]
          : undefined
      }
      formatScope={(scope) =>
        scope === 'Tool' && toolNames.length > 0
          ? `${labels.scopeTool} · ${tools}`
          : formatCentralizedScope(scope, labels)
      }
      formatAction={(action) => formatAction?.(action) ?? formatCentralizedAction(action, labels)}
    />
  );
}
