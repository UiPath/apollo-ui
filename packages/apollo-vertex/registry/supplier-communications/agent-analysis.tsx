"use client";

import { ExternalLink, Link2 } from "lucide-react";
import { Fragment, type ReactNode, Suspense } from "react";
import { Trans } from "react-i18next";
import { AiMark } from "@/components/ui/ai-mark";
import { cn } from "@/lib/utils";
import {
  useVertexTranslation,
  VERTEX_NAMESPACE,
} from "@/lib/vertex-translation";
import type { CommunicationCaseFact, CommunicationFoundRecord } from "./config";
import { Fields, MarginNote } from "./detail-layout";
import { HintText, InfoHint } from "./info-hint";
import { FollowUpRecipients } from "./internal-follow-up";
import { FOLLOW_UP_KIND_KEYS } from "./status-tone";
import {
  type ConversationTurn,
  WORKFLOW_LABEL_KEYS,
} from "./supplier-conversations";
import { useCaseFacts, useLinkedRecords } from "./use-found-records";

function CaseFacts({ facts }: { facts: readonly CommunicationCaseFact[] }) {
  return (
    <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3 gap-y-0.5">
      {facts.map((fact) => (
        <Fragment key={fact.label}>
          <dt className="opacity-70">{fact.label}</dt>
          <dd>{fact.value}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

/** The record, its quick facts on hover over it when it has any. */
function RecordValue({ record }: { record: CommunicationFoundRecord }) {
  const facts =
    record.facts != null && record.facts.length > 0 ? (
      <CaseFacts facts={record.facts} />
    ) : null;
  if (record.href != null) {
    const link = (
      <a
        href={record.href}
        target="_blank"
        rel="noopener noreferrer"
        data-vs-track="supplier_comms_open_in_source_system"
        className={cn(
          "inline-flex items-center gap-1 hover:text-primary",
          facts == null && "underline underline-offset-2",
        )}
      >
        {record.value}
        <ExternalLink className="size-3 shrink-0 opacity-70" aria-hidden />
      </a>
    );
    return facts ? <InfoHint hint={facts}>{link}</InfoHint> : link;
  }
  if (facts) {
    return (
      <HintText
        text={record.value}
        hint={facts}
        track="supplier_comms_case_facts"
      />
    );
  }
  return (
    <>
      {record.value}
      {record.note && (
        <span className="text-muted-foreground">
          {" · "}
          {record.note}
        </span>
      )}
    </>
  );
}

interface AnalysisFieldsProps {
  conversation: ConversationTurn;
  records: readonly CommunicationFoundRecord[];
}

function AnalysisFields({ conversation: c, records }: AnalysisFieldsProps) {
  const { t } = useVertexTranslation();

  return (
    <Fields
      rows={[
        [t("supplier_comms_classified_as"), t(WORKFLOW_LABEL_KEYS[c.wf])],
        ...(c.request
          ? [[t("supplier_comms_analysis_asked"), c.request] as const]
          : []),
        ...(c.reply?.followUps ?? []).map(
          (followUp) =>
            [
              t("supplier_comms_waiting_on"),
              <Trans
                key={followUp.invoice_number}
                ns={VERTEX_NAMESPACE}
                i18nKey="supplier_comms_waiting_on_value"
                values={{ kind: t(FOLLOW_UP_KIND_KEYS[followUp.kind]) }}
                components={{
                  recipients: <FollowUpRecipients followUps={[followUp]} />,
                }}
              />,
              `waiting:${followUp.kind}:${followUp.invoice_number}`,
            ] as const,
        ),
        ...records.map((record) => {
          const key = `${record.label}:${record.value}`;
          return [
            record.label,
            <RecordValue key={key} record={record} />,
            key,
          ] as const;
        }),
      ]}
    />
  );
}

function FactFields({ conversation, records }: AnalysisFieldsProps) {
  return (
    <AnalysisFields
      conversation={conversation}
      records={useCaseFacts(records)}
    />
  );
}

function LinkedFields({ conversation, records }: AnalysisFieldsProps) {
  const linked = useLinkedRecords(records);
  const fields = (
    <AnalysisFields conversation={conversation} records={linked} />
  );
  if (!linked.some((r) => r.id != null)) return fields;
  return (
    <Suspense fallback={fields}>
      <FactFields conversation={conversation} records={linked} />
    </Suspense>
  );
}

// The host's resolvers may suspend, so the records show as found until they resolve.
function FoundFields({ conversation }: { conversation: ConversationTurn }) {
  const records = conversation.sor ?? [];
  const fields = (
    <AnalysisFields conversation={conversation} records={records} />
  );
  if (records.length === 0) return fields;
  return (
    <Suspense fallback={fields}>
      <LinkedFields conversation={conversation} records={records} />
    </Suspense>
  );
}

interface AgentAnalysisProps {
  conversation: ConversationTurn;
  /** The suggestion the analysis led to. */
  children?: ReactNode;
}

/** Everything the agent concluded about the message. */
export function AgentAnalysis({
  conversation: c,
  children,
}: AgentAnalysisProps) {
  const { t } = useVertexTranslation();
  // The exception notice already explains the flag.
  const flag = c.exception ? null : c.flag;

  return (
    <section className="py-6">
      <h3 className="flex items-center gap-1 text-lg font-semibold leading-tight tracking-tight text-foreground">
        <AiMark size={14} variant="gradient" className="shrink-0" />
        {t("supplier_comms_agent_analysis")}
      </h3>

      <div className="mt-4 flex flex-col gap-4">
        <FoundFields conversation={c} />
        {flag && <MarginNote>{flag}</MarginNote>}
        {c.source && (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Link2 className="size-3 shrink-0" aria-hidden />
            {t("supplier_comms_source", { source: c.source })}
          </p>
        )}
      </div>
      {children && <div className="pt-8">{children}</div>}
    </section>
  );
}
