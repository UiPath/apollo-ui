import { cn, Toggle } from '@uipath/apollo-wind';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';

/**
 * Pill geometry, shared with the read-only `GuardrailStatusChip` so the interactive and
 * label chips stay one system. h-6/px-2.5/text-xs is the compact chip scale.
 */
export const GUARDRAIL_CHIP_GEOMETRY =
  'min-w-0 gap-1 rounded-full border px-2.5 px-control-2.5 text-xs font-medium [&_svg]:size-3';

// `cn` is twMerge(clsx(...)), and a `future:`-prefixed class sits in a different merge group from
// its unprefixed counterpart — so Toggle's own `future:text-muted-foreground` and
// `future:data-[state=on]:text-foreground` survive alongside anything set here without a prefix,
// and win under a `.future-*` root. Every colour the chip overrides therefore needs a `future:`
// twin, or the pressed chip renders a brand fill with plain foreground text.
const guardrailChipVariants = cva(
  // Geometry over Toggle's base, which contributes the focus ring, disabled handling and the
  // data-[state] hooks.
  `h-6 ${GUARDRAIL_CHIP_GEOMETRY}`,
  {
    variants: {
      appearance: {
        default:
          'bg-background text-foreground border-border hover:bg-muted hover:text-foreground data-[state=on]:bg-brand-subtle data-[state=on]:text-foreground-accent data-[state=on]:border-brand-lighter future:text-foreground future:hover:text-foreground future:data-[state=on]:text-foreground-accent',
        // Dashed affordance for items that can be added but are not currently targeted.
        addable:
          'border-dashed bg-background text-foreground-muted border-border hover:bg-muted hover:text-foreground future:text-foreground-muted future:hover:text-foreground',
      },
    },
    defaultVariants: { appearance: 'default' },
  }
);

export interface GuardrailChipProps
  extends React.ComponentPropsWithoutRef<typeof Toggle>,
    VariantProps<typeof guardrailChipVariants> {}

/** Toggleable pill used for scopes, entities, and tool targeting in the guardrail forms. */
const GuardrailChip = React.forwardRef<HTMLButtonElement, GuardrailChipProps>(
  ({ appearance, className, ...props }, ref) => (
    <Toggle
      ref={ref}
      data-slot="guardrail-chip"
      className={cn(guardrailChipVariants({ appearance, className }))}
      {...props}
    />
  )
);
GuardrailChip.displayName = 'GuardrailChip';

export { GuardrailChip, guardrailChipVariants };
