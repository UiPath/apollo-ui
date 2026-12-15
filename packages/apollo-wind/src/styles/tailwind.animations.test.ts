import { describe, expect, it } from 'vitest';
import { buildTailwind as build, ruleBody as rule } from '../../tests/tailwind-compile';

describe('enter and exit animation utilities', () => {
  it('plays the enter and exit keyframes', async () => {
    const css = await build(['data-[state=open]:animate-in', 'animate-out']);
    expect(css).toContain('@keyframes apollo-enter');
    expect(css).toContain('@keyframes apollo-exit');
    expect(rule(css, '.animate-out')).toContain('animation: apollo-exit');
    expect(rule(css, '.data-\\[state\\=open\\]\\:animate-in')).toContain('apollo-enter');
  });

  it('turns them off for reduced motion outside any layer, for every variant', async () => {
    const css = await build(['data-[state=open]:animate-in']);
    const start = css.indexOf("[class~='animate-in']");
    expect(start).toBeGreaterThan(-1);
    // Unlayered: the rule sits after the utilities layer has closed, not inside it.
    const utilities = css.indexOf('@layer utilities');
    const layerEnd = css.indexOf('\n}\n', utilities);
    expect(start).toBeGreaterThan(layerEnd);
    expect(css.slice(css.lastIndexOf('@media', start), start)).toContain('prefers-reduced-motion');
    expect(css.slice(start)).toMatch(/\[class\*=':animate-in'\][^{]*{\s*animation: none/);
  });

  it.each([
    ['fade-in-0', '--tw-enter-opacity: calc(0 / 100)'],
    ['fade-out-0', '--tw-exit-opacity: calc(0 / 100)'],
    ['zoom-in-95', '--tw-enter-scale: calc(95 / 100)'],
    ['zoom-out-95', '--tw-exit-scale: calc(95 / 100)'],
    ['slide-in-from-top-2', '--tw-enter-translate-y: calc(2 * var(--spacing) * -1)'],
    ['slide-in-from-right-2', '--tw-enter-translate-x: calc(2 * var(--spacing))'],
    ['slide-in-from-right', '--tw-enter-translate-x: 100%'],
    ['slide-out-to-left', '--tw-exit-translate-x: -100%'],
    ['slide-out-to-left-1/2', '--tw-exit-translate-x: calc(1 / 2 * -100%)'],
    ['slide-in-from-top-[48%]', '--tw-enter-translate-y: calc(48% * -1)'],
  ])('%s sets %s', async (candidate, declaration) => {
    const css = await build([candidate]);
    expect(css.replace(/\s+/g, ' ')).toContain(declaration);
  });
});

describe('animate-glow-ring', () => {
  const keyframes = (css: string) => {
    const start = css.indexOf('@keyframes apollo-glow-ring');
    expect(start).toBeGreaterThan(-1);
    return css.slice(start, css.indexOf('\n}\n', start));
  };

  it('draws the ring on an ::after overlay from the host border edge', async () => {
    const css = await build(['animate-glow-ring']);
    const ring = rule(css, '.animate-glow-ring');
    expect(ring).toContain('&::after');
    expect(ring).toContain('position: absolute');
    expect(ring).toContain('inset: calc(-1 * var(--glow-border-width, 1px))');
    expect(ring).toContain('pointer-events: none');
    expect(ring).toContain('box-shadow: 0 0 0 var(--glow-spread, 8px)');
    expect(css.slice(css.indexOf('.animate-glow-ring {'))).toMatch(
      /opacity: 0;\s*animation: apollo-glow-ring 2s infinite;/
    );
  });

  it('pulses only opacity', async () => {
    const frames = keyframes(await build(['animate-glow-ring']));
    expect(frames).toContain('opacity');
    expect(frames).not.toContain('box-shadow');
  });

  it('holds a static ring for reduced motion', async () => {
    const css = await build(['animate-glow-ring']);
    const start = css.indexOf('.animate-glow-ring::after', css.indexOf('prefers-reduced-motion'));
    expect(start).toBeGreaterThan(-1);
    const body = css.slice(start, css.indexOf('}', start));
    expect(body).toContain('animation: none');
    expect(body).toContain('opacity: 1');
    // No wider than a narrower ring the host set.
    expect(body).toContain('min(5px, var(--glow-spread, 8px))');
  });
});

describe('animate-glow-stroke', () => {
  it("rings an SVG shape with the glow ring's colour, width and pulse", async () => {
    const css = await build(['animate-glow-stroke']);
    const start = css.indexOf('.animate-glow-stroke {');
    expect(start).toBeGreaterThan(-1);
    // Read to the animation, past the `@supports` block Tailwind wraps the color-mix in.
    const ring = css.slice(start, css.indexOf('animation:', start));
    expect(ring).toContain('fill: none');
    expect(ring).toMatch(
      /stroke: color-mix\(\s*in srgb,\s*var\(--glow-color, var\(--brand, currentColor\)\) var\(--glow-strength, 40%\)/
    );
    // Centred on the path, so twice the ring's width; the shape's own fill hides the inner half.
    expect(ring).toContain('stroke-width: calc(2 * var(--glow-spread, 8px))');
    expect(css.slice(start)).toMatch(/opacity: 0;\s*animation: apollo-glow-ring 2s infinite;/);
  });

  it('holds a static ring for reduced motion', async () => {
    const css = await build(['animate-glow-stroke']);
    const start = css.indexOf('.animate-glow-stroke', css.indexOf('prefers-reduced-motion'));
    expect(start).toBeGreaterThan(-1);
    const body = css.slice(start, css.indexOf('}', start));
    expect(body).toContain('animation: none');
    expect(body).toContain('opacity: 1');
    // No wider than a narrower ring the host set, as `animate-glow-ring`.
    expect(body).toContain('stroke-width: calc(2 * min(5px, var(--glow-spread, 8px)))');
  });
});
