import type { ComponentType } from "react";

/**
 * Apps augment this interface to type `Action.telemetryName` with their own names:
 *
 * ```ts
 * declare module "@uipath/apollo-vertex" {
 *   interface Register {
 *     telemetryName: "supplier_comms_reply" | "supplier_comms_mark_solved";
 *   }
 * }
 * ```
 */
// oxlint-disable-next-line typescript-eslint(no-empty-object-type) -- apps add members by module augmentation
export interface Register {}

export type TelemetryName = Register extends {
  telemetryName: infer Name extends string;
}
  ? Name
  : string;

/** Something the user can do, such as a button. How it renders is up to the component. */
export interface Action {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  disabledTooltip?: string;
  /** An icon component, e.g. one from `lucide-react`. */
  icon?: ComponentType<{ className?: string }>;
  variant?: "default" | "outline";
  /**
   * Rendered as `data-vs-track`, which goes to a cross-tenant telemetry sink. Use a static name,
   * never runtime data such as names, e-mails or ids.
   */
  telemetryName?: TelemetryName;
}
