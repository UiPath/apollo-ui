/**
 * PostCSS plugin: confine Tailwind's Preflight reset to the DOM a consumer renders.
 *
 * A micro-frontend's CSS lands in its host's document. Preflight is written for a page you own:
 * left global it restyles the host's markup, and its `[hidden] { display: none !important }` beats
 * the host's own unlayered `display` rules. This plugin rewrites the Preflight rules, and the bare `*`
 * resets apollo-wind adds to `@layer base`, so they match only inside the consumer's own root
 * elements.
 *
 * Each selector `X` becomes `X:where(R1, …, Rn)` for the roots themselves, plus one
 * `:where(Ri) X` per root for their descendants. `:where()` keeps Preflight at zero specificity, as
 * upstream. The shape matters for style recalc cost in the host, which pays for these rules on every
 * element of its own document:
 *
 * - `X:where(R1, …, Rn, R1 *, …, Rn *)` makes Chrome walk every element's ancestor chain once per
 *   root for every universal Preflight rule (100+ ms style recalcs in Studio Web, MST-17369).
 * - `@scope (R1, …, Rn) { X }` is cheap in Chrome, but WebKit resolves the scope for every element
 *   and rule: styling 800 new elements in Studio Web took 38 ms in Safari, against 4 ms with these
 *   rules removed.
 * - One plain descendant selector per root lets both engines reject a rule from the ancestor
 *   filter: 4 ms in Safari and 6 ms in Chrome for the same 800 elements. Do not merge the roots
 *   into one `:where(R1, …, Rn) X`: a selector list in the ancestor compound defeats Chrome's filter.
 *
 * Runs after Tailwind. Preflight is found by shape, not source file: Tailwind's production optimise
 * pass re-parses its output, so every rule reports the entry file as its source. The run starts at
 * the `::backdrop` box-sizing rule and ends at `[hidden]:where(:not([hidden=until-found]))`; if a
 * Tailwind update moves the end, the plugin throws rather than scope the rest of the base layer. If
 * the start moves, nothing is scoped: the test against real Tailwind output in `src/styles` is what
 * catches that, so keep it when bumping Tailwind.
 *
 * Two cascade details for consumers:
 *
 * - The rewritten rules have zero specificity and no scoping proximity, so source order decides
 *   between them and another zero-specificity rule in `@layer base`, as with upstream Preflight.
 *   The `@scope` form this replaced won such a tie whatever the order. Micro-frontends that share
 *   a document load their CSS in no fixed order, so do not rely on that order: override Preflight
 *   from an unlayered rule or with higher specificity.
 * - The output grows with the number of roots: one descendant selector per root for every Preflight
 *   selector. With 12 roots that is about 90 KB before compression and about 6 KB after it.
 *
 * Usage, in a consumer's postcss config:
 *
 *   import apolloWind from '@uipath/apollo-wind/postcss';
 *   import scopePreflight from '@uipath/apollo-wind/postcss-scope-preflight';
 *   export default { plugins: [...apolloWind.plugins, scopePreflight({ roots: ['my-canvas', '[data-my-portal]'] })] };
 *
 * Anything the consumer portals onto `document.body` must carry one of the roots, or it renders
 * without Preflight. apollo-wind stamps `data-slot` on its components, including what it portals, so
 * `[data-slot]` is a sensible root for apollo-wind consumers.
 */

/**
 * @typedef {object} ScopePreflightOptions
 * @property {string[]} roots
 *   Selectors for the elements that own the consumer's DOM: web-component tags, portal markers,
 *   `[data-slot]`. Preflight applies to these elements and their descendants.
 * @property {string | false} [documentRoot]
 *   Preflight's `html, :host` rule sets the page font from `--font-sans`, a `:root` variable every
 *   consumer in a shared document redefines. By default the font declarations stay on the outermost
 *   root. Pass the selector of the element the consumer renders when it owns the whole document to
 *   apply them there only, so embedded roots inherit the host's font; pass `false` to drop them.
 */

/** Preflight's first rule: the `*, ::before, ::after, ::backdrop` box-sizing reset. */
const isPreflightStart = (/** @type {import('postcss').Rule} */ rule) =>
  rule.selectors.some((s) => s.trim() === '::backdrop') &&
  rule.some((d) => d.type === 'decl' && d.prop === 'box-sizing');

