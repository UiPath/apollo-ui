import { cn, Label } from '@uipath/apollo-wind';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import type { ConfigField } from '../NodePropertiesPanel.types';

interface TextFieldProps {
  field: ConfigField;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

// Compact density: the padding follows the host row and control padding. A one-line control also
// takes the host control height; without a host value its height stays `auto`.
const inputBase =
  'w-full px-[min(calc(var(--spacing)*3),var(--apollo-control-padding-x,calc(var(--spacing)*3)))] py-[min(calc(var(--spacing)*2),var(--apollo-row-padding-y,calc(var(--spacing)*2)))] text-[13px] font-mono border border-(--canvas-border) rounded bg-(--canvas-background) text-(--canvas-foreground) outline-none transition-colors placeholder:text-(--canvas-foreground-de-emp) focus:border-(--canvas-primary) disabled:opacity-50 disabled:cursor-not-allowed';

export const TextField = memo(function TextField({
  field,
  value,
  onChange,
  error,
}: TextFieldProps) {
  const [localValue, setLocalValue] = useState(value || '');
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLocalValue(value || '');
  }, [value]);

  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
        debounceTimer.current = null;
      }
    };
  }, []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const newValue = e.target.value;
      setLocalValue(newValue);

      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
        debounceTimer.current = null;
      }

      const debounceDelay = field.debounce || 0;
      if (debounceDelay > 0) {
        debounceTimer.current = setTimeout(() => {
          onChange(newValue);
          debounceTimer.current = null;
        }, debounceDelay);
      } else {
        onChange(newValue);
      }
    },
    [field.debounce, onChange]
  );

  const inputId = `field-${field.key}`;

  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={inputId}>{field.label}</Label>
      {field.type === 'textarea' ? (
        <textarea
          id={inputId}
          className={cn('nodrag resize-y', inputBase, error && 'border-(--canvas-error)')}
          value={localValue}
          onChange={handleChange}
          placeholder={field.placeholder}
          disabled={field.disabled}
          rows={field.rows || 3}
        />
      ) : (
        <div className="flex items-center gap-2">
          <input
            id={inputId}
            className={cn(
              'nodrag flex-1 h-[var(--apollo-control-height,auto)]',
              inputBase,
              error && 'border-(--canvas-error)'
            )}
            type="text"
            value={localValue}
            onChange={handleChange}
            placeholder={field.placeholder}
            disabled={field.disabled}
          />
          {field.suffix && (
            <span className="shrink-0 text-[13px] text-(--canvas-foreground-de-emp) whitespace-nowrap">
              {field.suffix}
            </span>
          )}
        </div>
      )}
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
