/**
 * Compact density (MST-15066). A host such as Studio Desktop sets `--apollo-*` size variables on
 * the document root. Canvas chrome reads them with its old size as the default, and a size never
 * grows. Things drawn on the canvas at zoom (nodes, edges, handles) do not read them. The node
 * toolbar is the exception: it is chrome, so it reads them, and it still scales with the zoom.
 *
 * Tailwind needs whole class names in the source, so the classes are written out where they are
 * used, in the same form: `min(<old>,var(--apollo-...,<old>))`.
 */

/** A CSS value for styled or inline styles: the old size, or the host variable when it is smaller. */
export const densityClamp = (oldValue: string, variable: `--apollo-${string}`): string =>
  `min(${oldValue}, var(${variable}, ${oldValue}))`;
