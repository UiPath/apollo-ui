import { resolve } from 'node:path';

import tailwindcss from '@tailwindcss/postcss';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

import scopePreflight, { scopeSelector } from '../../postcss-scope-preflight.js';

const ROOTS = ['my-canvas', '[data-my-portal]'];

/** The shape Tailwind v4 prints for Preflight, reduced to the rules the plugin treats specially. */
const PREFLIGHT = `
@layer theme { :root, :host { --font-sans: ui-sans-serif; } }
@layer base {
  *, :after, :before, ::backdrop, ::file-selector-button { box-sizing: border-box; margin: 0; border: 0 solid; }
  html, :host { line-height: 1.5; font-family: var(--font-sans); font-feature-settings: normal; tab-size: 4; }
  hr { height: 0; }
  @supports (not (-webkit-appearance: -apple-pay-button)) { ::placeholder { color: currentColor; } }
  button, input:where([type="button"]) { appearance: button; }
  [hidden]:where(:not([hidden="until-found"])) { display: none !important; }
  body { background: red; }
  * { border-color: var(--color-border-de-emp); }
}
@layer utilities { .flex { display: flex; } }
`;

const run = (css: string, options: Parameters<typeof scopePreflight>[0] = { roots: ROOTS }) =>
  postcss([scopePreflight(options)]).process(css, { from: undefined }).css;

const IN_ROOTS = ':where(my-canvas, [data-my-portal])';

describe('scopePreflight', () => {
  it('gives every rule a copy for the roots and one descendant copy per root', () => {
    const out = run(PREFLIGHT);
    expect(out).toContain(`hr${IN_ROOTS}, :where(my-canvas) hr, :where([data-my-portal]) hr {`);
    expect(out).toContain(
      `button${IN_ROOTS}, input:where([type="button"])${IN_ROOTS}, :where(my-canvas) button, :where(my-canvas) input:where([type="button"]), :where([data-my-portal]) button, :where([data-my-portal]) input:where([type="button"]) {`
    );
    expect(out).toContain(
      `[hidden]:where(:not([hidden="until-found"]))${IN_ROOTS}, :where(my-canvas) [hidden]:where(:not([hidden="until-found"])), :where([data-my-portal]) [hidden]:where(:not([hidden="until-found"])) {`
    );
  });

  it('scopes the bare `*` reset that follows the Preflight run', () => {
    const out = run(PREFLIGHT);
    expect(out).toContain(
      `*${IN_ROOTS}, :where(my-canvas) *, :where([data-my-portal]) * { border-color: var(--color-border-de-emp); }`
    );
  });

  it('puts the roots ahead of pseudo-elements, including the single-colon forms Tailwind prints', () => {
    const out = run(PREFLIGHT);
    expect(out).toContain(
      `*${IN_ROOTS}, ${IN_ROOTS}:after, ${IN_ROOTS}:before, ${IN_ROOTS}::backdrop, ${IN_ROOTS}::file-selector-button, :where(my-canvas) *, :where(my-canvas) :after,`
    );
    expect(scopeSelector('input::-webkit-inner-spin-button', ':where(x)')).toBe(
      'input:where(x)::-webkit-inner-spin-button'
    );
    expect(scopeSelector('a:first-letter', ':where(x)')).toBe('a:where(x):first-letter');
    expect(scopeSelector(':-moz-focusring', ':where(x)')).toBe(':-moz-focusring:where(x)');
  });

  it('scopes the subject of a selector that has combinators, and keeps the root above the whole chain', () => {
    expect(scopeSelector(':where(select:is([multiple], [size])) optgroup option', IN_ROOTS)).toBe(
      `:where(select:is([multiple], [size])) optgroup option${IN_ROOTS}`
    );
    expect(scopeSelector('hr')).toBe('hr:where(:scope)');
    const out = run(
      PREFLIGHT.replace(
        'hr { height: 0; }',
        ':where(select:is([multiple], [size])) optgroup { font-weight: bolder; }'
      )
    );
    expect(out).toContain(
      `:where(select:is([multiple], [size])) optgroup${IN_ROOTS}, :where(my-canvas) :where(select:is([multiple], [size])) optgroup, :where([data-my-portal]) :where(select:is([multiple], [size])) optgroup {`
    );
  });

  it('scopes the rules of at-rules inside the Preflight run', () => {
    const out = run(PREFLIGHT);
    expect(out).toContain(
      `@supports (not (-webkit-appearance: -apple-pay-button)) { ${IN_ROOTS}::placeholder, :where(my-canvas) ::placeholder, :where([data-my-portal]) ::placeholder {`
    );
  });

  it('puts `html, :host` on the outermost root only', () => {
    const out = run(PREFLIGHT);
    expect(out).toContain(
      ':where(my-canvas, [data-my-portal]):where(:not(my-canvas *, [data-my-portal] *)) { line-height: 1.5; font-family: var(--font-sans); font-feature-settings: normal; tab-size: 4; }'
    );
  });

  it('moves the font declarations to `documentRoot`, or drops them, when asked', () => {
    const withDocument = run(PREFLIGHT, { roots: ROOTS, documentRoot: '[data-my-document]' });
    expect(withDocument).toContain(
      ':where(my-canvas, [data-my-portal]):where(:not(my-canvas *, [data-my-portal] *)) { line-height: 1.5; tab-size: 4; }'
    );
    expect(withDocument).toContain(
      ':where([data-my-document]) { font-family: var(--font-sans); font-feature-settings: normal; }'
    );

    const dropped = run(PREFLIGHT, { roots: ROOTS, documentRoot: false });
    expect(dropped).toContain(
      ':where(my-canvas, [data-my-portal]):where(:not(my-canvas *, [data-my-portal] *)) { line-height: 1.5; tab-size: 4; }'
    );
    expect(dropped).not.toContain('font-family');
  });

  it('leaves everything else alone and emits neither `@scope` nor `:is()`', () => {
    const out = run(PREFLIGHT);
    expect(out).toContain('@layer theme { :root, :host { --font-sans: ui-sans-serif; } }');
    expect(out).toContain('body { background: red; }');
    expect(out).toContain('@layer utilities { .flex { display: flex; } }');
    // WebKit resolves `@scope` for every element and rule, which is the cost this shape avoids.
    expect(out).not.toContain('@scope');
    expect(out).not.toContain(':is(');
  });

  it('keeps each descendant copy to one root, so the ancestor filter can reject it', () => {
    postcss.parse(run(PREFLIGHT)).walkRules((rule) => {
      const layer = rule.parent as postcss.AtRule;
      if (layer.type !== 'atrule' || layer.params !== 'base') return;
      if (rule.selector === 'body' || rule.selector.includes('):where(:not(my-canvas *')) return;
      for (const selector of rule.selectors) {
        // Either the root copy, or exactly one root as the ancestor compound.
        expect(selector).toMatch(
          /^\S*:where\(my-canvas, \[data-my-portal\]\)\S*$|^:where\((my-canvas|\[data-my-portal\])\) \S/
        );
      }
    });
  });

  it('requires at least one root', () => {
    expect(() => scopePreflight({ roots: [] })).toThrow(/roots/);
  });

  it('throws when Preflight starts but its last rule is missing, instead of scoping the rest of the layer', () => {
    const truncated = PREFLIGHT.replace(
      '[hidden]:where(:not([hidden="until-found"])) { display: none !important; }',
      ''
    );
    expect(() => run(truncated)).toThrow(/last rule/);
  });
});

