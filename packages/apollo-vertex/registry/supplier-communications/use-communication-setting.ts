"use client";

import { eq, useLiveSuspenseQuery } from "@tanstack/react-db";
import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";
import type { ParseKeys } from "react-i18next";
import { toast } from "sonner";
import type { z } from "zod";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { catchError } from "./catch-error";
import {
  COMMUNICATION_SETTING_DEFAULTS,
  type CommunicationSettingKey,
  type CommunicationSettings,
} from "./communication-settings";
import type { TrackSupplierCommunicationsEvent } from "./config";
import { useSupplierCommunicationsConfig } from "./context";
import { parseStoredJson } from "./stored-json";
import { useEntityRecords } from "./use-entity-records";
import { useSupplierCommunicationCollection } from "./use-supplier-communication-collection";

/** Anyone with update rights can write a Value, so it is validated and falls back to the default. */
export function useCommunicationSetting<K extends CommunicationSettingKey>(
  key: K,
  schema: z.ZodType<CommunicationSettings[K]>,
) {
  const settings = useSupplierCommunicationCollection("CommunicationSettings");
  const { data } = useLiveSuspenseQuery(
    (q) =>
      q
        .from({ setting: settings })
        .where(({ setting }) => eq(setting.Key, key))
        .select(({ setting }) => ({ Id: setting.Id, Value: setting.Value })),
    [settings, key],
  );
  const row = data.at(0);

  const value =
    parseStoredJson(row?.Value, schema) ?? COMMUNICATION_SETTING_DEFAULTS[key];

  return { recordId: row?.Id, value };
}

export interface SettingSaveOutcome {
  track: (track: TrackSupplierCommunicationsEvent) => void;
  saved: ParseKeys;
  failed: ParseKeys;
}

export function useSaveCommunicationSetting<K extends CommunicationSettingKey>(
  key: K,
  outcome: Readonly<SettingSaveOutcome>,
) {
  const { t } = useVertexTranslation();
  const { track } = useSupplierCommunicationsConfig();
  const settings = useSupplierCommunicationCollection("CommunicationSettings");
  const records = useEntityRecords("CommunicationSettings");
  const insertedId = useRef<string | null>(null);

  return useMutation({
    mutationFn: async ({
      recordId,
      value,
    }: {
      recordId?: string;
      value: CommunicationSettings[K];
    }) => {
      const Value = JSON.stringify(value);
      if (recordId) {
        await settings.update(recordId, (row) => {
          row.Value = Value;
        }).isPersisted.promise;
        return;
      }
      if (insertedId.current) {
        await records.update(insertedId.current, { Value });
      } else {
        // The deploy seeds every key, so a Key conflict on this insert is too rare to retry.
        const row = await records.insert({ Key: key, Value });
        insertedId.current = row.Id;
      }
      // Until the collection holds the new row, the next save updates it by the inserted id.
      await catchError(settings.utils.refetch());
    },
    onSuccess: () => {
      if (track) outcome.track(track);
      toast.success(t(outcome.saved));
    },
    onError: () => {
      toast.error(t(outcome.failed));
    },
  });
}
