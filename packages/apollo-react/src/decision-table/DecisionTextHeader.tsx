import { cn } from '@uipath/apollo-wind';
import type React from 'react';
import { forwardRef, useId } from 'react';
import { CitationLines, type CitationLabels } from './CitationButton';
import { type DecisionGraphCardActions, NameField, NodeMenu } from './DecisionGraphCard';
import { GRAPH_NAME_CLASS, MENU_BUTTON_CLASS, RULE_COUNT_CLASS } from './decisionGraphStyles';
import type { DiffLabels } from './decisionTextDiff';
import { MarkBadge, type MarkBadgeProps, markIds } from './MarkBadge';
import type { Mark } from './marks';
import { PolicyPicker, type PolicyPickerProps } from './PolicyPicker';
import { isLineMark, type LineMarks } from './sentenceMarks';
import {
  CHANGED_CHIP_CLASS,
  DECISION_TEXT_HEADER_CLASS,
  HIT_POLICY_CHANGE_CLASS,
  POLICY_SEPARATOR_CLASS,
  POLICY_WORDS_CLASS,
  STRUCK_VALUE_CLASS,
} from './sentenceStyles';
import type { OpenCitation, SentenceCitation } from './sentenceTypes';
import { type UndoChanges, UndoChangesButton } from './UndoChangesButton';

/** A hit policy as the header shows it: its words, and its label for its title. */
export interface PolicyShown {
  code: string;
  label: string;
  summary: string;
}

const PolicyText = ({ policy }: { policy: PolicyShown }) => <>{policy.summary}</>;

export interface DecisionTextHeaderProps {
  /** The decision's name, before the hit policy. */
  name: string;
  /** The hit policy: its label, the picker in its place, or its change in a diff. */
  title:
    | { kind: 'label'; code: string; label: string; summary: string }
    | { kind: 'picker'; policy: Omit<PolicyPickerProps, 'dataTestId' | 'describedBy'> }
    | { kind: 'change'; before: PolicyShown; after: PolicyShown };
  /** What the hit policy does, read with the policy rather than shown. */
  hint: string;
  /** The mark of the decision as a whole. */
  mark: Mark | undefined;
  /** Where the decision was read from, or null. */
  citations: { citations: readonly SentenceCitation[]; onOpen: OpenCitation } | null;
  /** The button that undoes the decision's changes, or null when the host has none to undo. */
  undoChanges: UndoChanges | null;
  labels: MarkBadgeProps['labels'] &
    Pick<DiffLabels, 'previousValue' | 'currentValue'> &
    CitationLabels;
  /** How many rules the table has, e.g. "5 rules". */
  ruleCount: string;
  /** The decision's menu, keys and name field, or null when the host offers no action on it. */
  actions: DecisionGraphCardActions | null;
  /** Sticks to the top of the view's own scroll frame. */
  sticky: boolean;
  dataTestId: string;
}

type HitPolicyChangeProps = Pick<DecisionTextHeaderProps, 'labels'> & {
  change: Extract<DecisionTextHeaderProps['title'], { kind: 'change' }>;
  describedBy: string;
};

/** The hit policy before, struck, then after on the changed wash. */
const HitPolicyChange: React.FC<HitPolicyChangeProps> = ({ change, describedBy, labels }) => (
  <span className={HIT_POLICY_CHANGE_CLASS} aria-describedby={describedBy}>
    <del className={STRUCK_VALUE_CLASS}>
      <span className="sr-only">{labels.previousValue} </span>
      <PolicyText policy={change.before} />
    </del>
    <span aria-hidden>→</span>
    <span className={cn('rounded px-0.5', CHANGED_CHIP_CLASS)} data-change="update">
      <span className="sr-only">{labels.currentValue} </span>
      <PolicyText policy={change.after} />
    </span>
  </span>
);

type HitPolicyChipProps = Pick<DecisionTextHeaderProps, 'title' | 'labels' | 'dataTestId'> & {
  describedBy: string;
};

/** Whether the policy chip draws anything: words, or a picker with a value or options to open. */
export const showsPolicy = (title: DecisionTextHeaderProps['title']): boolean => {
  if (title.kind === 'label') return title.summary !== '';
  if (title.kind === 'picker') {
    return (
      title.policy.value !== '' || title.policy.groups.some((group) => group.options.length > 0)
    );
  }
  return true;
};

/** The hit policy chip of a table and of its graph card: its code or label, the picker in its place, or its change in a diff. */
export const HitPolicyChip: React.FC<HitPolicyChipProps> = ({
  title,
  describedBy,
  labels,
  dataTestId,
}) => {
  if (title.kind === 'change') {
    return <HitPolicyChange change={title} describedBy={describedBy} labels={labels} />;
  }
  if (title.kind === 'picker') {
    return <PolicyPicker {...title.policy} describedBy={describedBy} dataTestId={dataTestId} />;
  }
  return (
    <span className={POLICY_WORDS_CLASS} title={title.label} aria-describedby={describedBy}>
      <PolicyText policy={title} />
    </span>
  );
};

/** The sticky line above the rules: its name and mark, the rule count, then the policy and the hint that describes it. */
export const DecisionTextHeader = forwardRef<HTMLDivElement, DecisionTextHeaderProps>(
  (
    {
      name,
      title,
      hint,
      mark,
      citations,
      undoChanges,
      ruleCount,
      actions,
      labels,
      sticky,
      dataTestId,
    },
    ref
  ) => {
    const badgeId = useId();
    const hintId = useId();
    const marks: LineMarks | null = isLineMark(mark) ? [mark] : null;
    const describedBy = [...(marks ? markIds(badgeId, marks) : []), hintId].join(' ');
    return (
      <div
        ref={ref}
        className={sticky ? DECISION_TEXT_HEADER_CLASS : cn(DECISION_TEXT_HEADER_CLASS, 'static')}
        data-testid={`${dataTestId}-header`}
        data-text-header
      >
        {!actions?.rename && (
          <span className={GRAPH_NAME_CLASS} data-testid={`${dataTestId}-name`}>
            {name}
          </span>
        )}
        {actions?.rename && (
          <NameField
            field={actions.rename}
            label={actions.nameField}
            dataTestId={`${dataTestId}-name-field`}
          />
        )}
        {marks && <MarkBadge id={badgeId} marks={marks} labels={labels} focus={{ kind: 'none' }} />}
        {undoChanges && (
          <UndoChangesButton undoChanges={undoChanges} dataTestId={`${dataTestId}-undo-changes`} />
        )}
        <span className={RULE_COUNT_CLASS} data-testid={`${dataTestId}-rule-count`}>
          {ruleCount}
        </span>
        {showsPolicy(title) && (
          <span aria-hidden className={POLICY_SEPARATOR_CLASS}>
            ·
          </span>
        )}
        <HitPolicyChip
          title={title}
          describedBy={describedBy}
          labels={labels}
          dataTestId={dataTestId}
        />
        <span id={hintId} className="sr-only">
          {hint}
        </span>
        {actions && (
          <span className="contents" data-text-toggle onKeyDown={actions.onKeyDown}>
            <NodeMenu
              actions={actions}
              className={MENU_BUTTON_CLASS}
              dataTestId={`${dataTestId}-menu`}
            />
          </span>
        )}
        {citations && (
          <CitationLines
            className="basis-full"
            citations={citations.citations}
            owner={{ kind: 'table' }}
            onOpen={citations.onOpen}
            tabIndex={0}
            labels={labels}
            dataTestId={`${dataTestId}-citation`}
          />
        )}
      </div>
    );
  }
);

DecisionTextHeader.displayName = 'DecisionTextHeader';
