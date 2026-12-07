import * as React from 'react';
import { Button } from '@/components/ui/button';
import { cn, composeRefs } from '@/lib/index';
import { useAncestorDensity } from '@/lib/use-ancestor-density';

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Optional visual element displayed above the content (icon, illustration, video, etc.) */
  icon?: React.ReactNode;
  /** Optional large status code displayed above the title (e.g. "404", "500") */
  code?: string;
  /** Primary heading — always visible */
  title: string;
  /** Optional body text below the title */
  description?: string;
  /** Simple primary action — ignored when children are provided */
  action?: {
    label: string;
    onClick: () => void;
  };
  /** Simple secondary action — ignored when children are provided */
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  /**
   * `compact` fits inside a panel or list: smaller type and spacing. It renders no heading element
   * (the title and any code are paragraphs): inside a panel the empty message is content of the
   * panel's own section, and a heading there would add a stray entry to the page outline.
   * Without a `size`, it is compact under an ancestor with `data-density="compact"` (a compact chat
   * panel), like the other chat primitives. The heading changes element, which a CSS variant
   * cannot do, so this is decided after mount; an explicit `size` always wins.
   */
  size?: 'default' | 'compact';
}

const EmptyState = React.forwardRef<HTMLDivElement, EmptyStateProps>(
  (
    {
      icon,
      code,
      title,
      description,
      action,
      secondaryAction,
      size,
      className,
      children,
      ...props
    },
    ref
  ) => {
    const local = React.useRef<HTMLDivElement | null>(null);
    const setRef = React.useMemo(() => composeRefs(ref, local), [ref]);
    const ancestorDensity = useAncestorDensity(local, size == null);
    const hasSimpleActions = !children && (action || secondaryAction);
    const compact = (size ?? ancestorDensity) === 'compact';
    const buttonSize = compact ? 'sm' : undefined;
    const actionsClassName = compact
      ? 'mt-4 flex flex-wrap items-center justify-center gap-2'
      : 'mt-6 flex flex-wrap items-center justify-center gap-2';

    return (
      <div
        ref={setRef}
        data-slot="empty-state"
        data-size={compact ? 'compact' : undefined}
        className={cn(
          compact
            ? 'flex flex-col items-center justify-center px-4 py-8 text-center'
            : 'flex flex-col items-center justify-center p-8 text-center',
          className
        )}
        {...props}
      >
        {icon && (
          <div
            className={
              compact
                ? 'mb-3 host:mb-[var(--empty-state-icon-gap,calc(var(--spacing)*3))] flex items-center justify-center [&>svg]:max-h-[var(--empty-state-icon-size,none)] [&>svg]:max-w-[var(--empty-state-icon-size,none)]'
                : 'mb-6 host:mb-[var(--empty-state-icon-gap,calc(var(--spacing)*6))] flex items-center justify-center [&>svg]:max-h-[var(--empty-state-icon-size,none)] [&>svg]:max-w-[var(--empty-state-icon-size,none)]'
            }
          >
            {icon}
          </div>
        )}
        {code &&
          (compact ? (
            <p className="mb-2 text-2xl font-bold leading-none">{code}</p>
          ) : (
            <h1 className="text-[40px] font-bold tracking-[-0.8px] leading-none mb-4">{code}</h1>
          ))}
        {compact ? (
          <p className="text-sm text-foreground studio:m-0! host:text-[length:var(--empty-state-title-size,var(--text-sm))] [font-weight:var(--empty-state-title-weight)] host:text-[color:color-mix(in_srgb,var(--muted-foreground)_var(--empty-state-title-muted,0%),var(--foreground))] opacity-[var(--empty-state-text-opacity,1)]">
            {title}
          </p>
        ) : (
          // The same host variables as the compact branch. The plain classes are the classes from
          // before, and each `host:` class has the value of its plain class as the default.
          <h3 className="text-xl font-semibold tracking-tight host:text-[length:var(--empty-state-title-size,var(--text-xl))] host:[font-weight:var(--empty-state-title-weight,var(--font-weight-semibold))] text-[color:color-mix(in_srgb,var(--muted-foreground)_var(--empty-state-title-muted,0%),currentColor)] opacity-[var(--empty-state-text-opacity,1)]">
            {title}
          </h3>
        )}
        {description && (
          <p
            className={
              compact
                ? 'mt-1 max-w-md text-xs text-muted-foreground studio:mb-0! studio:mt-[var(--empty-state-description-gap,calc(var(--spacing)*1))]! host:text-[length:var(--empty-state-description-size,var(--text-xs))] [font-style:var(--empty-state-description-style)] opacity-[var(--empty-state-text-opacity,1)]'
                : 'mt-3 max-w-md text-sm text-muted-foreground leading-relaxed host:mt-[var(--empty-state-description-gap,calc(var(--spacing)*3))] host:text-[length:var(--empty-state-description-size,var(--text-sm))] [font-style:var(--empty-state-description-style)] opacity-[var(--empty-state-text-opacity,1)]'
            }
          >
            {description}
          </p>
        )}
        {hasSimpleActions && (
          <div className={actionsClassName}>
            {action && (
              <Button size={buttonSize} onClick={action.onClick}>
                {action.label}
              </Button>
            )}
            {secondaryAction && (
              <Button size={buttonSize} variant="outline" onClick={secondaryAction.onClick}>
                {secondaryAction.label}
              </Button>
            )}
          </div>
        )}
        {children && <div className={actionsClassName}>{children}</div>}
      </div>
    );
  }
);
EmptyState.displayName = 'EmptyState';

export { EmptyState };
