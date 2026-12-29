import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib';
import { getReferenceChipColors, type ReferenceChipVariant } from './reference-chip-colors';

export interface ReferenceChipProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** Display name of the referenced variable, resource or connection. */
  label: ReactNode;
  /** Decorative icon. Branded icons may preserve their original colors. */
  icon?: ReactNode;
  onRemove?: () => void;
  /** Localized accessible name for the remove button. */
  removeLabel?: string;
  readOnly?: boolean;
  disabled?: boolean;
  variant?: ReferenceChipVariant;
  /** @deprecated Use `variant="invalid"`. Wins over `variant` when true. */
  invalid?: boolean;
  /** Visual selection only. The containing editor or picker owns selection semantics. */
  selected?: boolean;
}

/** Shared visual primitive. Picker behavior and editor selection remain with the host. */
export const ReferenceChip = forwardRef<HTMLSpanElement, ReferenceChipProps>(
  (
    {
      label,
      icon,
      onRemove,
      removeLabel,
      readOnly = false,
      disabled = false,
      variant: variantProp = 'default',
      invalid = false,
      selected = false,
      className,
      style,
      ...props
    },
    ref
  ) => {
    const variant = invalid ? 'invalid' : variantProp;
    const colors = getReferenceChipColors()[variant === 'default' ? 'valid' : variant];
    return (
      <span
        {...props}
        ref={ref}
        data-slot="reference-chip"
        data-variant={variant}
        data-invalid={variant === 'invalid' || undefined}
        data-selected={selected || undefined}
        aria-disabled={disabled || undefined}
        className={cn(
          'relative inline-flex max-w-full min-w-0 items-center align-middle gap-[3px] h-5 rounded px-1 text-[length:min(13px,var(--apollo-host-font-m-size,13px))] leading-[min(calc(var(--spacing)*5),var(--apollo-host-font-m-line-height,calc(var(--spacing)*5)))] outline-offset-1',
          selected && 'z-10',
          disabled && 'opacity-50',
          className
        )}
        style={{
          backgroundColor: colors.background,
          color: colors.text,
          outline: selected ? `2px solid ${colors.border}` : undefined,
          ...style,
        }}
      >
        {icon && (
          <span
            aria-hidden="true"
            className="inline-flex shrink-0 [&_svg]:size-3.5 [&_svg]:size-list-icon-3.5 [&_img]:size-3.5"
            style={{ color: colors.icon }}
          >
            {icon}
          </span>
        )}
        {/* Inherits the font so the chip matches the text it sits in. */}
        <span className="min-w-0 truncate font-normal">{label}</span>
        {onRemove && !readOnly && (
          <button
            type="button"
            disabled={disabled}
            aria-label={removeLabel ?? (typeof label === 'string' ? `Remove ${label}` : 'Remove')}
            className="inline-flex shrink-0 items-center justify-center p-px border-0 bg-transparent cursor-pointer rounded-[2px] size-4 size-toolbar-4 text-inherit enabled:hover:bg-current/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-current disabled:cursor-default"
            onMouseDown={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onRemove();
            }}
          >
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none">
              <path
                d="M18 6L6 18M6 6L18 18"
                stroke="currentColor"
                strokeWidth="var(--apollo-icon-stroke-width, 2)"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </span>
    );
  }
);
ReferenceChip.displayName = 'ReferenceChip';
