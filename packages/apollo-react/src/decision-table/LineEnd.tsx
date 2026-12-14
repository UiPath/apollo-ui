import type React from 'react';
import { MarkBadge, type MarkBadgeProps } from './MarkBadge';
import { LINE_END_CLASS } from './sentenceStyles';

export interface LineEndProps {
  badges: readonly MarkBadgeProps[];
  /** Whether the line's rule is selected, so its glyphs are in the tab order. */
  selected: boolean;
}

/** A line's end slot: its glyphs. */
export const LineEnd: React.FC<LineEndProps> = ({ badges, selected }) => {
  if (badges.length === 0) return null;
  return (
    <span className={LINE_END_CLASS} data-line-end>
      {badges.map((badge) => (
        <MarkBadge key={badge.id} {...badge} focus={{ kind: 'own', tabbable: selected }} />
      ))}
    </span>
  );
};
