"use client";

import { useLiveSuspenseQuery } from "@tanstack/react-db";
import { z } from "zod";
import { useVertexTranslation } from "@/lib/vertex-translation";
import type {
  ChangeRequestItemRow,
  ChangeRequestRow,
  ChangeRequestWithItems,
} from "./change-request-mapping";
import { useSupplierCommunicationsConfig } from "./context";
import {
  type MessageRow,
  messageTime,
  toSupplierConversation,
} from "./conversation-mapping";
import { useCommunicationSetting } from "./use-communication-setting";
import { useSupplierCommunicationCollection } from "./use-supplier-communication-collection";

export function useSupplierConversations() {
  const { t } = useVertexTranslation();
  const { recordUrl } = useSupplierCommunicationsConfig();
  const { value: mailbox } = useCommunicationSetting("Mailbox", z.string());
  const conversationsCollection = useSupplierCommunicationCollection(
    "CommunicationConversations",
  );
  const messagesCollection = useSupplierCommunicationCollection(
    "CommunicationMessages",
  );
  const changeRequestsCollection = useSupplierCommunicationCollection(
    "CommunicationChangeRequests",
  );
  const changeRequestItemsCollection = useSupplierCommunicationCollection(
    "CommunicationChangeRequestItems",
  );

  const conversations = useLiveSuspenseQuery(
    (q) =>
      q
        .from({ conversation: conversationsCollection })
        .orderBy(({ conversation }) => conversation.LastReceived, "desc"),
    [conversationsCollection],
  );
  const messages = useLiveSuspenseQuery(
    (q) => q.from({ message: messagesCollection }),
    [messagesCollection],
  );
  const changeRequests = useLiveSuspenseQuery(
    (q) => q.from({ request: changeRequestsCollection }),
    [changeRequestsCollection],
  );
  const changeRequestItems = useLiveSuspenseQuery(
    (q) => q.from({ item: changeRequestItemsCollection }),
    [changeRequestItemsCollection],
  );

  const itemsByRequest = Map.groupBy(
    changeRequestItems.data,
    (i: ChangeRequestItemRow) => i.RefChangeRequests,
  );
  const byMessage = Map.groupBy(
    changeRequests.data.map(
      (request: ChangeRequestRow): ChangeRequestWithItems => ({
        request,
        items: itemsByRequest.get(request.Id) ?? [],
      }),
    ),
    ({ request }) => request.RefMessages,
  );
  const byConversation = Map.groupBy(
    messages.data.toSorted(
      (a: MessageRow, b: MessageRow) => messageTime(a) - messageTime(b),
    ),
    (m: MessageRow) => m.RefConversations ?? "",
  );

  return conversations.data.flatMap((row) => {
    const conversationMessages = byConversation.get(row.Id) ?? [];
    const c = toSupplierConversation(
      row,
      conversationMessages,
      t,
      conversationMessages.flatMap((m) => byMessage.get(m.Id) ?? []),
      mailbox,
      recordUrl,
    );
    return c == null ? [] : [c];
  });
}

export function useRefreshSupplierConversations() {
  const collections = [
    useSupplierCommunicationCollection("CommunicationConversations"),
    useSupplierCommunicationCollection("CommunicationMessages"),
    useSupplierCommunicationCollection("CommunicationChangeRequests"),
    useSupplierCommunicationCollection("CommunicationChangeRequestItems"),
  ];

  return () =>
    Promise.all(collections.map((collection) => collection.utils.refetch()));
}
