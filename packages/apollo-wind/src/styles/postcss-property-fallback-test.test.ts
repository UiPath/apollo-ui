import { resolve } from 'node:path';

import tailwindcss from '@tailwindcss/postcss';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

import apolloWindConfig from '../../postcss.config.export.js';

const propertyFallbackTestPlugin = apolloWindConfig.plugins[3];
const { tightenPropertyFallbackTest } = propertyFallbackTestPlugin;

const RELATIVE_COLOR = '(not (color:rgb(from red r g b)))';
const OLD_FIREFOX = `((-moz-orient: inline) and ${RELATIVE_COLOR})`;

describe('tightenPropertyFallbackTest', () => {
  it.each([
    [
      `((-webkit-hyphens: none) and (not (margin-trim: inline))) or ${OLD_FIREFOX}`,
      `((-webkit-hyphens: none) and (not (margin-trim: inline)) and ${RELATIVE_COLOR}) or ${OLD_FIREFOX}`,
    ],
    // Tailwind's production output.
    [
      `(((-webkit-hyphens:none)) and (not (margin-trim:inline))) or ((-moz-orient:inline) and ${RELATIVE_COLOR})`,
      `(((-webkit-hyphens:none)) and (not (margin-trim:inline)) and ${RELATIVE_COLOR}) or ((-moz-orient:inline) and ${RELATIVE_COLOR})`,
    ],
  ])('adds the relative color check to %s', (params, expected) => {
    expect(tightenPropertyFallbackTest(params)).toBe(expected);
  });

  it.each([
    // Already has the check.
    `((-webkit-hyphens: none) and (not (margin-trim: inline)) and ${RELATIVE_COLOR}) or ${OLD_FIREFOX}`,
    // Tailwind 4.3.4 and later.
    `((-webkit-hyphens: none) and (not (margin-trim: block))) or ${OLD_FIREFOX}`,
    // Not the old Safari test.
    '(not (margin-trim: inline))',
    '(color: color-mix(in lab, red, red))',
  ])('leaves %s alone', (params) => {
    expect(tightenPropertyFallbackTest(params)).toBe(params);
  });
});

describe('propertyFallbackTestPlugin', () => {
  const run = async (css: string) =>
    (await postcss([propertyFallbackTestPlugin()]).process(css, { from: undefined })).css;

  it('changes the test only in the properties layer', async () => {
    const test = '((-webkit-hyphens: none) and (not (margin-trim: inline)))';
    const css = await run(
      `@layer properties { @supports ${test} { * { --a: initial } } } @supports ${test} { .b { color: red } }`
    );
    expect(css).toBe(
      `@layer properties { @supports ((-webkit-hyphens: none) and (not (margin-trim: inline)) and ${RELATIVE_COLOR}) { * { --a: initial } } } @supports ${test} { .b { color: red } }`
    );
  });
});

/** Against real Tailwind output: the test text depends on Tailwind's printer. */
describe('propertyFallbackTestPlugin on Tailwind output', { timeout: 60_000 }, () => {
  const build = async (plugins: postcss.AcceptedPlugin[], minify: boolean) => {
    const from = resolve(__dirname, 'property-fallback-probe.css');
    const input = '@import "tailwindcss"; @source inline("shadow-md ring-2 translate-x-1");';
    const { root } = await postcss([
      tailwindcss({ base: __dirname, optimize: minify ? { minify: true } : false }),
      ...plugins,
    ]).process(input, { from });
    const tests: string[] = [];
    root.walkAtRules('supports', (rule) => {
      if (rule.parent?.type === 'atrule' && rule.parent.params === 'properties')
        tests.push(rule.params);
    });
    return tests;
  };

  it.each([
    true,
    false,
  ])('finds the old Safari test in what Tailwind prints (minify: %s)', async (minify) => {
    // If this fails, Tailwind is 4.3.4 or later and tests `margin-trim: block`: remove the plugin.
    const tests = await build([], minify);
    expect(tests).toHaveLength(1);
    expect(tests[0]).toMatch(/\(not \(margin-trim:\s*inline\)\)\)/);
  });

  it.each([true, false])('adds the relative color check to it (minify: %s)', async (minify) => {
    const tests = await build([propertyFallbackTestPlugin()], minify);
    expect(tests).toHaveLength(1);
    expect(tests[0]).toMatch(
      /\(not \(margin-trim:\s*inline\)\) and \(not \(color:rgb\(from red r g b\)\)\)\) or /
    );
  });
});
