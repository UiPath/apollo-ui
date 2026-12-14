import { Button } from '@uipath/apollo-wind';
import type React from 'react';
import { forwardRef } from 'react';
import {
  POPOVER_ACTIONS_CLASS,
  POPOVER_APPLY_DIMMED_CLASS,
  POPOVER_FOOTER_CLASS,
  POPOVER_LINK_CLASS,
  POPOVER_LINKS_CLASS,
} from './sentenceStyles';

/** The footer's strings. */
export interface PopoverFooterLabels {
  cancel: string;
  apply: string;
}

/** A link before the actions, e.g. Edit expression. */
export interface PopoverFooterLink {
  label: string;
  icon?: React.ReactNode;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  dataTestId: string;
}

export interface PopoverFooterProps {
  links: readonly PopoverFooterLink[];
  onCancel: () => void;
  onApply: () => void;
  /** Apply over the popover's own fields keeps focus and may be off; over an editor that commits on blur it takes focus, and shows as off while it stays pressable. */
  apply: { kind: 'fields'; disabled: boolean } | { kind: 'editor'; dimmed: boolean };
  labels: PopoverFooterLabels;
  /** The popover's testid; derived ids: `-cancel`, `-apply`. */
  dataTestId: string;
}

export const keepFocus = (event: React.MouseEvent) => event.preventDefault();

/** The popover's last action under `root`, where Tab wraps to the start and Shift+Tab from the start lands. */
export const lastActionIn = (root: ParentNode): HTMLElement | null =>
  root.querySelector<HTMLElement>('[data-last-action]');

/** The popover's actions: its links, then Cancel and Apply, wrapping before they overflow. */
export const PopoverFooter = forwardRef<HTMLDivElement, PopoverFooterProps>(
  ({ links, onCancel, onApply, apply, labels, dataTestId }, ref) => {
    const applyDisabled = apply.kind === 'fields' && apply.disabled;
    return (
      <div ref={ref} className={POPOVER_FOOTER_CLASS}>
        {links.length > 0 && (
          <div className={POPOVER_LINKS_CLASS}>
            {links.map((link) => (
              <Button
                key={link.dataTestId}
                type="button"
                variant="link"
                size="sm"
                className={POPOVER_LINK_CLASS}
                onMouseDown={keepFocus}
                onClick={link.onClick}
                data-testid={link.dataTestId}
              >
                {link.icon}
                {link.label}
              </Button>
            ))}
          </div>
        )}
        <div className={POPOVER_ACTIONS_CLASS}>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onMouseDown={keepFocus}
            onClick={onCancel}
            data-last-action={applyDisabled || undefined}
            data-testid={`${dataTestId}-cancel`}
          >
            {labels.cancel}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={applyDisabled}
            aria-disabled={(apply.kind === 'editor' && apply.dimmed) || undefined}
            className={POPOVER_APPLY_DIMMED_CLASS}
            onMouseDown={apply.kind === 'fields' ? keepFocus : undefined}
            onClick={onApply}
            data-last-action={!applyDisabled || undefined}
            data-testid={`${dataTestId}-apply`}
          >
            {labels.apply}
          </Button>
        </div>
      </div>
    );
  }
);

PopoverFooter.displayName = 'PopoverFooter';
