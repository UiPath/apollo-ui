import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { compile } from 'tailwindcss';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const consumer = readFileSync(resolve(__dirname, './tailwind.consumer.css'), 'utf8');

// The density utilities, cut from the style sheet that ships, so the test cannot drift from it.
const start = consumer.indexOf('/* Compact density (MST-15066). A component writes');
const end = consumer.indexOf('/* Apollo theming is class-driven');
const densityCss = consumer.slice(start, end);
const futureVariant = /@custom-variant future [^\n]+/.exec(consumer)?.[0] ?? '';
const hostVariant = /@custom-variant host [^\n]+/.exec(consumer)?.[0] ?? '';

/** Each density twin and the plain Tailwind class that a component writes before it. */
const TWINS: Record<string, string> = {
  'h-control': 'h',
  'min-h-control': 'min-h',
  'w-control': 'w',
  'min-w-control': 'min-w',
  'px-control': 'px',
  'pl-control': 'pl',
  'pr-control': 'pr',
  'px-button': 'px',
  'px-row': 'px',
  'pl-row': 'pl',
  'pr-row': 'pr',
  'h-row': 'h',
  'min-h-row': 'min-h',
  'py-row': 'py',
  'pt-row': 'pt',
  'h-header': 'h',
  'size-list-icon': 'size',
  'h-toolbar': 'h',
  'size-toolbar': 'size',
  'size-toolbar-icon': 'size',
  'p-dialog': 'p',
};
const TEXT_TWINS: Record<string, string> = {
  'text-control-base': 'text-base',
  'text-title-lg': 'text-lg',
  'text-table-sm': 'text-sm',
};

async function build(candidates: string[]) {
  const compiler = await compile(
    `@import "tailwindcss";\n${futureVariant}\n${hostVariant}\n${densityCss}`,
    {
      base: __dirname,
      loadStylesheet: async () => {
        const path = require.resolve('tailwindcss/index.css');
        return { path, base: dirname(path), content: readFileSync(path, 'utf8') };
      },
    }
  );
  return compiler.build(candidates);
}

const escapeClass = (candidate: string) =>
  candidate.replace(/[^a-zA-Z0-9_-]/g, (char) => `\\${char}`);
const position = (css: string, candidate: string) => css.indexOf(`.${escapeClass(candidate)} {`);

describe('density utilities', () => {
  it('finds the density section of the style sheet', () => {
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    for (const twin of Object.keys(TWINS)) expect(densityCss).toContain(`@utility ${twin}-* {`);
    for (const twin of Object.keys(TEXT_TWINS)) expect(densityCss).toContain(`@utility ${twin} {`);
  });

  it.each(Object.entries(TWINS))('puts %s-* after %s-*, so the twin wins', async (twin, plain) => {
    for (const size of ['1', '1.5', '9', '12']) {
      for (const variant of ['', 'future:', '[&_svg]:']) {
        const css = await build([`${variant}${plain}-${size}`, `${variant}${twin}-${size}`]);
        const plainAt = position(css, `${variant}${plain}-${size}`);
        const twinAt = position(css, `${variant}${twin}-${size}`);
        expect(plainAt).toBeGreaterThan(-1);
        expect(twinAt).toBeGreaterThan(plainAt);
      }
    }
  });

  it.each(Object.entries(TEXT_TWINS))('puts %s after %s, so the twin wins', async (twin, plain) => {
    const css = await build([plain, twin]);
    expect(position(css, plain)).toBeGreaterThan(-1);
    expect(position(css, twin)).toBeGreaterThan(position(css, plain));
  });

  it('gives a twin the plain size when no host profile sets the variable', async () => {
    const css = await build(['h-control-9']);
    expect(css.replace(/\s+/g, ' ')).toContain(
      'height: min(calc(var(--spacing) * 9), var(--apollo-control-height, calc(var(--spacing) * 9)))'
    );
  });

  it('puts a host: class after the plain class of the same property', async () => {
    expect(hostVariant).toBe('@custom-variant host (&);');
    const pairs = [
      ['mb-3', 'host:mb-[var(--empty-state-icon-gap,calc(var(--spacing)*3))]'],
      ['mt-1', 'host:mt-[var(--empty-state-description-gap,calc(var(--spacing)*1))]'],
      ['text-sm', 'host:text-[length:var(--empty-state-title-size,var(--text-sm))]'],
      ['text-black', 'host:text-[color:var(--x,black)]'],
      ['font-semibold', 'host:[font-weight:var(--x,var(--font-weight-semibold))]'],
    ];
    for (const [plain, host] of pairs) {
      const css = await build([plain, host]);
      expect(position(css, plain)).toBeGreaterThan(-1);
      expect(position(css, host)).toBeGreaterThan(position(css, plain));
    }
  });

  it('keeps a side padding after an inset twin, so the side padding wins', async () => {
    const css = await build([
      'px-2',
      'px-row-2',
      'pl-8',
      'px-4',
      'px-button-4',
      'pr-2',
      'pr-row-2',
    ]);
    expect(position(css, 'pl-8')).toBeGreaterThan(position(css, 'px-row-2'));
    expect(position(css, 'pl-8')).toBeGreaterThan(position(css, 'px-button-4'));
    expect(position(css, 'pr-row-2')).toBeGreaterThan(position(css, 'px-row-2'));
  });

  it('keeps a responsive class of a caller after the twin', async () => {
    const css = await build(['h-9', 'h-control-9', 'md:h-12']);
    expect(position(css, 'md:h-12')).toBeGreaterThan(position(css, 'h-control-9'));
  });
});

