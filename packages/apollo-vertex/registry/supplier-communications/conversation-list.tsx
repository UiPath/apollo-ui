"use client";

import { CircleCheck, SearchIcon, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import {
  Inbox,
  InboxActions,
  InboxContent,
  InboxEmpty,
  InboxGroup,
  InboxHeader,
  InboxItem,
  InboxItemFooter,
  InboxItemHeader,
  InboxItemPreview,
  InboxItemSubject,
  InboxItemTime,
  InboxItemTitle,
  InboxTitle,
  InboxToolbar,
} from "@/components/ui/inbox";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { groupByDay } from "@/lib/relative-time";
import { cn } from "@/lib/utils";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { isStatusFilter, type StatusFilter } from "./conversation-filters";
import { ExceptionIcon } from "./exception-icon";
import { IconButton } from "./icon-button";
import {
  EXCEPTION_LABEL_KEYS,
  EXCEPTION_TONE,
  type ExceptionTone,
  STATUS_LABEL_KEYS,
} from "./status-tone";
import type { SupplierConversation } from "./supplier-conversations";

function earlierExceptionTone(
  c: SupplierConversation,
): ExceptionTone | undefined {
  const tones = c.messages.flatMap((m) =>
    m.id !== c.messageId && m.turn?.exception
      ? [EXCEPTION_TONE[m.turn.exception]]
      : [],
  );
  return tones.includes("error") ? "error" : tones[0];
}

interface ConversationRowProps {
  conversation: SupplierConversation;
  selected: boolean;
  onSelect: (id: string) => void;
}

function ConversationRow({
  conversation: c,
  selected,
  onSelect,
}: ConversationRowProps) {
  const { t } = useVertexTranslation();
  const needsAction = c.status === "Open";
  const earlierTone = earlierExceptionTone(c);

  return (
    <InboxItem
      selected={selected}
      onClick={() => onSelect(c.id)}
      indicator={
        <>
          {needsAction ? (
            <span
              className="mt-0.5 size-1.5 rounded-full bg-primary"
              aria-hidden
            />
          ) : (
            <CircleCheck className="text-muted-foreground" aria-hidden />
          )}
          <span className="sr-only">{t(STATUS_LABEL_KEYS[c.status])}</span>
        </>
      }
    >
      <InboxItemHeader className="items-center">
        <InboxItemTitle className={cn(needsAction && "font-semibold")}>
          {c.supplier}
        </InboxItemTitle>
        <span className="flex shrink-0 items-center gap-1.5">
          {earlierTone && (
            <ExceptionIcon
              tone={earlierTone}
              label={t("supplier_comms_thread_has_exceptions")}
            />
          )}
          <InboxItemTime value={c.receivedAt} />
        </span>
      </InboxItemHeader>
      <InboxItemSubject>{c.subject}</InboxItemSubject>
      <InboxItemPreview>{c.message ?? ""}</InboxItemPreview>
      {c.exception && (
        <InboxItemFooter>
          <ExceptionIcon tone={EXCEPTION_TONE[c.exception]} />
          <span className="min-w-0 truncate">
            {t(EXCEPTION_LABEL_KEYS[c.exception])}
          </span>
        </InboxItemFooter>
      )}
    </InboxItem>
  );
}

const STATUS_TABS = [
  ["all", "all"],
  ["Open", STATUS_LABEL_KEYS.Open],
  ["Closed", STATUS_LABEL_KEYS.Closed],
] as const;

export interface ConversationListProps {
  /** More buttons in the header, after the assigned-to-me toggle. */
  actions?: ReactNode;
  conversations: SupplierConversation[];
  isLoading: boolean;
  status: StatusFilter;
  onStatusChange: (status: StatusFilter) => void;
  counts: Record<StatusFilter, number>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  assignedToMe: boolean;
  /** Without it, the list has no assigned-to-me toggle. */
  onAssignedToMeChange?: (assignedToMe: boolean) => void;
  search: string;
  onSearchChange: (search: string) => void;
}

export function ConversationList({
  actions,
  conversations,
  isLoading,
  status,
  onStatusChange,
  counts,
  selectedId,
  onSelect,
  assignedToMe,
  onAssignedToMeChange,
  search,
  onSearchChange,
}: ConversationListProps) {
  const { t } = useVertexTranslation();
  const groups = groupByDay(conversations, (c) => c.receivedAt);

  return (
    <Inbox>
      <InboxHeader className="pt-8">
        <InboxTitle>{t("supplier_comms_inbox")}</InboxTitle>
        <InboxActions>
          {onAssignedToMeChange && (
            <IconButton
              label={t("supplier_comms_assigned_to_me")}
              aria-pressed={assignedToMe}
              onClick={() => onAssignedToMeChange(!assignedToMe)}
              data-vs-track="supplier_comms_assigned_to_me"
              className={cn(assignedToMe && "bg-accent text-foreground")}
            >
              <UserRound className="size-4" />
            </IconButton>
          )}
          {actions}
        </InboxActions>
      </InboxHeader>
      <InboxToolbar className="space-y-3">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={t("supplier_comms_search")}
            placeholder={t("supplier_comms_search")}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>
        <Tabs
          value={status}
          onValueChange={(v) => {
            if (isStatusFilter(v)) onStatusChange(v);
          }}
          className="gap-0"
        >
          <TabsList className="w-full">
            {STATUS_TABS.map(([value, labelKey]) => (
              <TabsTrigger key={value} value={value} className="text-sm">
                {t(labelKey)}
                <span className="tabular-nums opacity-70">{counts[value]}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </InboxToolbar>
      <InboxContent>
        {groups.length === 0 ? (
          <InboxEmpty>
            {isLoading
              ? t("supplier_comms_loading")
              : t("supplier_comms_no_conversations")}
          </InboxEmpty>
        ) : (
          groups.map(({ group, items }) => (
            <InboxGroup key={group} group={group}>
              {items.map((c) => (
                <ConversationRow
                  key={c.id}
                  conversation={c}
                  selected={c.id === selectedId}
                  onSelect={onSelect}
                />
              ))}
            </InboxGroup>
          ))
        )}
      </InboxContent>
    </Inbox>
  );
}
