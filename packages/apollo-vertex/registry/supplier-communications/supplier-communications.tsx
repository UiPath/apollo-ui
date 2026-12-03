"use client";

import { Suspense, useState } from "react";
import { useSupplierCommunicationsConfig } from "./context";
import type { StatusFilter } from "./conversation-filters";
import { ConversationDetail } from "./conversation-detail";
import type { SupplierConversation } from "./supplier-conversations";
import { SupplierCommunicationsView } from "./supplier-communications-view";
import { useAssignees } from "./use-assignees";
import {
  useRefreshSupplierConversations,
  useSupplierConversations,
} from "./use-supplier-conversations";

export interface SupplierCommunicationsProps {
  /** The conversation in the route, such as a `?conversation=` search param. */
  selectedConversationId?: string;
  /** Puts the conversation in the route. */
  onSelectConversation: (id: string) => void;
  /** Kept in the route, so it survives a visit to the settings. */
  assignedToMe?: boolean;
  /** Without it, or without `useAssignees` in the config, the inbox has no assigned-to-me toggle. */
  onAssignedToMeChange?: (assignedToMe: boolean) => void;
  /** Without it, the inbox has no settings button. */
  onOpenSettings?: () => void;
}

interface InboxProps extends SupplierCommunicationsProps {
  search: string;
  onSearchChange: (search: string) => void;
  status: StatusFilter;
  onStatusChange: (status: StatusFilter) => void;
}

interface LoadedInboxProps extends InboxProps {
  conversations: SupplierConversation[];
  isLoading: boolean;
}

function Inbox({
  assignedToMe = false,
  onAssignedToMeChange,
  isLoading,
  ...props
}: LoadedInboxProps) {
  const config = useSupplierCommunicationsConfig();
  const assignees = useAssignees();
  const refresh = useRefreshSupplierConversations();
  const canFilterByAssignee = config.useAssignees != null;

  return (
    <SupplierCommunicationsView
      {...props}
      isLoading={isLoading || (assignedToMe && assignees.isLoading)}
      assignedToMe={canFilterByAssignee && assignedToMe}
      {...(canFilterByAssignee ? { onAssignedToMeChange } : {})}
      currentUserAssigneeIds={assignees.currentUserAssigneeIds}
      onRefresh={async () => {
        await refresh();
        config.track?.("SupplierCommunications.Refreshed", {});
      }}
      managementClientUrl={config.managementClientUrl}
      renderDetail={(conversation) => (
        <ConversationDetail conversation={conversation} />
      )}
    />
  );
}

function LoadedInbox(props: InboxProps) {
  return (
    <Inbox
      {...props}
      conversations={useSupplierConversations()}
      isLoading={false}
    />
  );
}

/** The supplier communications dashboard: the inbox, the selected thread and its actions. */
export function SupplierCommunications(props: SupplierCommunicationsProps) {
  const { selectedConversationId, onSelectConversation } = props;
  const [search, setSearch] = useState("");
  // A link to a conversation shows every status, so a solved conversation is not hidden.
  const [status, setStatus] = useState<StatusFilter>(
    selectedConversationId ? "all" : "Open",
  );
  const [shownId, setShownId] = useState(selectedConversationId);
  const [pickedId, setPickedId] = useState<string>();
  if (selectedConversationId !== shownId) {
    setShownId(selectedConversationId);
    if (selectedConversationId && selectedConversationId !== pickedId) {
      setStatus("all");
    }
  }
  const inbox: InboxProps = {
    ...props,
    onSelectConversation: (id) => {
      setPickedId(id);
      onSelectConversation(id);
    },
    search,
    onSearchChange: setSearch,
    status,
    onStatusChange: setStatus,
  };

  return (
    <Suspense fallback={<Inbox {...inbox} conversations={[]} isLoading />}>
      <LoadedInbox {...inbox} />
    </Suspense>
  );
}
