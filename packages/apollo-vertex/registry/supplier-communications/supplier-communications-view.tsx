"use client";

import { ExternalLink, Settings } from "lucide-react";
import type { ReactNode } from "react";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { useVertexTranslation } from "@/lib/vertex-translation";
import {
  countByStatus,
  filterAssignedTo,
  filterByStatus,
  sameId,
  searchConversations,
  type StatusFilter,
} from "./conversation-filters";
import { ConversationList } from "./conversation-list";
import { IconButton } from "./icon-button";
import { RefreshButton } from "./refresh-button";
import type { SupplierConversation } from "./supplier-conversations";

export interface SupplierCommunicationsViewProps {
  conversations: SupplierConversation[];
  isLoading: boolean;
  /** The conversation to show. Without a match, the first one in the list shows. */
  selectedConversationId?: string;
  onSelectConversation: (id: string) => void;
  search: string;
  onSearchChange: (search: string) => void;
  status: StatusFilter;
  onStatusChange: (status: StatusFilter) => void;
  assignedToMe: boolean;
  /** Without it, the inbox has no assigned-to-me toggle. */
  onAssignedToMeChange?: (assignedToMe: boolean) => void;
  /** The ids that count as the signed-in user: their own and their teams'. */
  currentUserAssigneeIds: readonly string[];
  onRefresh: () => Promise<unknown>;
  /** Without it, the inbox has no settings button. */
  onOpenSettings?: () => void;
  /** Without it, the inbox has no link to the management client. */
  managementClientUrl?: string;
  renderDetail: (conversation: SupplierConversation | null) => ReactNode;
}

export function SupplierCommunicationsView({
  conversations,
  isLoading,
  selectedConversationId,
  onSelectConversation,
  search,
  onSearchChange,
  status,
  onStatusChange,
  assignedToMe,
  onAssignedToMeChange,
  currentUserAssigneeIds,
  onRefresh,
  onOpenSettings,
  managementClientUrl,
  renderDetail,
}: SupplierCommunicationsViewProps) {
  const { t } = useVertexTranslation();
  const filtered = searchConversations(
    assignedToMe
      ? filterAssignedTo(conversations, currentUserAssigneeIds)
      : conversations,
    search,
  );
  const visible = filterByStatus(filtered, status);
  const selected =
    visible.find((c) => sameId(c.id, selectedConversationId)) ??
    visible[0] ??
    null;

  return (
    <main className="flex h-full min-h-0 w-full overflow-hidden bg-background">
      <ResizablePanelGroup orientation="horizontal" className="min-w-0 flex-1">
        <ResizablePanel
          defaultSize="22rem"
          minSize="17rem"
          maxSize="34rem"
          groupResizeBehavior="preserve-pixel-size"
          className="h-full"
        >
          <ConversationList
            actions={
              <>
                <RefreshButton onRefresh={onRefresh} />
                {onOpenSettings && (
                  <IconButton
                    label={t("supplier_comms_settings")}
                    data-vs-track="supplier_comms_settings"
                    onClick={onOpenSettings}
                  >
                    <Settings className="size-4" />
                  </IconButton>
                )}
                {managementClientUrl && (
                  <IconButton
                    asChild
                    label={t("supplier_comms_management_client")}
                    data-vs-track="supplier_comms_management_client"
                  >
                    <a
                      href={managementClientUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="size-4" />
                    </a>
                  </IconButton>
                )}
              </>
            }
            conversations={visible}
            isLoading={isLoading}
            status={status}
            onStatusChange={onStatusChange}
            counts={countByStatus(filtered)}
            selectedId={selected?.id ?? null}
            onSelect={onSelectConversation}
            assignedToMe={assignedToMe}
            onAssignedToMeChange={onAssignedToMeChange}
            search={search}
            onSearchChange={onSearchChange}
          />
        </ResizablePanel>
        <ResizableHandle withHandle className="hover:bg-primary/40" />
        <ResizablePanel className="h-full">
          {renderDetail(selected)}
        </ResizablePanel>
      </ResizablePanelGroup>
    </main>
  );
}
