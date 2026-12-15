import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@uipath/apollo-wind';
import { ArrowLeft } from 'lucide-react';
import { type ReactNode, useRef } from 'react';
import { useGuardrailBuilderLabels } from './i18n';

/** The focused element, through open shadow roots, where `document.activeElement` is the host. */
function getDeepActiveElement(): HTMLElement | null {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active instanceof HTMLElement ? active : null;
}

export interface GuardrailFormLayoutProps {
  /** Drives the Dialog in modal mode; inline modes render regardless. */
  open: boolean;
  title: ReactNode;
  children: ReactNode;
  onSave: () => void;
  onCancel: () => void;
  /** Render as an inline panel instead of a modal dialog. */
  inline?: boolean;
  /** When inline, hide the back-button header (used when embedded under a host-owned header). */
  hideHeader?: boolean;
  /** Max width of the modal dialog in pixels (default: 700) */
  dialogMaxWidth?: number;
  /** Optional secondary save action (e.g. "Save as new" for mixed-scope guardrails) */
  secondaryAction?: { label: ReactNode; onClick: () => void; disabled?: boolean };
  /** Disable the primary save action when the current configuration cannot be persisted. */
  saveDisabled?: boolean;
  /** Left-aligned footer region (e.g. an evaluations toggle). */
  footerStart?: ReactNode;
  /** Button labels; English defaults. Hosts with i18n pass translated strings. */
  labels?: { cancel?: string; save?: string };
}

/**
 * Shared layout wrapper for guardrail builder forms, with three rendering modes:
 *  - inline + hideHeader: plain scrollable region with a footer
 *  - inline: full-height flex column with a back-button header and footer
 *  - modal: Dialog with header and footer, returning focus on close to the element that had it
 *    when it opened, inside a shadow root too
 */
export function GuardrailFormLayout({
  open,
  title,
  children,
  onSave,
  onCancel,
  inline = false,
  hideHeader = false,
  dialogMaxWidth = 700,
  secondaryAction,
  saveDisabled = false,
  footerStart,
  labels,
}: GuardrailFormLayoutProps) {
  const builderLabels = useGuardrailBuilderLabels();
  // Radix returns focus only to a `DialogTrigger`, and hosts open this from their own controls,
  // so the modal records what had focus and restores it itself.
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const cancelLabel = labels?.cancel ?? builderLabels.cancel;
  const saveLabel = labels?.save ?? builderLabels.save;

  const footerButtons = (size?: 'sm') => (
    <>
      <Button variant="outline" size={size} onClick={onCancel}>
        {cancelLabel}
      </Button>
      {secondaryAction && (
        <Button
          variant="outline"
          size={size}
          onClick={secondaryAction.onClick}
          disabled={secondaryAction.disabled}
        >
          {secondaryAction.label}
        </Button>
      )}
      <Button size={size} onClick={onSave} disabled={saveDisabled}>
        {saveLabel}
      </Button>
    </>
  );

  if (inline) {
    return (
      <div data-slot="guardrail-form-layout" className="flex flex-col h-full">
        {/* Compact density: the padding loses half of what the 41px box (8 + the 24px compact
            back button + 8 + 1px border) must lose, so the box is the host header height. */}
        {!hideHeader && (
          <div
            data-slot="guardrail-form-layout-header"
            className="flex items-center gap-2 px-3 py-[max(0px,calc(var(--spacing)*2_-_max(0px,41px_-_var(--apollo-header-height,41px))/2))] border-b shrink-0"
          >
            <Button variant="ghost" size="2xs" icon aria-label={cancelLabel} onClick={onCancel}>
              <ArrowLeft />
            </Button>
            <span className="text-sm font-medium">{title}</span>
          </div>
        )}
        <div data-slot="guardrail-form-layout-body" className="flex-1 min-h-0 overflow-y-auto px-4">
          {children}
        </div>
        <div
          data-slot="guardrail-form-layout-footer"
          className="flex items-center gap-2 px-4 py-3 border-t shrink-0"
        >
          {footerStart && <div className="flex items-center gap-2 mr-auto">{footerStart}</div>}
          <div className="flex justify-end gap-2 ml-auto">{footerButtons('sm')}</div>
        </div>
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <DialogContent
        className="max-h-[90vh] overflow-y-auto"
        style={{ maxWidth: `${dialogMaxWidth}px` }}
        // No freeform description accompanies the title; silence Radix's aria-describedby
        // warning explicitly (the recommended pattern for description-less dialogs).
        aria-describedby={undefined}
        onOpenAutoFocus={() => {
          returnFocusRef.current = getDeepActiveElement();
        }}
        onCloseAutoFocus={(event) => {
          const target = returnFocusRef.current;
          returnFocusRef.current = null;
          if (!target?.isConnected) return;
          event.preventDefault();
          target.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {children}
        <DialogFooter>
          {footerStart && <div className="flex items-center gap-2 mr-auto">{footerStart}</div>}
          {footerButtons()}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
