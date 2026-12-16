// PostCSS config for consumers
// This file can be imported/used by consuming projects

import tailwindcssPlugin from '@tailwindcss/postcss';
import autoprefixer from 'autoprefixer';

/**
 * PostCSS plugin: print the argument of `:has()` without an `:is()` wrapper.
 *
 * Tailwind compiles `has-[X]` to `:has(*:is(X))`, and its production pass prints that as
 * `:has(:is(X))`. WebKit cannot reject such a rule early: 700 of them make Safari 27 style 800 new
 * elements in 44 ms, against 3 ms for the same rules as `:has(X)`. Chrome does not show the cost.
 * A micro-frontend's CSS lands in its host's document, so the host pays it on every element.
 *
 * `:has(:is(X))` becomes `:has(X)`, for each selector in the list `X`. Two details differ:
 *
 * - A complex selector is now relative to the element. `has-[.a_.b]` matched a `.b` descendant
 *   whose `.a` ancestor was the element or outside it; now `.a` must be inside the element, which
 *   is what `:has(.a .b)` says.
 * - `:is()` drops an invalid selector from its list, `:has()` does not. A list that mixes a valid
 *   selector with one the browser cannot parse no longer matches.
 *
 * An argument that holds a nested `:has()`, an empty selector or a selector that starts with a
 * combinator stays as it is: `:is()` makes those match nothing, and `:has()` would not.
 *
 * Defined in this file, not imported: the CommonJS build of this config does no default-export
 * interop, and would hand PostCSS a module object.
 *
 * Runs after Tailwind. A minifier that runs later then has no `:is()` to lower into
 * `:-webkit-any()` and `:-moz-any()` copies of the rule.
 */

/** Index after the `)` that closes the `(` before `start`, or -1. */
const closingParen = (/** @type {string} */ s, /** @type {number} */ start) => {
  let depth = 1;
  let quote = '';
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (c === '\\') i++;
    else if (quote) {
      if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '(') depth++;
    else if (c === ')' && --depth === 0) return i + 1;
  }
  return -1;
};

/** Splits a selector list at its top-level commas. */
const splitList = (/** @type {string} */ s) => {
  const parts = [];
  let depth = 0;
  let quote = '';
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\') i++;
    else if (quote) {
      if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (c === ',' && depth === 0) {
      parts.push(trimSelector(s.slice(start, i)));
      start = i + 1;
    }
  }
  parts.push(trimSelector(s.slice(start)));
  return parts;
};

/** Trims CSS whitespace from a selector, and keeps a trailing character that an escape owns. */
const trimSelector = (/** @type {string} */ s) => {
  const isSpace = (/** @type {string} */ c) => ' \t\n\r\f'.includes(c);
  let start = 0;
  let end = s.length;
  while (start < end && isSpace(s[start])) start++;
  while (end > start && isSpace(s[end - 1])) end--;
  const backslashes = /\\*$/.exec(s.slice(start, end))?.[0].length ?? 0;
  if (backslashes % 2 === 1 && end < s.length) end++;
  return s.slice(start, end);
};

/** True when `:has(inner)` is valid wherever `:has(:is(inner))` is, and matches the same way. */
const canUnwrap = (/** @type {string} */ inner) =>
  !inner.includes('&') &&
  // A comment can hide an empty selector or a leading combinator from the checks below.
  !inner.includes('/*') &&
  !/:has\(/i.test(inner) &&
  splitList(inner).every((part) => part !== '' && !/^([>+~]|\|\|)/.test(part));

/**
 * Rewrites every `:has(:is(X))` and `:has(*:is(X))` in a selector to `:has(X)`.
 * @param {string} selector
 */
function flattenHas(selector) {
  let out = '';
  let quote = '';
  let i = 0;
  while (i < selector.length) {
    const c = selector[i];
    if (c === '\\') {
      out += selector.slice(i, i + 2);
      i += 2;
      continue;
    }
    // Text in a quoted attribute value is not a selector.
    if (quote || c === '"' || c === "'") {
      if (!quote) quote = c;
      else if (c === quote) quote = '';
      out += c;
      i++;
      continue;
    }
    if (!selector.startsWith(':has(', i)) {
      out += c;
      i++;
      continue;
    }
    const argStart = i + 5;
    const end = closingParen(selector, argStart);
    if (end === -1) return selector;
    let arg = flattenHas(selector.slice(argStart, end - 1));
    const trimmed = trimSelector(arg);
    const wrapper = /^\*?:is\(/.exec(trimmed);
    if (wrapper && closingParen(trimmed, wrapper[0].length) === trimmed.length) {
      const inner = trimSelector(trimmed.slice(wrapper[0].length, -1));
      if (canUnwrap(inner)) arg = inner;
    }
    out += `:has(${arg})`;
    i = end;
  }
  return out;
}

/** @returns {import('postcss').Plugin} */
const flattenHasPlugin = () => ({
  postcssPlugin: 'flatten-has',
  OnceExit(root) {
    root.walkRules((rule) => {
      if (!rule.selector.includes(':has(')) return;
      const flat = flattenHas(rule.selector);
      if (flat !== rule.selector) rule.selector = flat;
    });
  },
});
flattenHasPlugin.postcss = true;
flattenHasPlugin.flattenHas = flattenHas;

/**
 * PostCSS plugin: keep Tailwind's `@property` fallback out of a current Safari.
 *
 * For a browser without `@property`, Tailwind prints
 * `@layer properties { @supports (old Safari) or (old Firefox) { *, ::before, ::after { --tw-…: initial } } }`.
 * Before Tailwind 4.3.4 the old Safari test is `(-webkit-hyphens: none) and (not (margin-trim: inline))`.
 * Safari 27.3 removed `margin-trim: inline`, so the test is true there and every element and
 * pseudo-element gets about 90 custom properties. Other browsers fail the `-webkit-hyphens` test.
 *
 * The plugin adds `and (not (color: rgb(from red r g b)))` to the old Safari test, the check Tailwind
 * uses for old Firefox. Each Safari with relative colors also has `@property`. Tailwind 4.3.4 tests
 * `margin-trim: block` instead. Then the plugin finds nothing to change: remove it.
 */
const OLD_SAFARI_TEST = /\(not \(margin-trim:\s*inline\)\)(?!\s*and \(not \(color:\s*rgb\(from)/;

/** @param {string} params */
const tightenPropertyFallbackTest = (params) =>
  params.includes('-webkit-hyphens')
    ? params.replace(OLD_SAFARI_TEST, '$& and (not (color:rgb(from red r g b)))')
    : params;

/** @returns {import('postcss').Plugin} */
const propertyFallbackTestPlugin = () => ({
  postcssPlugin: 'property-fallback-test',
  OnceExit(root) {
    root.walkAtRules('supports', (rule) => {
      const { parent } = rule;
      if (parent?.type !== 'atrule' || parent.name !== 'layer' || parent.params !== 'properties')
        return;
      const params = tightenPropertyFallbackTest(rule.params);
      if (params !== rule.params) rule.params = params;
    });
  },
});
propertyFallbackTestPlugin.postcss = true;
propertyFallbackTestPlugin.tightenPropertyFallbackTest = tightenPropertyFallbackTest;

export default {
  plugins: [tailwindcssPlugin, autoprefixer, flattenHasPlugin, propertyFallbackTestPlugin],
};
