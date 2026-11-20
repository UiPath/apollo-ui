import { Badge } from '@/components/ui/badge';
import { Markdown } from '@/components/ui/markdown';
import { cn } from '@/lib';
import type { DisplayFieldMetadata, FieldOption } from './form-schema';

interface DisplayValueProps {
  field: DisplayFieldMetadata;
  value: unknown;
  /** Form-scoped id of the element naming the value. */
  labelId: string;
  /** Options resolved from the field's data source; falls back to `field.options`. */
  options?: FieldOption[];
}

function toText(value: unknown, options?: FieldOption[]): string {
  if (value === undefined || value === null) return '';
  const label = (item: unknown) =>
    options?.find((option) => String(option.value) === String(item))?.label ?? String(item);
  if (Array.isArray(value)) return value.map(label).join(', ');
  return label(value);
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

/** The value of a `display` field: inline text or a tinted callout, plain or markdown. */
export function DisplayValue({ field, value, labelId, options }: DisplayValueProps) {
  const raw = toText(value, options?.length ? options : field.options);
  const text = raw.trim() === '' ? (field.emptyText ?? '') : raw;
  if (text === '') return null;

  const { main, hint } =
    field.trailingHint && field.format !== 'markdown' ? splitHint(text) : { main: text };
  const strong = field.emphasis === 'strong';

  const body =
    field.format === 'markdown' ? (
      <Markdown className="text-sm leading-relaxed text-foreground">{main}</Markdown>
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

  if (field.callout) {
    return (
      <div
        role="note"
        aria-labelledby={labelId}
        data-slot="display-callout"
        className="rounded-xl border border-info/30 bg-info/10 px-4 py-3"
      >
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <span id={labelId} className="text-xs font-bold uppercase tracking-wider text-info">
            {field.label}
          </span>
          {field.badge ? (
            <span className="whitespace-nowrap rounded-full border border-info/40 bg-surface px-2.5 py-0.5 text-xs font-semibold text-info">
              {field.badge}
            </span>
          ) : null}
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
        {field.badge ? <Badge variant="secondary">{field.badge}</Badge> : null}
      </div>
      {hintLine}
    </div>
  );
}
