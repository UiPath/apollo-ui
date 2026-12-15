import { VariablePicker, type VariablePickerItem } from '@uipath/apollo-wind';
import { Maximize2, Redo2, Sparkles, Undo2 } from 'lucide-react';

export type ExpressionMode = 'expr' | 'json';

export interface ExpressionFieldProps {
  /** Display label shown above the editor. */
  label?: string;
  /** Current expression value. */
  value?: string;
  /** Editor mode — JavaScript expression or JSON template. Defaults to 'expr'. */
  mode?: ExpressionMode;
  /** Short description shown below the editor. */
  description?: string;
  /** Called when the user switches between expr and json modes. */
  onModeChange?: (mode: ExpressionMode) => void;
  /** Variables available from the Insert action. */
  variables?: VariablePickerItem[];
  /** Called when a variable is selected for insertion. */
  onInsertVariable?: (variable: VariablePickerItem) => void;
}

/**
 * ExpressionField — read-only expression display with mode switcher.
 *
 * Phase 1: plain-text display with Expr / JSON mode toggle, undo/redo chrome,
 * AI assist button, and Insert variable affordance.
 *
 * Phase 2: live editing via Monaco/CodeMirror with syntax highlighting,
 * variable binding ({x} pill), real-time validation, and IntelliSense.
 */
export function ExpressionField({
  label,
  value,
  mode = 'expr',
  description,
  onModeChange,
  variables = [],
  onInsertVariable,
}: ExpressionFieldProps) {
  const expression = value ?? '';
  const activeMode = mode;

  return (
    <div className="flex flex-col gap-1.5">
      {/* Label row */}
      {label && (
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium leading-[min(16px,var(--apollo-host-font-s-line-height,16px))] text-foreground">
            {label}
          </span>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              title="AI assist"
              aria-label="AI assist"
              className="grid size-[min(calc(var(--spacing)*7),var(--apollo-toolbar-button-size,calc(var(--spacing)*7)))] place-items-center rounded-lg text-foreground-subtle transition hover:bg-surface-overlay hover:text-foreground"
            >
              <Sparkles size={12} />
            </button>
            <VariablePicker
              items={variables}
              onSelect={(variable) => onInsertVariable?.(variable)}
              disabled={variables.length === 0 || !onInsertVariable}
            />
          </div>
        </div>
      )}

      {/* Editor block */}
      <div className="overflow-hidden rounded-xl border border-border-subtle bg-surface-raised">
        {/* Block header. Compact density: the padding loses half of what the 41px header must lose. */}
        <div className="flex items-center justify-between border-b border-border-subtle bg-surface px-3 py-[max(0px,calc(var(--spacing)*2_-_max(0px,41px_-_var(--apollo-header-height,41px))/2))]">
          <span className="font-mono text-xs text-foreground-muted">result</span>
          <button
            type="button"
            title="Expand editor"
            aria-label="Expand editor"
            className="grid size-[min(calc(var(--spacing)*6),var(--apollo-toolbar-button-size,calc(var(--spacing)*6)))] place-items-center rounded text-foreground-subtle transition hover:text-foreground"
          >
            <Maximize2 size={11} />
          </button>
        </div>

        {/* Toolbar: undo / redo | mode switcher */}
        <div className="flex items-center gap-1 border-b border-border-subtle bg-surface px-2.5 py-1.5">
          <button
            type="button"
            title="Undo"
            aria-label="Undo"
            className="grid size-[min(calc(var(--spacing)*6),var(--apollo-toolbar-button-size,calc(var(--spacing)*6)))] place-items-center rounded text-foreground-subtle transition hover:text-foreground"
          >
            <Undo2 size={12} />
          </button>
          <button
            type="button"
            title="Redo"
            aria-label="Redo"
            className="grid size-[min(calc(var(--spacing)*6),var(--apollo-toolbar-button-size,calc(var(--spacing)*6)))] place-items-center rounded text-foreground-subtle transition hover:text-foreground"
          >
            <Redo2 size={12} />
          </button>
          <div className="mx-1 h-3 w-px shrink-0 bg-border-subtle" />
          <button
            type="button"
            onClick={() => onModeChange?.('expr')}
            aria-pressed={activeMode === 'expr'}
            className="rounded px-2 py-0.5 text-[length:min(11px,var(--apollo-host-font-s-size,11px))] transition"
            style={{
              color: activeMode === 'expr' ? 'var(--foreground)' : 'var(--foreground-subtle)',
              fontWeight: activeMode === 'expr' ? 600 : 400,
            }}
          >
            expr
          </button>
          <button
            type="button"
            onClick={() => onModeChange?.('json')}
            aria-pressed={activeMode === 'json'}
            className="rounded px-2 py-0.5 text-[length:min(11px,var(--apollo-host-font-s-size,11px))] transition"
            style={{
              color: activeMode === 'json' ? 'var(--foreground)' : 'var(--foreground-subtle)',
              fontWeight: activeMode === 'json' ? 600 : 400,
            }}
          >
            json
          </button>
        </div>

        {/* Code display */}
        <pre className="overflow-auto whitespace-pre-wrap bg-surface-raised p-3 text-xs font-mono leading-5 text-foreground">
          {expression || '// Enter expression…'}
        </pre>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-border-subtle bg-surface px-3 py-1.5">
          <div className="flex items-center gap-1.5">
            <span className="size-1.5 shrink-0 rounded-full bg-[--success]" />
            <span className="text-[length:var(--font-xs-size,10px)] text-foreground-subtle">
              No errors
            </span>
          </div>
          <span className="text-[length:var(--font-xs-size,10px)] text-foreground-subtle">
            Ln 1, Col 1
          </span>
        </div>
      </div>

      {description && (
        <span className="block text-[length:min(11px,var(--apollo-host-font-s-size,11px))] leading-[min(16px,var(--apollo-host-font-s-line-height,16px))] text-foreground-subtle">
          {description}
        </span>
      )}
    </div>
  );
}
