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

interface ActionItem {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  disabledTooltip?: string;
  /** An icon component, e.g. one from `lucide-react`. */
  icon?: ComponentType<{ className?: string }>;
  /**
   * Rendered as `data-vs-track`, which goes to a cross-tenant telemetry sink. Use a static name,
   * never runtime data such as names, e-mails or ids.
   */
  telemetryName?: TelemetryName;
}

/** Something the user can do, such as a button. How it renders is up to the component. */
export interface Action extends ActionItem {
  kind?: "button";
  variant?: "default" | "outline";
}

export type KebabActionItem = ActionItem;

/** An icon-only button that opens a menu of actions. */
export interface KebabAction {
  kind: "kebab";
  /** The accessible name of the menu button. Defaults to "More options". */
  label?: string;
  items: readonly KebabActionItem[];
  /** Rendered as `data-vs-track` on the menu button. See `Action.telemetryName`. */
  telemetryName?: TelemetryName;
}

export type HeaderAction = Action | KebabAction;
