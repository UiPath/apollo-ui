"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useVertexTranslation } from "@/lib/vertex-translation";
import type { CommunicationAssignee } from "./config";
import { sameId } from "./conversation-filters";
import { Fields } from "./detail-layout";
import { useAssignees } from "./use-assignees";
import { initialsOf } from "./initials";

function MemberItem({ member }: { member: CommunicationAssignee }) {
  return (
    <li className="flex items-center gap-1.5" title={member.email}>
      <Avatar className="size-5 shrink-0">
        <AvatarFallback className="bg-muted text-[9px] font-medium">
          {initialsOf(member.name)}
        </AvatarFallback>
      </Avatar>
      <span className="text-foreground">{member.name}</span>
    </li>
  );
}

function uniqueMembers(
  members: ReadonlyArray<CommunicationAssignee | undefined>,
): CommunicationAssignee[] {
  return [
    ...new Map(
      members.filter((m) => m != null).map((m) => [m.id.toLowerCase(), m]),
    ).values(),
  ];
}

interface ConversationParticipantsProps {
  emails: readonly string[];
  assigneeIds: readonly string[];
}

/** The assignees and everyone on the thread, once each: known people by name, the rest by e-mail. */
export function ConversationParticipants({
  emails,
  assigneeIds,
}: ConversationParticipantsProps) {
  const { t } = useVertexTranslation();
  const { members: known } = useAssignees();
  const byEmail = (email: string) => known.find((m) => sameId(m.email, email));

  const members = uniqueMembers([
    ...assigneeIds.map((id) => known.find((m) => sameId(m.id, id))),
    ...emails.map((email) => byEmail(email)),
  ]);
  const unknownEmails = emails.filter((email) => byEmail(email) == null);
  if (members.length === 0 && unknownEmails.length === 0) return null;

  const label = t("supplier_comms_participants");
  return (
    <Fields
      rows={[
        [
          label,
          <ul
            key="participants"
            aria-label={label}
            className="flex flex-wrap items-center gap-x-3 gap-y-1"
          >
            {members.map((member) => (
              <MemberItem key={member.id} member={member} />
            ))}
            {unknownEmails.map((email) => (
              <li key={email} className="text-muted-foreground">
                {email}
              </li>
            ))}
          </ul>,
        ],
      ]}
      className="mt-4"
    />
  );
}
