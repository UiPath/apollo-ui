"use client";

import type { ReactNode } from "react";
import { ForwardToProcurement } from "./forward-to-procurement";
import { RecheckSupplier } from "./recheck-supplier";
import { SupplierChoice } from "./supplier-choice";
import type {
  ConversationException,
  ConversationTurn,
} from "./supplier-conversations";
import { VerifySender } from "./verify-sender";

type ExceptionAction = (c: ConversationTurn) => ReactNode;

/** Reconciliation actions an exception offers inside its notice. */
export const EXCEPTION_ACTIONS: Partial<
  Record<ConversationException, ExceptionAction>
> = {
  SupplierAmbiguous: (c) =>
    c.supplierChoice && (
      <SupplierChoice
        conversationId={c.id}
        messageId={c.messageId}
        choice={c.supplierChoice}
        {...(c.reply?.status === "Draft" ? { draftId: c.reply.id } : {})}
      />
    ),
  SupplierNotFound: (c) => (
    <div className="flex flex-wrap gap-2">
      {c.forwarded !== true && (
        <ForwardToProcurement
          conversationId={c.id}
          messageId={c.messageId}
          subject={c.subject}
        />
      )}
      <RecheckSupplier
        conversationId={c.id}
        messageId={c.messageId}
        checking={c.supplierRechecking === true}
      />
    </div>
  ),
  SenderNotVerified: (c) => (
    <VerifySender
      conversationId={c.id}
      messageId={c.messageId}
      supplier={c.supplier}
      sender={c.sender}
    />
  ),
};