/**
 * Against real Tailwind output, built as production so the optimiser has re-parsed it (single-colon
 * pseudo-elements, no source positions). The fixture above is what we think Preflight looks like;
 * this is what it does look like, and it is the test that fails when a Tailwind bump moves either
 * end of the run.
 */
describe('scopePreflight on Tailwind output', { timeout: 60_000 }, () => {
  const build = async () => {
    const from = resolve(__dirname, 'preflight-probe.css');
    const base = __dirname;
    const input =
      '@import "tailwindcss"; @layer base { * { border-color: red; } body { color: red; } }';
    const { root } = await postcss([
      tailwindcss({ base, optimize: { minify: true } }),
      scopePreflight({ roots: ROOTS }),
    ]).process(input, { from });
    return root;
  };

  it('confines every Preflight rule and the bare `*` reset to the roots, and leaves `body` alone', async () => {
    const root = await build();
    const unscoped: string[] = [];
    let scopedRules = 0;
    root.walkAtRules('layer', (layer) => {
      if (layer.params !== 'base') return;
      layer.walkRules((rule) => {
        const confined = rule.selectors.every(
          (s) =>
            /:where\(my-canvas, \[data-my-portal\]\)[^\s>+~]*$/.test(s) ||
            /^:where\((my-canvas|\[data-my-portal\])\) \S/.test(s)
        );
        if (confined && !rule.selector.includes('):where(:not(my-canvas *')) scopedRules++;
        else unscoped.push(rule.selector);
      });
    });
    expect(scopedRules).toBeGreaterThan(40);
    // Only the document-root rule (moved onto the outermost root) and the consumer's own `body`.
    expect(unscoped).toHaveLength(2);
    expect(unscoped[0]).toMatch(/^:where\(my-canvas,\s*\[data-my-portal\]\):where\(:not\(/);
    expect(unscoped[1]).toBe('body');
    const css = root.toString();
    expect(css).not.toContain('@scope');
    expect(css).toMatch(
      /\[hidden\]:where\(:not\(\[hidden=until-found\]\)\):where\(my-canvas,\s*\[data-my-portal\]\),\s*:where\(my-canvas\) \[hidden\]/
    );
    expect(css).toMatch(/:where\(\[data-my-portal\]\) \*\s*\{\s*border-color:\s*red/);
    // The minifier would turn `:before:where(…)` into `:where()`; the roots must come first.
    expect(css).not.toMatch(/:(before|after):where\(/);
    expect(css).not.toContain(':where()');
  });
});
