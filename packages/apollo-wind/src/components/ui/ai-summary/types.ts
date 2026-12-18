import type * as React from 'react';

/** How much an attention item matters. Each one has its own icon, not just its own color. */
export type AiSummarySeverity = 'info' | 'warning' | 'error';

/** What the summary shows. `loading` is the source data arriving; `generating` is the model writing. */
export type AiSummaryStatus = 'loading' | 'generating' | 'ready' | 'empty' | 'error';

/** One line of "Where it stands": a label, its value, and optional detail beside the value. */
export interface AiSummaryFact {
  /** Unique among the facts: it is the row's React key. */
  id: string;
  /** The row's name, e.g. "Stage". */
  label: React.ReactNode;
  /** The row's main value, e.g. "Approval". */
  value: React.ReactNode;
  /** Detail shown smaller beside the value, e.g. "Stage 3 of 4". */
  meta?: React.ReactNode;
}

/** Something that needs attention. */
export interface AiSummaryItem {
  /** Unique among the items, and stable across regenerations: dismissal is tracked by it. */
  id: string;
  /** Picks the icon and color. Screen readers hear it before the title. */
  severity: AiSummarySeverity;
  title: string;
  /** The explanation under the title. */
  body?: React.ReactNode;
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
  dismiss: (title) => `Dismiss ${title}`,
  severity: { info: 'Info', warning: 'Warning', error: 'Error' },
};
