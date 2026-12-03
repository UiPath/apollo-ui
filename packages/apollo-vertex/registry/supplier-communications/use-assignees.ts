"use client";

import type { CommunicationAssignees } from "./config";
import { useSupplierCommunicationsConfig } from "./context";

const NO_ASSIGNEES: CommunicationAssignees = {
  members: [],
  currentUserAssigneeIds: [],
  isLoading: false,
};

const noAssignees = () => NO_ASSIGNEES;

/** The host's assignees; none when the host passes no `useAssignees`. */
export function useAssignees(): CommunicationAssignees {
  const { useAssignees: resolve = noAssignees } =
    useSupplierCommunicationsConfig();
  return resolve();
}
