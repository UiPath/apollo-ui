"use client";

import { createContext, type ReactNode, useContext, useMemo } from "react";
import type { SupplierCommunicationsConfig } from "./config";

interface SupplierCommunicationsContextValue {
  config: SupplierCommunicationsConfig;
}

const SupplierCommunicationsContext =
  createContext<SupplierCommunicationsContextValue | null>(null);

interface SupplierCommunicationsProviderProps {
  config?: SupplierCommunicationsConfig;
  children: ReactNode;
}

export function SupplierCommunicationsProvider({
  config,
  children,
}: SupplierCommunicationsProviderProps) {
  const value = useMemo(() => ({ config: config ?? {} }), [config]);
  return (
    <SupplierCommunicationsContext.Provider value={value}>
      {children}
    </SupplierCommunicationsContext.Provider>
  );
}

export function useSupplierCommunicationsContext(): SupplierCommunicationsContextValue {
  const ctx = useContext(SupplierCommunicationsContext);
  if (!ctx) {
    throw new Error(
      "useSupplierCommunicationsContext must be used within a SupplierCommunicationsProvider",
    );
  }
  return ctx;
}

export function useSupplierCommunicationsConfig(): SupplierCommunicationsConfig {
  return useSupplierCommunicationsContext().config;
}
