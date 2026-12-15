import { expect } from 'vitest';

/**
 * Test helpers for the compact density rule (MST-15066).
 *
 * A density value reads a host variable with the old size as the fallback, for example
 * `min(32px, var(--apollo-control-height, 32px))`. Without a host no variable is set, so the value
 * must be the old size. `withoutHost` gives the value in px with each `var()` at its fallback, and
 * `withHost` gives it with the Studio Desktop values. Both work for px, rem and the Tailwind
 * arbitrary value form (`_` for a space, `var(--spacing)` for 0.25rem).
 */

/** The `:root.studio-desktop` values of the apollo-core `studio-desktop.css`. */
export const STUDIO_DESKTOP: Record<string, string> = {
  '--apollo-control-trim': '4px',
  '--apollo-control-height': '24px',
  '--apollo-control-padding-x': '8px',
  '--apollo-button-padding-x': '8px',
  '--apollo-row-height': '24px',
  '--apollo-row-padding-y': '2px',
  '--apollo-row-padding-x': '8px',
  '--apollo-header-height': '28px',
  '--apollo-icon-size': '16px',
  '--apollo-toolbar-button-size': '24px',
  '--apollo-toolbar-icon-size': '14px',
  '--apollo-dialog-padding': '16px',
  '--apollo-host-font-l-line-height': '20px',
  '--apollo-host-font-m-size': '13px',
  '--apollo-host-font-m-line-height': '18px',
  '--apollo-host-font-s-line-height': '16px',
  '--apollo-host-font-header-3-size': '18px',
  '--apollo-host-font-header-3-line-height': '24px',
};

const BASE: Record<string, string> = { '--spacing': '0.25rem' };

const substitute = (value: string, vars: Record<string, string>): string => {
  let out = value.replace(/_/g, ' ').replace(/\s*!important\s*$/, '');
  // The last `var(` first: it has no `var(` in it, so its fallback is plain.
  for (let at = out.lastIndexOf('var('); at !== -1; at = out.lastIndexOf('var(')) {
    let depth = 0;
    let close = at + 3;
    for (; close < out.length; close++) {
      if (out[close] === '(') depth++;
      if (out[close] === ')' && --depth === 0) break;
    }
    const body = out.slice(at + 4, close);
    const comma = body.indexOf(',');
    const name = (comma === -1 ? body : body.slice(0, comma)).trim();
    const fallback = comma === -1 ? undefined : body.slice(comma + 1);
    const resolved = vars[name] ?? BASE[name] ?? fallback;
    if (resolved === undefined) throw new Error(`no value for ${name} in ${value}`);
    out = `${out.slice(0, at)}(${resolved.trim()})${out.slice(close + 1)}`;
  }
  return out;
};

/** A small parser for `min`, `max`, `calc`, `+ - * /`, parentheses and px or rem numbers. */
const evaluate = (expression: string): number => {
  const tokens = expression.match(/\d*\.?\d+(?:px|rem)?|min|max|calc|[-+*/(),]/g) ?? [];
  let index = 0;
  const peek = () => tokens[index];
  const next = () => tokens[index++];
  const expect = (token: string) => {
    if (next() !== token) throw new Error(`expected ${token} in ${expression}`);
  };
  const primary = (): number => {
    const token = next();
    if (token === '-') return -primary();
    if (token === '(') {
      const value = sum();
      expect(')');
      return value;
    }
    if (token === 'calc') {
      expect('(');
      const value = sum();
      expect(')');
      return value;
    }
    if (token === 'min' || token === 'max') {
      expect('(');
      const values = [sum()];
      while (peek() === ',') {
        next();
        values.push(sum());
      }
      expect(')');
      return token === 'min' ? Math.min(...values) : Math.max(...values);
    }
    if (token && /^\d*\.?\d+(px|rem)?$/.test(token)) {
      return token.endsWith('rem') ? Number.parseFloat(token) * 16 : Number.parseFloat(token);
    }
    throw new Error(`cannot evaluate ${expression}`);
  };
  const product = (): number => {
    let value = primary();
    while (peek() === '*' || peek() === '/')
      value = next() === '*' ? value * primary() : value / primary();
    return value;
  };
  const sum = (): number => {
    let value = product();
    while (peek() === '+' || peek() === '-')
      value = next() === '+' ? value + product() : value - product();
    return value;
  };
  const value = sum();
  if (index !== tokens.length) throw new Error(`cannot evaluate ${expression}`);
  return value;
};

/** The value in px with no host variable set. Use `shorthandParts` for a shorthand. */
export const withoutHost = (value: string): number => evaluate(substitute(value, {}));

/** The value in px with the Studio Desktop variables. */
export const withHost = (value: string): number => evaluate(substitute(value, STUDIO_DESKTOP));

/** The parts of a padding shorthand, split at the top-level spaces. */
export const shorthandParts = (value: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of value.trim()) {
    if (char === '(') depth++;
    if (char === ')') depth--;
    if (char === ' ' && depth === 0) {
      if (current) parts.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  if (current) parts.push(current);
  return parts;
};

/** The arbitrary value of a Tailwind class such as `py-[calc(...)]`, or undefined. */
export const arbitraryValue = (classes: string, prefix: string): string | undefined => {
  for (const name of classes.split(/\s+/)) {
    if (!name.startsWith(`${prefix}-[`) || !name.endsWith(']')) continue;
    return name.slice(prefix.length + 2, -1).replace(/^length:/, '');
  }
  return undefined;
};

/**
 * Checks the arbitrary value of a Tailwind class in `classes`: `old` px without a host, and
 * `compact` px with the Studio Desktop values.
 */
export const expectArbitrary = (classes: string, prefix: string, old: number, compact: number) => {
  const value = arbitraryValue(classes, prefix);
  if (value === undefined) throw new Error(`no ${prefix}-[...] class in "${classes}"`);
  expect(withoutHost(value)).toBeCloseTo(old, 5);
  expect(withHost(value)).toBeCloseTo(compact, 5);
};

/** Checks a CSS value: `old` px without a host, and `compact` px with the Studio Desktop values. */
export const expectDensityValue = (value: string, old: number, compact: number) => {
  expect(withoutHost(value)).toBeCloseTo(old, 5);
  expect(withHost(value)).toBeCloseTo(compact, 5);
};
