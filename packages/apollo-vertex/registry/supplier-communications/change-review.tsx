"use client";

import { cn } from "@/lib/utils";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { MEASURE } from "./detail-layout";
import type {
  SupplierChange,
  SupplierChangeField,
} from "./supplier-conversations";

const NOTE = cn("mt-4 text-sm leading-relaxed", MEASURE);

interface Choice {
  chosen: string | undefined;
  /** Null once the request can no longer be decided. */
  onChoose: ((value: string) => void) | null;
}

interface ReplacedChoiceProps extends Choice {
  field: SupplierChangeField;
}

/** The value on file that the proposal replaces, when the field holds several. */
function ReplacedChoice({ field, chosen, onChoose }: ReplacedChoiceProps) {
  const { t } = useVertexTranslation();

  return (
    <fieldset className="col-span-2 mt-1 space-y-1">
      <legend className="text-muted-foreground">
        {t("supplier_comms_change_replaces")}
      </legend>
      {field.candidates.map((candidate) => (
        <label key={candidate.value} className="flex items-center gap-2">
          <input
            type="radio"
            name={`replaced-${field.itemId}`}
            checked={chosen === candidate.value}
            disabled={onChoose == null}
            onChange={() => onChoose?.(candidate.value)}
          />
          <span className="break-words">{candidate.label}</span>
        </label>
      ))}
    </fieldset>
  );
}

interface ChangeFieldsProps extends Choice {
  fields: readonly SupplierChangeField[];
}

function ChangeFields({ fields, chosen, onChoose }: ChangeFieldsProps) {
  const { t } = useVertexTranslation();

  return (
    <dl className="space-y-4">
      {fields.map((field) => (
        <div key={field.label}>
          <dt className="text-sm font-medium text-foreground">{field.label}</dt>
          <dd className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            <span className="text-muted-foreground">
              {t("supplier_comms_change_current")}
            </span>
            <span className="break-words text-muted-foreground">
              {field.current || t("supplier_comms_change_none_on_file")}
            </span>
            <span className="text-muted-foreground">
              {t("supplier_comms_change_proposed")}
            </span>
            <span className="break-words font-medium text-foreground">
              {field.proposed}
            </span>
            {field.candidates.length > 0 && (
              <ReplacedChoice
                field={field}
                chosen={chosen}
                onChoose={onChoose}
              />
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

interface ChangeReviewProps extends Choice {
  change: SupplierChange | undefined;
}

/** What approving would write, and anything the reviewer must know before deciding. */
export function ChangeReview({ change, chosen, onChoose }: ChangeReviewProps) {
  const { t } = useVertexTranslation();
  const pending = change?.status === "PendingReview";

  return (
    <>
      {change && change.fields.length > 0 && (
        <ChangeFields
          fields={change.fields}
          chosen={chosen}
          onChoose={onChoose}
        />
      )}
      {pending && change.fields.length === 0 && (
        <p className={cn(NOTE, "text-muted-foreground")}>
          {t("supplier_comms_change_recording")}
        </p>
      )}
      {pending && change.unreadable && (
        <p className={cn(NOTE, "text-destructive")}>
          {t("supplier_comms_change_unreadable_note")}
        </p>
      )}
      {change?.resolutionNote && (
        <p className={cn(NOTE, "text-foreground")}>{change.resolutionNote}</p>
      )}
    </>
  );
}
