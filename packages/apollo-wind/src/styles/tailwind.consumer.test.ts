import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { fontFamily } from '../foundation/Future/typography';

const css = readFileSync(resolve(__dirname, './tailwind.consumer.css'), 'utf8');

/** Strips quotes and collapses whitespace so a TS stack and a CSS stack compare. */
const normalize = (stack: string) => stack.replace(/["']/g, '').replace(/\s+/g, ' ').trim();

const DARK_VARIANT =
  '@custom-variant dark (&:is(.dark:not(.react-flow), .dark-hc, .future-dark, .dark:not(.react-flow) *, .dark-hc *, .future-dark *));';

describe('tailwind.consumer.css dark variant', () => {
  it('overrides the built-in dark variant with a class-based selector', () => {
    expect(css).toContain(DARK_VARIANT);
  });

  it('declares the override after @import "tailwindcss" so it wins', () => {
    // Tailwind v4 resolves the last declaration of a variant name.
    expect(css.indexOf('@custom-variant dark')).toBeGreaterThan(
      css.indexOf('@import "tailwindcss"')
    );
  });

  it('does not gate theming on the OS colour scheme', () => {
    // Apollo semantic tokens switch on .dark / .dark-hc / .future-dark only.
    expect(css).not.toContain('prefers-color-scheme');
  });
});

describe('dark variant selector behaviour', () => {
  // Parsed from the stylesheet so these cases can't drift from what ships.
  const selector = /@custom-variant dark \((&:is\(.+\))\);/.exec(css)?.[1].replace(/^&/, '');

  const matches = (html: string) => {
    document.body.innerHTML = html;
    const target = document.querySelector('#target');
    if (!target || !selector) throw new Error('missing target or selector');
    return target.matches(selector);
  };

  it('activates inside a .dark subtree', () => {
    expect(matches('<div class="dark"><span id="target"></span></div>')).toBe(true);
  });

  it('activates inside a .dark-hc subtree', () => {
    expect(matches('<div class="dark-hc"><span id="target"></span></div>')).toBe(true);
  });

  it('activates inside a .future-dark subtree', () => {
    expect(matches('<div class="future-dark"><span id="target"></span></div>')).toBe(true);
  });

  it('activates on an element that is itself .dark', () => {
    expect(matches('<span id="target" class="dark"></span>')).toBe(true);
  });

  it('stays off in a light app when ReactFlow sets colorMode="dark"', () => {
    // Tokens deliberately ignore .dark.react-flow, so utilities must too.
    expect(matches('<div class="react-flow dark"><span id="target"></span></div>')).toBe(false);
  });

  it('stays on inside a ReactFlow canvas when the host app is dark', () => {
    expect(
      matches(
        '<div class="dark"><div class="react-flow light"><span id="target"></span></div></div>'
      )
    ).toBe(true);
  });

  it('excludes .react-flow only for .dark, matching apollo-core', () => {
    // Core writes :where(.dark-hc) with no exclusion, since ReactFlow's
    // colorMode prop only ever emits `light` or `dark`.
    expect(matches('<div class="react-flow dark-hc"><span id="target"></span></div>')).toBe(true);
  });

  it('stays off for the prototype-only .vertex / .canvas themes', () => {
    // Both are snapshots of the dark half of a two-mode source, so their
    // class names name a palette rather than a mode. See the css comment.
    expect(matches('<div class="vertex"><span id="target"></span></div>')).toBe(false);
    expect(matches('<div class="canvas"><span id="target"></span></div>')).toBe(false);
  });

  it('stays off with no theme class', () => {
    expect(matches('<span id="target"></span>')).toBe(false);
  });
});

describe('future theme typography', () => {
  const block =
    /body\.future-dark,\s*\.future-dark,\s*body\.future-light,\s*\.future-light\s*\{([^}]+)\}/g;
  const typography =
    [...css.matchAll(block)].map((m) => m[1]).find((b) => b.includes('--font-sans')) ?? '';

  it('finds the future theme block', () => {
    expect(typography).not.toBe('');
  });

  it('chains Inter through noto-sans to the bundled Noto CJK families', () => {
    // Neither Inter nor noto-sans covers CJK, so ja/ko/zh depend on
    // these four families being reachable. See apollo-core src/fonts/{JP,KR,SC,TC}.
    expect(typography).toMatch(
      /--font-sans:\s*Inter,\s*noto-sans,\s*"Noto Sans JP",\s*"Noto Sans KR",\s*"Noto Sans SC",\s*"Noto Sans TC",\s*system-ui,\s*sans-serif;/
    );
  });

  it('points every apollo-core sans token at --font-sans', () => {
    // Derived from apollo-core so a new token there fails here instead of
    // silently keeping the old stack.
    const core = readFileSync(
      resolve(__dirname, '../../../apollo-core/src/tokens/css/variables.css'),
      'utf8'
    );
    const sans = new Set(
      [...core.matchAll(/--(font-(?:[a-z0-9-]+-family|normal|title))\s*:/g)]
        .map((m) => m[1])
        .filter((t) => !t.startsWith('font-mono'))
    );

    expect(sans.size).toBeGreaterThan(20);
    for (const token of sans) {
      expect(typography).toContain(`--${token}: var(--font-sans);`);
    }
  });

  it('leaves monospace tokens alone', () => {
    expect(typography).not.toContain('--font-mono');
  });

  it('keeps typography.ts fontFamily.base in sync with --font-sans', () => {
    const cssStack = /--font-sans:\s*([^;]+);/.exec(typography)?.[1];

    expect(normalize(fontFamily.base)).toBe(normalize(cssStack ?? ''));
  });

  it('sets font-family in a repeated-class rule that outranks .apollo-design', () => {
    expect(typography).not.toMatch(/\n\s*font-family:/);
    expect(css).toMatch(
      /body\.future-dark\.future-dark,\s*\.future-dark\.future-dark,\s*body\.future-light\.future-light,\s*\.future-light\.future-light\s*\{\s*font-family:\s*var\(--font-sans\);\s*\}/
    );
  });
});

describe('tabs theme tokens', () => {
  // Declarations-level assertions: jsdom does not resolve custom properties
  // through theme class selectors, so parse the blocks the browser would apply.
  // The lookbehind rejects a selector line that continues a longer list (the
  // shared six-theme block ends with the same two Future lines), so each
  // family regex only matches a rule that starts with that family.
  const blockBody = (selector: RegExp) =>
    [...css.matchAll(new RegExp(`(?<!,\\s)${selector.source}\\s*\\{([^}]+)\\}`, 'g'))].map(
      (m) => m[1]
    );

  const root = blockBody(/:root/)[0] ?? '';
  const shared =
    blockBody(
      /body\.light,\s*\.light:not\(\.react-flow\),\s*body\.light-hc,\s*\.light-hc,\s*body\.dark,\s*\.dark:not\(\.react-flow\),\s*body\.dark-hc,\s*\.dark-hc,\s*body\.future-dark,\s*\.future-dark,\s*body\.future-light,\s*\.future-light/
    )[0] ?? '';
  const classicLight =
    blockBody(/body\.light,\s*\.light:not\(\.react-flow\),\s*body\.light-hc,\s*\.light-hc/)[0] ??
    '';
  const classicDark =
    blockBody(/body\.dark,\s*\.dark:not\(\.react-flow\),\s*body\.dark-hc,\s*\.dark-hc/)[0] ?? '';
  const future =
    blockBody(/body\.future-dark,\s*\.future-dark,\s*body\.future-light,\s*\.future-light/).find(
      (b) => b.includes('--tabs-active-shadow')
    ) ?? '';

  it('finds every theme block', () => {
    for (const block of [root, shared, classicLight, classicDark, future]) {
      expect(block).not.toBe('');
    }
  });

  it('declares the variable TabsTrigger consumes', () => {
    const tabs = readFileSync(resolve(__dirname, '../components/ui/tabs.tsx'), 'utf8');
    expect(tabs).toContain('data-[state=active]:shadow-(--tabs-active-shadow)');
    expect(tabs).not.toContain('data-[state=active]:shadow-sm');
  });

  it('keeps the box-shadow stack valid with no theme class', () => {
    // An unset variable would invalidate box-shadow, taking the focus ring
    // with it. The root default is a transparent no-op shadow.
    expect(root).toContain('--tabs-active-shadow: 0 0 #0000;');
  });

  it('outlines the active pill with the input border color in classic themes', () => {
    // Same token as input and panel borders; drawn in the shadow slot so a
    // consumer shadow-none override keeps working.
    expect(shared).toContain('--tabs-active-shadow: 0 0 0 1px var(--input);');
    expect(classicLight).not.toContain('--tabs-active-shadow');
    expect(classicDark).not.toContain('--tabs-active-shadow');
  });

  it('renders the active pill flat in the Future family', () => {
    expect(future).toContain('--tabs-active-shadow: 0 0 #0000;');
  });

  it('gives the classic light track contrast via the overlay surface', () => {
    // apollo-core's classic light raised surface is the same white as the
    // page, so the shared --muted mapping renders white on white there.
    expect(shared).toContain('--muted: var(--surface-raised);');
    expect(classicLight).toContain('--muted: var(--surface-overlay);');
    expect(future).toContain('--muted: var(--surface-overlay);');
  });

  it('leaves the classic dark --muted mapping alone', () => {
    expect(classicDark).not.toContain('--muted:');
  });
});

describe('theme-aware scrollbars', () => {
  const block = /\.future-dark,\s*\.dark,\s*\.dark-hc \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';

  it('sets the standard, inherited properties on the theme classes', () => {
    expect(block).toContain('scrollbar-width: thin;');
    expect(block).toContain('scrollbar-color: var(--color-border) transparent;');
  });

  it('keeps the WebKit descendant rules out of browsers that implement scrollbar-color', () => {
    // `.dark *::-webkit-scrollbar` costs an ancestor walk per element on every recalc (MST-17369),
    // and Chrome 121+ ignores it anyway once scrollbar-color is set.
    const webkit = block.indexOf('::-webkit-scrollbar');
    const guard = block.indexOf('@supports not (scrollbar-color: auto)');
    expect(guard).toBeGreaterThan(-1);
    expect(webkit).toBeGreaterThan(guard);
    expect(css.match(/& \*::-webkit-scrollbar/g)).toHaveLength(4);
  });
});

describe('host Material shield', () => {
  const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');
  const marker = css.indexOf('/* Host Material shield');
  const before = marker === -1 ? '' : stripComments(css.slice(0, marker));

  // The shield is the contiguous run of top-level `.mat-typography` rules after the marker.
  const rules: { selector: string; body: string }[] = [];
  if (marker !== -1) {
    const rest = stripComments(css.slice(marker));
    const rule = /([^{}]+)\{([^{}]*)\}/g;
    let match: RegExpExecArray | null = rule.exec(rest);
    while (match) {
      const selector = match[1].trim();
      if (!selector.startsWith('.mat-typography')) break;
      rules.push({ selector, body: match[2] });
      match = rule.exec(rest);
    }
  }
  const shield = rules.map((r) => `${r.selector} {${r.body}}`).join('\n');
  const topLevelSelectors = (selector: string) =>
    selector
      .replace(/:(is|where)\([^)]*\)/g, ':$1()')
      .split(',')
      .map((s) => s.trim());

  const roots = ['dialog-content', 'sheet-content', 'alert-dialog-content', 'drawer-content'];
  const slots = [
    'dialog-title',
    'sheet-title',
    'alert-dialog-title',
    'drawer-title',
    'dialog-takeover-title',
    'accordion-header',
    'form-section-header',
    'alert-title',
  ];
  const rootList = roots.map((r) => String.raw`\[data-slot="${r}"\]`).join(String.raw`,\s*`);
  const insideRoots = (element: string) =>
    new RegExp(String.raw`\.mat-typography\s+:is\(\s*${rootList}\s*\)\s+:where\(${element}\)`);

  it('ships in the consumer stylesheet', () => {
    expect(marker).toBeGreaterThan(-1);
    expect(rules.length).toBeGreaterThan(0);
  });

  it('is unlayered so it can outrank the unlayered Material rules', () => {
    const depth = (before.match(/\{/g)?.length ?? 0) - (before.match(/\}/g)?.length ?? 0);
    expect(depth).toBe(0);
  });

  it('only matches inside a Material host', () => {
    for (const { selector } of rules) {
      for (const s of topLevelSelectors(selector)) {
        expect(s.startsWith('.mat-typography')).toBe(true);
      }
    }
  });

  it.each(slots)('covers the %s slot', (slot) => {
    expect(shield).toMatch(new RegExp(String.raw`\.mat-typography[^{]*\[data-slot="${slot}"\]`));
  });

  it('resets paragraph margins and heading fonts inside every overlay root', () => {
    expect(shield).toMatch(insideRoots('p'));
    expect(shield).toMatch(insideRoots('h1, h2, h3, h4, h5, h6'));
  });

  it('restores each title with its own line-height and tracking', () => {
    const titleRules = rules.filter((r) => r.selector.includes('-title'));
    const resetIndex = rules.findIndex((r) => r.selector.includes(':where(h1'));
    for (const rule of titleRules) {
      expect(rules.indexOf(rule)).toBeGreaterThan(resetIndex);
    }
    expect(shield).toMatch(/\[data-slot="drawer-title"\]\) \{\s*line-height: 1;/);
    expect(shield).toMatch(
      /\[data-slot="drawer-title"\] \{\s*letter-spacing: var\(--tracking-tight\);/
    );
    expect(shield).toMatch(
      /\[data-slot="dialog-takeover-title"\] \{[^}]*font-size: var\(--text-sm\);/
    );
    expect(shield).toMatch(/\[data-slot="alert-title"\] \{[^}]*font-size: var\(--text-xs\);/);
  });

  it('uses theme tokens, no absolute length literals or !important', () => {
    expect(shield).not.toContain('!important');
    expect(shield).not.toMatch(/\b\d+(\.\d+)?(px|rem|em)\b/);
    expect(shield).toMatch(/font-family: var\(--font-sans\)/);
    expect(shield).toMatch(/font-size: var\(--text-lg\)/);
    expect(shield).toMatch(/font-weight: var\(--font-weight-semibold\)/);
    expect(shield).toMatch(/letter-spacing: var\(--tracking-normal\)/);
  });
});

describe('tailwind.consumer.css cartographer theme', () => {
  const block = /\n\.cartographer \{([^}]*)\}/.exec(css)?.[1] ?? '';

  it('only aliases Wind tokens to Cartographer variables', () => {
    const values = [...block.matchAll(/--[\w-]+:\s*([^;]+);/g)].map(([, value]) => value);
    expect(values.length).toBeGreaterThan(0);
    expect(values.filter((value) => !/^var\(--[\w-]+\)$/.test(value))).toEqual([]);
  });

  it('never points a token at its own name', () => {
    const cycles = [...block.matchAll(/(--[\w-]+):\s*var\((--[\w-]+)\)/g)].filter(
      ([, name, target]) => name === target
    );
    expect(cycles).toEqual([]);
  });
});