describe('density classes in the component sources', () => {
  const sources: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (
        /\.tsx?$/.test(name) &&
        !/\.(test|stories)\.tsx?$/.test(name) &&
        !path.endsWith('lib/utils.ts')
      )
        sources.push(path);
    }
  };
  walk(resolve(__dirname, '..'));

  const twinNames = Object.keys(TWINS)
    .sort((a, b) => b.length - a.length)
    .join('|');
  // A class token: an optional variant prefix, the twin name, the size, an optional `!`.
  const numbered = new RegExp(
    `(?<![A-Za-z0-9_-])((?:[^\\s"'\`{}()]*:)?)(${twinNames})-(\\d+(?:\\.\\d+)?)(!?)(?![A-Za-z0-9_.-])`,
    'g'
  );
  const text = new RegExp(
    `(?<![A-Za-z0-9_-])((?:[^\\s"'\`{}()]*:)?)(${Object.keys(TEXT_TWINS).join('|')})(?![A-Za-z0-9_-])`,
    'g'
  );

  it('writes the plain class immediately before each twin', () => {
    const missing: string[] = [];
    let found = 0;
    for (const path of sources) {
      const content = readFileSync(path, 'utf8');
      const check = (twin: string, plain: string, index: number) => {
        found += 1;
        if (!content.slice(0, index).endsWith(`${plain} `)) missing.push(`${path}: ${twin}`);
      };
      for (const match of content.matchAll(numbered)) {
        const [token, variant, name, size, important] = match;
        check(token, `${variant}${TWINS[name]}-${size}${important}`, match.index);
      }
      for (const match of content.matchAll(text)) {
        const [token, variant, name] = match;
        check(token, `${variant}${TEXT_TWINS[name]}`, match.index);
      }
    }
    expect(found).toBeGreaterThan(100);
    expect(missing).toEqual([]);
  });

  it('has no class with a name from before the twins', () => {
    const old =
      /(?<![A-Za-z0-9_-])(?:control-(?:min-)?[hw]|control-p[xlr]|row-(?:min-)?h|row-p[yt]|header-h|tool-size|tool-icon|list-icon|dialog-p)-\d|control-text-base|title-text-lg|size-tool-/;
    expect(sources.filter((path) => old.test(readFileSync(path, 'utf8')))).toEqual([]);
  });
});
