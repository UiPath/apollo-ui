import type { SuggestionType } from '../../types';
import { ElementStatusValues } from '../../types/execution';
import { ValidationErrorSeverity } from '../../types/validation';
import { cx } from '../../utils/CssUtil';
import { CanvasIcon } from '../../utils/icon-registry';
import { CanvasTooltip, isEmptyTooltipContent } from '../CanvasTooltip';
import { ExecutionStatusIcon } from '../ExecutionStatusIcon';
import { MODIFICATION_TINT } from './bpmn.elementState';
import { type BpmnNodeData, type BpmnStrings, useBpmnStrings } from './bpmn.model';

const MODIFICATION_STRING = {
  add: 'modificationAdd',
  update: 'modificationUpdate',
  delete: 'modificationDelete',
} as const satisfies Record<SuggestionType, keyof BpmnStrings>;

// BPMN's own wording, which hosts override through `BpmnStrings` like the rest of the family.
const EXECUTION_STATUS_STRING: Record<string, keyof BpmnStrings> = {
  InProgress: 'statusInProgress',
  Completed: 'statusCompleted',
  ActionNeeded: 'statusActionNeeded',
  Paused: 'statusPaused',
  Warning: 'statusWarning',
  Failed: 'statusFailed',
  Terminated: 'statusTerminated',
  Cancelled: 'statusCancelled',
  UserCancelled: 'statusCancelled',
  NotExecuted: 'statusNotExecuted',
  EarlyExit: 'statusEarlyExit',
};

// INFO gets no badge or border, so the execution status shows past it.
export const shownValidation = ({ validationStatus }: BpmnNodeData) =>
  validationStatus === ValidationErrorSeverity.INFO ? undefined : validationStatus;

// `None` draws no icon or border, so it is no status.
const shownExecution = ({ executionStatus }: BpmnNodeData) =>
  executionStatus === ElementStatusValues.None ? undefined : executionStatus;

export const hasStatus = (data: BpmnNodeData) =>
  !!(data.modification || shownValidation(data) || shownExecution(data));

/** A badge icon named for assistive tech, with a tooltip above it on hover and focus when there is one. */
export function Badge({
  label,
  tooltip,
  children,
}: {
  label: string;
  tooltip?: React.ReactNode;
  children: React.ReactNode;
}) {
  const hasTooltip = !isEmptyTooltipContent(tooltip);
  const badge = (
    <span
      role="img"
      aria-label={label}
      // Focusable so keyboard users can open the tooltip. It has no action, so it stays an image.
      tabIndex={hasTooltip ? 0 : undefined}
      className={cx(
        'inline-flex leading-0',
        // Its container ignores the pointer, so a tooltip needs it back.
        hasTooltip &&
          'pointer-events-auto rounded-sm focus-visible:outline-2 focus-visible:outline-(--canvas-primary)'
      )}
    >
      {children}
    </span>
  );
  return hasTooltip ? (
    <CanvasTooltip content={tooltip} placement="top">
      {badge}
    </CanvasTooltip>
  ) : (
    badge
  );
}

const tooltipOf = (message: BpmnNodeData['statusMessage']) => {
  if (!Array.isArray(message)) return message;
  const lines = message.filter((line) => !isEmptyTooltipContent(line));
  return lines.length ? (
    <span className="flex flex-col">
      {lines.map((line, index) => (
        // Lines may repeat, and the list is rebuilt whole.
        <span key={index}>{line}</span>
      ))}
    </span>
  ) : undefined;
};

/** The dot of an added, updated or deleted element, in its color, named for assistive tech. */
function ModificationBadge({
  modification,
}: {
  modification: NonNullable<BpmnNodeData['modification']>;
}) {
  const strings = useBpmnStrings();
  return (
    <Badge label={strings[MODIFICATION_STRING[modification]]}>
      {/* In the color of the modification's border tint. */}
      <span
        className={cx(
          'size-2 rounded-full bg-(--bpmn-element-border)',
          MODIFICATION_TINT[modification].border
        )}
      />
    </Badge>
  );
}

/**
 * The element's status icon, for a host to place in a slot: in `BaseContainer`'s order, a
 * modification, then validation, then execution. Nothing without one.
 */
export function StatusBadge({ data }: { data: BpmnNodeData }) {
  const strings = useBpmnStrings();
  if (data.modification) return <ModificationBadge modification={data.modification} />;
  const tooltip = tooltipOf(data.statusMessage);
  const validation = shownValidation(data);
  if (validation) {
    const warning = validation === 'WARNING';
    return (
      <Badge
        label={warning ? strings.validationWarning : strings.validationError}
        tooltip={tooltip}
      >
        <CanvasIcon
          icon="triangle-alert"
          size={14}
          color={warning ? 'var(--color-warning-icon)' : 'var(--color-error-icon)'}
        />
      </Badge>
    );
  }
  const executionStatus = shownExecution(data);
  if (!executionStatus) return null;
  const labelKey = EXECUTION_STATUS_STRING[executionStatus];
  return (
    <Badge label={labelKey ? strings[labelKey] : executionStatus} tooltip={tooltip}>
      <ExecutionStatusIcon status={executionStatus} size={14} />
    </Badge>
  );
}
