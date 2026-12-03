"use client";

import { Fragment } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { VERTEX_NAMESPACE } from "@/lib/vertex-translation";
import { Trans } from "react-i18next";
import { HintText } from "./info-hint";
import type { FollowUp } from "./reply-metadata";

function WaitingOn({ followUp }: { followUp: FollowUp }) {
  const people = followUp.recipients.map((r) => r.name ?? r.email);
  if (people.length === 1 && people[0] === followUp.waiting_on) {
    return followUp.waiting_on;
  }
  return (
    <HintText
      text={followUp.waiting_on}
      track="supplier_comms_group_members"
      hint={
        <ul>
          {people.map((person) => (
            <li key={person}>{person}</li>
          ))}
        </ul>
      }
    />
  );
}

interface FollowUpRecipientsProps {
  followUps: readonly FollowUp[];
}

/** Who the follow-ups go to, by the person or group each invoice waits on; a group's members show on hover over its name. */
export function FollowUpRecipients({ followUps }: FollowUpRecipientsProps) {
  const unique = [...new Map(followUps.map((f) => [f.waiting_on, f])).values()];
  return unique.map((followUp, index) => (
    <Fragment key={followUp.waiting_on}>
      {index > 0 && ", "}
      <WaitingOn followUp={followUp} />
    </Fragment>
  ));
}

interface NotifyFollowUpProps {
  followUps: readonly FollowUp[];
  notify: boolean;
  onNotifyChange: (notify: boolean) => void;
  disabled?: boolean;
}

/** Mails the follow-ups when the reply is sent, unless the reviewer unticks it. */
export function NotifyFollowUp({
  followUps,
  notify,
  onNotifyChange,
  disabled = false,
}: NotifyFollowUpProps) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <Checkbox
        checked={notify}
        disabled={disabled}
        onCheckedChange={(value) => onNotifyChange(value === true)}
      />
      <span className="select-none">
        <Trans
          ns={VERTEX_NAMESPACE}
          i18nKey="supplier_comms_follow_up_notify"
          components={{
            recipients: <FollowUpRecipients followUps={followUps} />,
          }}
        />
      </span>
    </label>
  );
}