/** Preflight's last rule. */
const isPreflightEnd = (/** @type {import('postcss').Rule} */ rule) =>
  /^\[hidden\]:where\(:not\(\[hidden=["']?until-found["']?\]\)\)$/.test(rule.selector.trim());

/** @param {string} selector */
const isDocumentRoot = (selector) => selector === 'html' || selector === ':host';

/** The inherited typography `html, :host` sets; on an embedded root these follow the host instead. */
const DOCUMENT_FONT_PROPS = new Set([
  'font-family',
  'font-feature-settings',
  'font-variation-settings',
]);

// Tailwind's production pass prints `::before`/`::after` in their single-colon form; a pseudo-class
// after one is invalid, and the minifier empties it to `:where()`.
const LEGACY_PSEUDO_ELEMENT = /^:(before|after|first-line|first-letter)(?![\w-])/;

/**
 * Inserts `scope` into the subject (last compound) of a selector, ahead of any pseudo-element.
 * @param {string} selector
 * @param {string} [scope] Defaults to `:where(:scope)`, for use inside an `@scope` block.
 */
export function scopeSelector(selector, scope = ':where(:scope)') {
  const s = selector.trim();
  let depth = 0;
  let subjectStart = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (depth === 0 && (c === ' ' || c === '>' || c === '+' || c === '~'))
      subjectStart = i + 1;
  }
  depth = 0;
  for (let i = subjectStart; i < s.length; i++) {
    const c = s[i];
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (
      depth === 0 &&
      c === ':' &&
      (s[i + 1] === ':' || LEGACY_PSEUDO_ELEMENT.test(s.slice(i)))
    )
      return `${s.slice(0, i)}${scope}${s.slice(i)}`;
  }
  return `${s}${scope}`;
}

/**
 * @param {ScopePreflightOptions} options
 * @returns {import('postcss').Plugin}
 */
const scopePreflight = (options) => {
  const roots = options?.roots?.map((r) => r.trim()).filter(Boolean) ?? [];
  if (roots.length === 0)
    throw new Error('scope-preflight: `roots` must list at least one selector');
  const { documentRoot } = options;

  const ROOTS = roots.join(', ');
  // The outermost root only: `html, :host` sets inherited typography, and on every nested root it
  // would override what the component's parent chose. Flat lists, no `:is()`: minifiers lower `:is()`
  // into `:-webkit-any()`/`:-moz-any()` copies.
  const SCOPE_TOP = `:where(${ROOTS}):where(:not(${roots.map((r) => `${r} *`).join(', ')}))`;

  const IN_ROOTS = `:where(${ROOTS})`;

  /**
   * Rewrites one rule: a copy for the roots themselves, then one descendant copy per root.
   * @param {import('postcss').Rule} rule
   */
  const scopeRule = (rule) => {
    const selectors = rule.selectors.map((s) => s.trim());
    rule.selectors = [
      ...selectors.map((s) => scopeSelector(s, IN_ROOTS)),
      ...roots.flatMap((r) => selectors.map((s) => `:where(${r}) ${s}`)),
    ];
  };

  /**
   * `html, :host` becomes a rule on the outermost root. Its font declarations move
   * to `documentRoot`, or are dropped, when the consumer asked for that.
   * @param {import('postcss').Rule} rule
   * @param {import('postcss').Helpers} helpers
   */
  const scopeDocumentRule = (rule, { Rule }) => {
    if (documentRoot !== undefined) {
      const fontDecls = rule.nodes.filter(
        (n) => n.type === 'decl' && DOCUMENT_FONT_PROPS.has(n.prop)
      );
      for (const decl of fontDecls) decl.remove();
      if (documentRoot && fontDecls.length) {
        rule.after(
          new Rule({ selector: `:where(${documentRoot})`, nodes: fontDecls.map((d) => d.clone()) })
        );
      }
    }
    rule.selector = SCOPE_TOP;
    if (rule.nodes.length === 0) rule.remove();
  };

  return {
    postcssPlugin: 'scope-preflight',
    OnceExit(root, helpers) {
      root.walkAtRules('layer', (layer) => {
        if (layer.params !== 'base') return;
        // Collect the nodes to scope first, so the walk is not disturbed by the rewrite.
        /** @type {import('postcss').ChildNode[]} */
        const toScope = [];
        let inPreflight = false;
        for (const node of layer.nodes ?? []) {
          if (node.type === 'atrule') {
            if (inPreflight) toScope.push(node);
            continue;
          }
          if (node.type !== 'rule') continue;
          if (isPreflightStart(node)) inPreflight = true;
          if (inPreflight) {
            toScope.push(node);
            if (isPreflightEnd(node)) inPreflight = false;
          } else if (node.selector.trim() === '*') {
            // A bare `*` in the base layer (apollo-wind's `border-color`) is the same kind of page-wide reset.
            toScope.push(node);
          }
        }
        if (inPreflight) {
          // Scoping on to the end of the layer would also wrap the consumer's own base rules
          // (`body { … }` matches nothing inside a root), with no build error. Fail instead.
          throw layer.error(
            'scope-preflight: found the start of Preflight but not its last rule, `[hidden]:where(:not([hidden=until-found]))`. Tailwind may have changed Preflight; update isPreflightEnd.',
            { plugin: 'scope-preflight' }
          );
        }

        for (const node of toScope) {
          if (node.type !== 'rule') node.walkRules(scopeRule);
          else if (node.selectors.map((s) => s.trim()).every(isDocumentRoot))
            scopeDocumentRule(node, helpers);
          else scopeRule(node);
        }
      });
    },
  };
};
scopePreflight.postcss = true;

export default scopePreflight;
