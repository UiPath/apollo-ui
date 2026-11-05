import { createContext } from 'react';

/**
 * The body row height the enclosing `DecisionTable` lays its rows out at, for a cell that draws
 * differently in a short row. Unset outside a table, where a cell falls back to the host's default.
 */
export const RowHeightContext = createContext<number | undefined>(undefined);
