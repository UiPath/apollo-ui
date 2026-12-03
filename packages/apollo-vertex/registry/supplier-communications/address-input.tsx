"use client";

import { X } from "lucide-react";
import type { KeyboardEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useVertexTranslation } from "@/lib/vertex-translation";
import {
  type AddressField,
  commitDraft,
  isEmailAddress,
  typeIntoField,
} from "./address-field";

interface AddressChipProps {
  address: string;
  onRemove?: () => void;
}

function AddressChip({ address, onRemove }: AddressChipProps) {
  const { t } = useVertexTranslation();
  const valid = isEmailAddress(address);

  return (
    <Badge
      variant="secondary"
      status={valid ? null : "error"}
      aria-invalid={!valid}
      className={cn("max-w-full gap-1", onRemove && "pr-1")}
    >
      <span className="truncate">{address}</span>
      {onRemove && (
        <button
          type="button"
          aria-label={t("supplier_comms_remove_address")}
          onClick={onRemove}
          className="rounded-full p-0.5 hover:bg-foreground/20"
        >
          <X className="size-3" />
        </button>
      )}
    </Badge>
  );
}

interface AddressInputProps {
  label: string;
  value: AddressField;
  /** Without it, the input is read-only. */
  onChange?: (next: AddressField) => void;
}

/** The addresses of one field as chips. */
export function AddressInput({ label, value, onChange }: AddressInputProps) {
  const { t } = useVertexTranslation();

  if (onChange == null) {
    return (
      <ul aria-label={label} className="flex flex-wrap gap-1">
        {value.addresses.map((address) => (
          <li key={address} className="max-w-full">
            <AddressChip address={address} />
          </li>
        ))}
      </ul>
    );
  }

  const remove = (address: string) => {
    onChange({
      ...value,
      addresses: value.addresses.filter((a) => a !== address),
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onChange(commitDraft(value));
      return;
    }
    if (event.key === "Backspace" && value.draft === "") {
      onChange({ ...value, addresses: value.addresses.slice(0, -1) });
    }
  };

  const draftInvalid =
    value.draft.trim() !== "" && !isEmailAddress(value.draft.trim());

  return (
    <div className="flex min-h-9 w-full min-w-0 flex-wrap items-center gap-1 rounded-lg border border-input bg-background px-2 py-1 text-sm transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 dark:bg-input/30">
      {value.addresses.map((address) => (
        <AddressChip
          key={address}
          address={address}
          onRemove={() => remove(address)}
        />
      ))}
      <input
        aria-label={label}
        aria-invalid={draftInvalid}
        value={value.draft}
        placeholder={
          value.addresses.length === 0
            ? t("supplier_comms_copies_placeholder")
            : ""
        }
        onChange={(event) => onChange(typeIntoField(value, event.target.value))}
        onKeyDown={onKeyDown}
        onBlur={() => onChange(commitDraft(value))}
        className="h-6 min-w-32 flex-1 bg-transparent px-1 outline-none placeholder:text-muted-foreground aria-invalid:text-destructive"
      />
    </div>
  );
}
