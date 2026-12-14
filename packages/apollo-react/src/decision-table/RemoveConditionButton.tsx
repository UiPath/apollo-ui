import { Button, cn } from '@uipath/apollo-wind';
import { X } from 'lucide-react';
import type React from 'react';
import { REMOVE_CONDITION_CLASS, REMOVE_CONDITION_ON_HOVER_CLASS } from './sentenceStyles';

export interface RemoveConditionButtonProps {
  columnId: string;
  label: string;
  /** Shown at rest, for the selected condition; else only while the condition is hovered. */
  shown?: boolean;
}

/** A condition's remove action at the condition's end; the section resolves its click, and Delete is its keyboard path. */
export const RemoveConditionButton: React.FC<RemoveConditionButtonProps> = ({
  columnId,
  label,
  shown = true,
}) => (
  <Button
    variant="ghost"
    size="3xs"
    icon
    tabIndex={-1}
    aria-label={label}
    className={cn(REMOVE_CONDITION_CLASS, !shown && REMOVE_CONDITION_ON_HOVER_CLASS)}
    data-rule-action="clear"
    data-column-id={columnId}
  >
    <X aria-hidden />
  </Button>
);
