import type React from 'react';
import type { RangeEnds } from './valueTypes';

export type RangeEnd = 'low' | 'high';

export interface RangeFieldsLabels {
  /** A range's two ends, e.g. "From" and "To". */
  rangeLow: string;
  rangeHigh: string;
  /** The checkbox beside each end, e.g. "Included". */
  included: string;
}

export interface RangeFieldsProps {
  low: string;
  high: string;
  ends: RangeEnds;
  onChange: (low: string, high: string, ends: RangeEnds) => void;
  /** The end whose field takes focus on mount and back from the operator list. */
  focused: RangeEnd;
  focusRef: React.RefCallback<HTMLElement>;
  /** The ends the draft's problem is with, described by `describedBy`. */
  invalid: Readonly<Record<RangeEnd, boolean>>;
  describedBy: string | undefined;
  labels: RangeFieldsLabels;
  /** The popover's testid; derived ids: `-low`, `-high`. */
  dataTestId: string;
}
