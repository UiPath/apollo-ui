import { cn, Label } from '@uipath/apollo-wind';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import type { ConfigField } from '../NodePropertiesPanel.types';

interface NumberFieldProps {
  field: ConfigField;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  error?: string;
}

export const NumberField = memo(function NumberField({
  field,
  value,
  onChange,
  error,
}: NumberFieldProps) {
  const [localValue, setLocalValue] = useState<string | number>(
    value ?? (field.defaultValue as number | undefined) ?? ''
  );
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setLocalValue(value ?? (field.defaultValue as number | undefined) ?? '');
  }, [value, field.defaultValue]);

  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
        debounceTimer.current = null;
      }
    };
  }, []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = e.target.value;
      setLocalValue(newValue);

      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
        debounceTimer.current = null;
      }

      const debounceDelay = field.debounce || 0;
      if (debounceDelay > 0) {
        debounceTimer.current = setTimeout(() => {
          const numValue = newValue === '' ? undefined : Number(newValue);
          onChange(numValue);
          debounceTimer.current = null;
        }, debounceDelay);
      } else {
        const numValue = newValue === '' ? undefined : Number(newValue);
        onChange(numValue);
      }
    },
    [field.debounce, onChange]
  );

  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={`field-${field.key}`}>{field.label}</Label>
      <div className="flex items-center gap-2">
        <input
          id={`field-${field.key}`}
          className={cn(
            // Compact density: the box is the host control height, and the height is never more than it.
            'nodrag flex-1 max-h-[var(--apollo-control-height,none)] px-[min(calc(var(--spacing)*3),var(--apollo-control-padding-x,calc(var(--spacing)*3)))] py-[max(0px,calc(var(--spacing)*2_-_max(0px,36px_-_var(--apollo-control-height,36px))/2))] text-[length:min(13px,var(--apollo-host-font-m-size,13px))] font-mono border border-(--canvas-border) rounded bg-(--canvas-background) text-(--canvas-foreground) outline-none transition-colors',
            'focus:border-(--canvas-primary)',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            '[appearance:textfield] [&::-webkit-inner-spin-button]:hidden [&::-webkit-outer-spin-button]:hidden',
            error && 'border-(--canvas-error)'
          )}
          type="number"
          value={localValue}
          onChange={handleChange}
          placeholder={field.placeholder}
          disabled={field.disabled}
          min={field.min}
          max={field.max}
          step={field.step}
        />
        {field.suffix && (
          <span className="shrink-0 text-[length:min(13px,var(--apollo-host-font-m-size,13px))] text-(--canvas-foreground-de-emp) whitespace-nowrap">
            {field.suffix}
          </span>
        )}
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
