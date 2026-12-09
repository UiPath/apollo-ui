import { cn, Label } from '@uipath/apollo-wind';
import { ChevronDown } from 'lucide-react';
import { memo, useCallback } from 'react';
import type { ConfigField } from '../NodePropertiesPanel.types';

interface SelectFieldProps {
  field: ConfigField;
  value: string | number | undefined;
  onChange: (value: string | number) => void;
  error?: string;
}

export const SelectField = memo(function SelectField({
  field,
  value,
  onChange,
  error,
}: SelectFieldProps) {
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const raw = e.target.value;
      // Preserve numeric types — select events always produce strings, but the
      // option value may be a number. Coerce back to number when appropriate.
      const matched = field.options?.find((o) => String(o.value) === raw);
      onChange(matched ? matched.value : raw);
    },
    [field.options, onChange]
  );

  const selectId = `field-${field.key}`;

  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={selectId}>{field.label}</Label>
      <div className="relative">
        <select
          id={selectId}
          className={cn(
            // Compact density: the box is the host control height, and the height is never more than it.
            'nodrag w-full max-h-[var(--apollo-control-height,none)] px-[min(calc(var(--spacing)*3),var(--apollo-control-padding-x,calc(var(--spacing)*3)))] py-[max(0px,calc(var(--spacing)*2_-_max(0px,36px_-_var(--apollo-control-height,36px))/2))] pr-8 text-[length:min(13px,var(--apollo-host-font-m-size,13px))] border border-(--canvas-border) rounded bg-(--canvas-background) text-(--canvas-foreground) outline-none transition-colors appearance-none cursor-pointer',
            'focus:border-(--canvas-primary)',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            error && 'border-(--canvas-error)'
          )}
          value={value ?? (field.defaultValue as string | undefined) ?? ''}
          onChange={handleChange}
          disabled={field.disabled}
        >
          {field.placeholder && (
            <option value="" disabled>
              {field.placeholder}
            </option>
          )}
          {field.options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={14}
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-(--canvas-foreground-de-emp)"
          aria-hidden
        />
      </div>
      {field.helpText && (
        <span className="text-[length:var(--font-s-size,12px)] text-(--canvas-foreground-de-emp) block">
          {field.helpText}
        </span>
      )}
      {error && (
        <span className="text-[length:var(--font-s-size,12px)] text-(--canvas-error-text) block">
          {error}
        </span>
      )}
    </div>
  );
});
