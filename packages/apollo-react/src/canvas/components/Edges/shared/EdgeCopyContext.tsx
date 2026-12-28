import { createContext, type ReactNode, useContext } from 'react';
import { EdgeCrossingsProvider } from './crossings/EdgeCrossingsContext';

const EdgeCopyContext = createContext<string | null>(null);

/**
 * Wraps a second drawing of edges that the canvas around it already draws, such as a callout.
 * The copy gets its own line jump registry and its own DOM ids, so mounting or closing it leaves
 * the canvas's edges as they are.
 */
export function EdgeCopyProvider({
  idPrefix,
  children,
}: {
  /** Unique per copy. */
  idPrefix: string;
  children: ReactNode;
}) {
  return (
    <EdgeCopyContext.Provider value={idPrefix}>
      <EdgeCrossingsProvider isolated>{children}</EdgeCrossingsProvider>
    </EdgeCopyContext.Provider>
  );
}

/** The DOM id for an edge's element: the edge id, prefixed inside an `EdgeCopyProvider`. */
export function useEdgeDomId(edgeId: string | undefined): string | undefined {
  const prefix = useContext(EdgeCopyContext);
  return prefix && edgeId ? `${prefix}-${edgeId}` : edgeId;
}
