"use client";

import { type ReactNode, type RefObject, useState } from "react";
import { AiMark } from "@/components/ui/ai-mark";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { sameCopies } from "./address-field";
import { ADDRESS_FIELDS_CLASS, copyRows, useCopiesField } from "./copy-fields";
import { Fields, SuggestionCard, SuggestionFooter } from "./detail-layout";
import { DisabledReason } from "./disabled-reason";
import type {
  ReplyCopies,
  ReplyDraft,
  ReplyStatus,
} from "./supplier-conversations";
import { UnsavedReplyDialog } from "./unsaved-reply-dialog";

interface ComposeCardProps {
  draft: string;
  copies: ReplyCopies;
  recipient: ReactNode;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  status: ReplyStatus;
  approveDisabledReason?: string | null;
  saveDisabledReason?: string | null;
  redraftDisabledReason?: string | null;
  onApprove?: (draft: ReplyDraft) => void;
  onSave?: (draft: ReplyDraft) => void;
  onRedraft?: () => void;
  /** An approved reply on its way. */
  sending: boolean;
  children?: ReactNode;
}

export function ComposeCard({
  draft,
  copies: savedCopies,
  recipient,
  textareaRef,
  status,
  approveDisabledReason = null,
  saveDisabledReason = null,
  redraftDisabledReason = null,
  onApprove,
  onSave,
  onRedraft,
  sending,
  children,
}: ComposeCardProps) {
  const { t } = useVertexTranslation();
  const title =
    status === "Sent"
      ? t("supplier_comms_sent_reply")
      : t("supplier_comms_drafted_reply");
  const [confirmingSend, setConfirmingSend] = useState(false);
  const copies = useCopiesField(savedCopies);
  const editable = status === "Draft";
  const body = () => textareaRef.current?.value ?? draft;
  const saved = { body: draft, ...savedCopies };
  const current = () => ({ body: body(), ...copies.copies });
  const saveReason = saveDisabledReason ?? copies.invalidReason;
  const approveReason = approveDisabledReason ?? copies.invalidReason;

  const approve = () => {
    const edited = current();
    if (edited.body === draft && sameCopies(edited, savedCopies)) {
      onApprove?.(saved);
      return;
    }
    setConfirmingSend(true);
  };

  // The reply can become blocked while the reviewer reads the dialog, e.g. when the conversation closes.
  const approveConfirmed = (reply: ReplyDraft) => {
    setConfirmingSend(false);
    if (approveReason == null) onApprove?.(reply);
  };

  const sendSavedVersion = () => {
    if (textareaRef.current) textareaRef.current.value = draft;
    copies.reset(savedCopies);
    approveConfirmed(saved);
  };

  const saveAndSend = () => {
    approveConfirmed(current());
  };

  return (
    <SuggestionCard title={title}>
      <div className="mt-4 flex flex-col gap-3">
        <Fields
          className={cn(editable && ADDRESS_FIELDS_CLASS)}
          rows={[
            [t("supplier_comms_to_label"), recipient],
            ...copyRows(copies, editable, t),
          ]}
        />
        <Textarea
          ref={textareaRef}
          defaultValue={draft}
          readOnly={!editable}
          aria-label={title}
          className="min-h-[12rem] bg-background text-sm leading-relaxed dark:bg-background"
        />
        {children}
      </div>

      <SuggestionFooter>
        {sending && (
          <p
            role="status"
            className="flex items-center gap-2 text-sm text-muted-foreground"
          >
            <Spinner aria-hidden role="presentation" className="size-3" />
            {t("supplier_comms_sending")}
          </p>
        )}
        {editable && (
          <div className="flex flex-wrap gap-2">
            <DisabledReason reason={redraftDisabledReason}>
              <Button
                variant="ai-outline"
                disabled={redraftDisabledReason != null}
                onClick={() => onRedraft?.()}
              >
                <AiMark className="size-3.5" variant="solid" />
                {t("supplier_comms_redraft")}
              </Button>
            </DisabledReason>
            <DisabledReason reason={saveReason}>
              <Button
                variant="outline"
                disabled={saveReason != null}
                onClick={() => onSave?.(current())}
              >
                {t("supplier_comms_save_edit")}
              </Button>
            </DisabledReason>
            <DisabledReason reason={approveReason}>
              <Button disabled={approveReason != null} onClick={approve}>
                {t("supplier_comms_approve_and_send")}
              </Button>
            </DisabledReason>
          </div>
        )}
      </SuggestionFooter>

      <UnsavedReplyDialog
        open={confirmingSend}
        onCancel={() => setConfirmingSend(false)}
        onSaveAndSend={saveAndSend}
        onSendSaved={sendSavedVersion}
      />
    </SuggestionCard>
  );
}

export function DraftingCard() {
  const { t } = useVertexTranslation();

  return (
    <SuggestionCard title={t("supplier_comms_drafted_reply")}>
      <p
        role="status"
        className="mt-4 flex items-center gap-3 text-sm text-muted-foreground"
      >
        <Spinner aria-hidden role="presentation" className="text-foreground" />
        {t("supplier_comms_preparing_draft")}
      </p>
    </SuggestionCard>
  );
}
