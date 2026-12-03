import { type LucideIcon, Mail } from "lucide-react";

/** The Proteus flag that shows the dashboard. */
export const SUPPLIER_COMMUNICATIONS_FLAG = "SupplierCommunications.Enabled";

/** The shell entry of the dashboard, a `ShellNavItem`; the host's route renders `SupplierCommunications` at its path. */
export const supplierCommunicationsNavItem: {
  path: string;
  label: string;
  icon: LucideIcon;
} = {
  path: "/communications",
  label: "supplier_comms_nav",
  icon: Mail,
};
