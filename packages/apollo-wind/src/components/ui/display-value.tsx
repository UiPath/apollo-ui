import type * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { FormFieldLabel } from '@/components/ui/form-field';
import { Markdown } from '@/components/ui/markdown';
import { cn } from '@/lib';

interface DisplayValueProps {
  /** The text to show. Empty text renders nothing. */
  text: string;
  /** Id of the element naming the value. A callout renders its label under this id. */
  labelId: string;
  /** Callout header. Inline values are named by the caller's own label. */
  label?: React.ReactNode;
  tooltip?: React.ReactNode;
  tooltipAriaLabel?: string;
  /** Short badge beside the value, such as a status or confidence marker. */
  badge?: React.ReactNode;
  /** Shows the value in a tinted callout instead of inline text. */
  callout?: boolean;
  /** `markdown` renders the text as markdown. Default `text`. */
  format?: 'text' | 'markdown';
  /** `strong` shows the value bold, for amounts and other key figures. */
  emphasis?: 'default' | 'strong';
  /** Shows a trailing parenthetical, such as `$12,450 (threshold $10,000)`, as a hint line under it. */
  trailingHint?: boolean;
}

function splitHint(text: string): { main: string; hint?: string } {
  const trimmed = text.trimEnd();
  if (!trimmed.endsWith(')')) return { main: text };
  const open = trimmed.lastIndexOf('(');
  const inner = trimmed.slice(open + 1, -1);
  const main = trimmed.slice(0, Math.max(open, 0)).trimEnd();
  if (open < 0 || !inner || inner.includes(')') || !main) return { main: text };
  const hint = inner.trim();
  return { main, hint: hint.charAt(0).toUpperCase() + hint.slice(1) };
}

/** A read-only value: inline text or a tinted callout, plain or markdown. */
export function DisplayValue({
  text,
  labelId,
  label,
  tooltip,
  tooltipAriaLabel,
  badge,
  callout,
  format,
  emphasis,
  trailingHint,
}: DisplayValueProps) {
  if (text === '') return null;

  const { main, hint } = trailingHint && format !== 'markdown' ? splitHint(text) : { main: text };
  const strong = emphasis === 'strong';

  const body =
    format === 'markdown' ? (
      <Markdown
        className={cn(
          'leading-relaxed text-foreground',
          strong ? 'text-base font-bold' : 'text-sm'
        )}
      >
        {main}
      </Markdown>
    ) : (
      <p
        className={cn(
          'whitespace-pre-wrap text-foreground',
          strong ? 'text-base font-bold' : 'text-sm'
        )}
      >
        {main}
      </p>
    );

  const hintLine = hint ? <p className="mt-0.5 text-xs text-foreground-muted">{hint}</p> : null;
  const badgeNode = badge ? (
    <Badge variant="info" className="whitespace-nowrap border-info/30">
      {badge}
    </Badge>
  ) : null;

  if (callout) {
    return (
      <div
        role="note"
        aria-labelledby={labelId}
        data-slot="display-callout"
        className="rounded-xl border border-info/30 bg-info/10 px-4 py-3"
      >
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <FormFieldLabel
            id={labelId}
            tooltip={tooltip}
            tooltipAriaLabel={tooltipAriaLabel}
            className="text-xs font-bold uppercase tracking-wider text-info"
          >
            {label}
          </FormFieldLabel>
          {badgeNode}
        </div>
        {body}
        {hintLine}
      </div>
    );
  }
  return (
    // biome-ignore lint/a11y/useSemanticElements: role="group" names the value without fieldset chrome
    <div data-slot="display-value" role="group" aria-labelledby={labelId}>
      <div className="flex items-start gap-2">
        {body}
        {badgeNode}
      </div>
      {hintLine}
    </div>
  );
}

export type { DisplayValueProps };
