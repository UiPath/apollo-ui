import { resolve } from 'node:path';

import tailwindcss from '@tailwindcss/postcss';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

import apolloWindConfig from '../../postcss.config.export.js';

const flattenHasPlugin = apolloWindConfig.plugins[2];
const { flattenHas } = flattenHasPlugin;

describe('flattenHas', () => {
  it.each([
    [':has(:is(.a))', ':has(.a)'],
    [':has(*:is(.a))', ':has(.a)'],
    ['.x:has(:is([data-slot=control]:focus-visible))', '.x:has([data-slot=control]:focus-visible)'],
    [
      '.x:has(:is([data-slot=control] :focus-visible))',
      '.x:has([data-slot=control] :focus-visible)',
    ],
    ['.x:has(:is(.a,.b .c))', '.x:has(.a,.b .c)'],
    ['.x:has(:is(.a)):has(:is(.b))', '.x:has(.a):has(.b)'],
    ['.x:not(:has(:is(.a:hover)))', '.x:not(:has(.a:hover))'],
    ['.y:is(:where(.group):has(:is(.a)) *)', '.y:is(:where(.group):has(.a) *)'],
    ['.x:has(:is([title="a)b"]))', '.x:has([title="a)b"])'],
    ['[title="x"]:has(:is(.a))', '[title="x"]:has(.a)'],
    ['.x:has(:is(#a\\ ))', '.x:has(#a\\ )'],
    ['.x:has( :is( .a ) )', '.x:has(.a)'],
    // U+00A0 is part of the name, not white space.
    ['.x:has(:is(.a\u00a0))', '.x:has(.a\u00a0)'],
    ['.x:has(:is(.a,\u00a0))', '.x:has(.a,\u00a0)'],
    // Tailwind's output before its production pass.
    ['&:not(*:has(*:is([data-slot=addon]:hover)))', '&:not(*:has([data-slot=addon]:hover))'],
  ])('rewrites %s', (selector, expected) => {
    expect(flattenHas(selector)).toBe(expected);
  });

  it.each([
    '.x:has(.a)',
    '.x:has(>img)',
    // The wrapper is only part of the argument.
    '.x:has(:is(.a) .b)',
    '.x:has(:is(.a), .b)',
    '.x:has(.c:is(.a))',
    // An escaped space ends the argument.
    '.x:has(#a\\ )',
    // Text in a quoted attribute value.
    '[data-value=":has(:is(.a))"]',
    ".x:has([title=':has(:is(.a))'])",
    // A class name that only spells `:has(`.
    '.\\[\\&\\:has\\(\\:is\\(\\.a\\)\\)\\]\\:flex',
    '.x:is(.a)',
    // `:is()` makes these match nothing; unwrapped they would match, or drop the rule.
    '.x:has(:is(:has(.a)))',
    '.x:has(:is(>a))',
    '.x:has(:is(|| td))',
    // A comment hides a leading combinator or an empty selector.
    '.x:has(:is(/**/> .a))',
    '.x:has(:is(.a, /* c */))',
    '.x:has(:is(.a,))',
    '.x:has(:is())',
  ])('leaves %s alone', (selector) => {
    expect(flattenHas(selector)).toBe(selector);
  });
});

describe('the shared PostCSS config', () => {
  it('runs the plugin after Tailwind and autoprefixer', async () => {
    const { css } = await postcss([apolloWindConfig.plugins[2] as postcss.AcceptedPlugin]).process(
      '.x:has(:is(.a .b)) { color: red }',
      {
        from: undefined,
      }
    );
    expect(css).toBe('.x:has(.a .b) { color: red }');
  });
});

/** Against real Tailwind output, built as production: the shape depends on Tailwind's printer. */
describe('flattenHasPlugin on Tailwind output', { timeout: 60_000 }, () => {
  const CLASSES = [
    'has-[[data-slot=control]:focus-visible]:ring-2',
    'has-[[data-slot=control]_:focus-visible]:ring-2',
    'has-[button[data-slot=control]:not(:disabled)]:cursor-pointer',
    'not-has-[[data-slot=addon]:hover]:flex',
    'group-has-[[data-slot=footer]]/message:hidden',
    'has-[>textarea]:block',
    'has-focus:underline',
    'has-data-[state=open]:grid',
  ];

  const build = async (plugins: postcss.AcceptedPlugin[]) => {
    const from = resolve(__dirname, 'flatten-has-probe.css');
    const input = `@import "tailwindcss"; @source inline("${CLASSES.join(' ')}");`;
    const { root } = await postcss([
      tailwindcss({ base: __dirname, optimize: { minify: true } }),
      ...plugins,
    ]).process(input, { from });
    const selectors: string[] = [];
    root.walkRules((rule) => {
      selectors.push(...rule.selectors.filter((s) => s.includes(':has(')));
    });
    return selectors;
  };

  it('finds the `:is()` wrapper in what Tailwind prints', async () => {
    // If this fails, Tailwind no longer wraps the argument and the plugin has nothing to do.
    const selectors = await build([]);
    expect(selectors.filter((s) => /:has\(\*?:is\(/.test(s)).length).toBeGreaterThan(1);
  });

  it('leaves no `:is()` wrapper in a `:has()` argument', async () => {
    const selectors = await build([flattenHasPlugin()]);
    expect(selectors.filter((s) => /:has\(\*?:is\(/.test(s))).toEqual([]);
    expect(selectors).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/:has\(\[data-slot=control\]:focus-visible\)$/),
        expect.stringMatching(/:has\(\[data-slot=control\] :focus-visible\)$/),
        expect.stringMatching(/:has\(button\[data-slot=control\]:not\(:disabled\)\)$/),
        expect.stringMatching(/:not\(:has\(\[data-slot=addon\]:hover\)\)$/),
        expect.stringMatching(/:has\(>textarea\)$/),
      ])
    );
  });
});