describe('decision text tokens follow the nearest theme boundary', () => {
  const blocks = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]+)\{([^{}]*)\}/g)]
    .map(([, selector, body]) => ({ selector: selector.trim(), body }))
    .filter(({ selector }) => /^[\w\s.,:()-]+$/.test(selector));

  const resolve = (html: string, token: string) => {
    document.body.className = '';
    document.body.innerHTML = html;
    const hostClass = /^<body class="([^"]*)">/.exec(html)?.[1];
    if (hostClass) document.body.className = hostClass;
    let node: Element | null = document.querySelector('#target');
    while (node) {
      const current = node;
      const declared = blocks
        .filter(({ selector }) => current.matches(selector))
        .map(({ body }) => new RegExp(`${token}:\\s*([^;]+);`).exec(body)?.[1])
        .filter((value) => value !== undefined);
      if (declared.length > 0) return declared[declared.length - 1];
      node = node.parentElement;
    }
    return undefined;
  };

  it.each([
    ['light', 'dark', 'var(--color-purple-600)'],
    ['light-hc', 'future-dark', 'var(--color-purple-600)'],
    ['future-light', 'dark-hc', 'var(--color-purple-600)'],
    ['dark', 'light', 'var(--color-purple-300)'],
    ['future-dark', 'future-light', 'var(--color-purple-300)'],
    ['cartographer', 'dark', 'var(--chart-purple)'],
  ])('a %s view in a %s host paints outputs %s', (view, host, hue) => {
    expect(
      resolve(
        `<body class="${host}"><div class="${view}"><span id="target"></span></div>`,
        '--sentence-output-hue'
      )
    ).toBe(hue);
  });

  it('a table embedded in a light graph inside a dark host keeps the graph hue', () => {
    expect(
      resolve(
        '<body class="dark"><div class="light"><div><section><span id="target"></span></section></div></div>',
        '--sentence-output-hue'
      )
    ).toBe('var(--color-purple-600)');
  });

  it.each([
    ['light', 'future-dark', 'var(--color-background-secondary)'],
    ['future-light', 'dark', 'var(--color-background)'],
    ['cartographer', 'future-light', 'var(--bg-secondary)'],
  ])('a %s view in a %s host frames on %s', (view, host, surface) => {
    expect(
      resolve(
        `<body class="${host}"><div class="${view}"><span id="target"></span></div>`,
        '--sentence-surface'
      )
    ).toBe(surface);
  });

  it("a cartographer view in a Future host fills inputs from Cartographer's surface", () => {
    expect(
      resolve(
        '<body class="future-light"><div class="cartographer"><span id="target"></span></div>',
        '--surface-overlay'
      )
    ).toBe('var(--bg-secondary)');
  });

  it.each([
    'light',
    'light-hc',
    'dark',
    'dark-hc',
    'future-light',
    'future-dark',
    'wireframe',
    'vertex',
    'canvas',
    'cartographer',
  ])('the %s theme sets the decision text and checkbox tokens itself', (theme) => {
    document.body.className = '';
    document.body.innerHTML = `<span id="target" class="${theme}"></span>`;
    const target = document.querySelector('#target');
    for (const token of [
      '--sentence-output-hue',
      '--sentence-surface',
      '--foreground-accent',
      '--foreground-inverse',
      '--border-hover',
    ]) {
      const own = blocks.filter(
        ({ selector, body }) =>
          body.includes(`${token}:`) &&
          selector
            .split(',')
            .map((part) => part.trim())
            .some((part) => part !== ':root' && target?.matches(part))
      );
      expect(own.length).toBeGreaterThan(0);
    }
  });

  it.each([
    ['--foreground-accent', 'var(--ui-accent)'],
    ['--foreground-inverse', 'var(--button-primary-text)'],
    ['--border-hover', 'var(--border-emphasized)'],
  ])("a cartographer view in a future-dark host checks boxes with Cartographer's %s", (token, value) => {
    expect(
      resolve(
        '<body class="future-dark"><div class="cartographer"><span id="target"></span></div>',
        token
      )
    ).toBe(value);
  });

  it("a cartographer-only host backs dialogs with Cartographer's overlay", () => {
    expect(
      resolve('<body><div class="cartographer"><span id="target"></span></div>', '--color-curtain')
    ).toBe('var(--overlay-bg)');
  });
});
