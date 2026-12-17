import type * as React from 'react';

import type { ButtonProps } from '../button';

/** How much an attention item matters. Each one has its own icon, not just its own color. */
export type AiSummarySeverity = 'info' | 'warning' | 'error';

/** What the summary shows. `loading` is the source data arriving; `generating` is the model writing. */
export type AiSummaryStatus = 'loading' | 'generating' | 'ready' | 'empty' | 'error';

/** One line of "Where it stands": a label, its value, and optional detail beside the value. */
export interface AiSummaryDetail {
  /** Unique among the details: it is the row's React key. */
  id: string;
  /** The row's name, e.g. "Stage". */
  label: React.ReactNode;
  /** The row's main value, e.g. "Approval". */
  value: React.ReactNode;
  /** Detail shown smaller beside the value, e.g. "Stage 3 of 4". */
  meta?: React.ReactNode;
}

/** A one-click fix on an attention item. */
export interface AiSummaryAction {
  /** The button text. */
  label: string;
  onClick: () => void;
  disabled?: boolean;
  /** An icon shown before the label. */
  icon?: React.ComponentType<{ className?: string }>;
  /** The button variant. */
  variant?: ButtonProps['variant'];
}

/** What a card shows once its fix has run. */
export interface AiSummaryItemDone {
  /** What happened, e.g. "Reminder sent to credit risk approvers". Announced to screen readers. */
  message: React.ReactNode;
  /** Shows an Undo button that calls this. The host reverses the fix and clears `done`. */
  onUndo?: () => void;
}

/** Something that needs attention. `action` is a one-click fix; `steps` are how to fix it by hand. */
export interface AiSummaryItem {
  /** Unique among the items, and stable across regenerations: dismissal is tracked by it. */
  id: string;
  /** Picks the icon and color. Screen readers hear it before the title. */
  severity: AiSummarySeverity;
  title: string;
  /** The explanation under the title. */
  body?: React.ReactNode;
  /** A one-click fix shown as the primary button. */
  action?: AiSummaryAction;
  /** How to fix it by hand: an ordered list in a collapsible under "How to fix". */
  steps?: React.ReactNode[];
  /**
   * Set by the host once the one-click fix has run. The card shows the message with a struck-through
   * title in place of its body and buttons. Clear it to bring the card back.
   */
  done?: AiSummaryItemDone;
}

export interface AiSummaryLabels {
  title: string;
  aiGenerated: string;
  collapseLabel: string;
  closeLabel: string;
  regenerateLabel: string;
  collapseTooltip: string;
  closeTooltip: string;
  regenerateTooltip: string;
  loading: string;
  generating: string;
  error: string;
  empty: string;
  disclaimer: string;
  whereItStands: string;
  needsAttention: string;
  checkAgain: string;
  checkingAgain: string;
  resizeLabel: string;
  undoLabel: string;
  howToFix: string;
  reveal: string;
  dismiss: (title: string) => string;
  severity: Record<AiSummarySeverity, string>;
}

// apollo-wind ships no i18n: a host localizes by passing `labels`.
export const DEFAULT_AI_SUMMARY_LABELS: AiSummaryLabels = {
  title: 'AI summary',
  aiGenerated: 'AI generated',
  collapseLabel: 'Collapse AI summary',
  closeLabel: 'Close AI summary',
  regenerateLabel: 'Regenerate summary',
  collapseTooltip: 'Collapse',
  closeTooltip: 'Hide summary',
  regenerateTooltip: 'Regenerate',
  loading: 'Loading details…',
  generating: 'Generating summary…',
  error: 'The summary could not be generated.',
  empty: 'There is nothing to summarize yet.',
  disclaimer: 'AI can make mistakes. Check important details.',
  whereItStands: 'Where it stands',
  needsAttention: 'Needs attention',
  checkAgain: 'Check again',
  checkingAgain: 'Checking for items that need attention',
  resizeLabel: 'Resize AI summary',
  undoLabel: 'Undo',
  howToFix: 'How to fix',
  reveal: 'Show',
  dismiss: (title) => `Dismiss ${title}`,
  severity: { info: 'Info', warning: 'Warning', error: 'Error' },
};
