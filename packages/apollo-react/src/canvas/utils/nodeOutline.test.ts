import { describe, expect, it } from 'vitest';
import { documentWave, outlineCut, outlineInset } from './nodeOutline';

describe('outlineInset', () => {
  it('is zero for shapes it does not know', () => {
    expect(outlineInset('container', 240, 64, 'top', 4)).toBe(0);
    expect(outlineInset('container', 240, 64, 'left', 4)).toBe(0);
  });

  it("follows BaseNode's rounded corners, a third of the short side", () => {
    for (const shape of ['rectangle', 'square', undefined] as const) {
      const r = 64 / 3;
      expect(outlineInset(shape, 288, 64, 'top', 144)).toBe(0);
      expect(outlineInset(shape, 288, 64, 'top', r)).toBe(0);
      expect(outlineInset(shape, 288, 64, 'left', 32)).toBe(0);
      expect(outlineInset(shape, 288, 64, 'top', 0)).toBeCloseTo(r);
      // Copilot's case: a side line 4px above the bottom corner.
      expect(outlineInset(shape, 288, 64, 'right', 60)).toBeCloseTo(
        r - Math.sqrt(r ** 2 - (r - 4) ** 2)
      );
    }
  });

  it('follows a circle stretched wide as an ellipse', () => {
    expect(outlineInset('circle', 96, 96, 'top', 48)).toBe(0);
    expect(outlineInset('circle', 96, 96, 'right', 16)).toBeCloseTo(
      48 - Math.sqrt(48 ** 2 - 32 ** 2)
    );
    // 192 by 96: semi-axes 96 across and 48 down.
    expect(outlineInset('circle', 192, 96, 'right', 16)).toBeCloseTo(
      96 * (1 - Math.sqrt(1 - (32 / 48) ** 2))
    );
    expect(outlineInset('circle', 192, 96, 'top', 48)).toBeCloseTo(
      48 * (1 - Math.sqrt(1 - (48 / 96) ** 2))
    );
    expect(outlineInset('circle', 192, 96, 'left', 48)).toBe(0);
  });

  it('follows a pill round its ends', () => {
    expect(outlineInset('pill', 240, 64, 'top', 120)).toBe(0);
    expect(outlineInset('pill', 240, 64, 'top', 32)).toBe(0);
    expect(outlineInset('pill', 240, 64, 'top', 0)).toBe(32);
    expect(outlineInset('pill', 240, 64, 'bottom', 224)).toBeCloseTo(
      32 - Math.sqrt(32 ** 2 - 16 ** 2)
    );
    expect(outlineInset('pill', 240, 64, 'left', 32)).toBe(0);
    expect(outlineInset('pill', 240, 64, 'right', 16)).toBeCloseTo(
      32 - Math.sqrt(32 ** 2 - 16 ** 2)
    );
  });

  it('follows the clipped corners, top left and bottom right only', () => {
    const cut = outlineCut(64);
    expect(outlineInset('clipped', 224, 64, 'top', 0)).toBe(cut);
    expect(outlineInset('clipped', 224, 64, 'top', cut)).toBe(0);
    expect(outlineInset('clipped', 224, 64, 'left', 8)).toBe(cut - 8);
    expect(outlineInset('clipped', 224, 64, 'bottom', 224)).toBe(cut);
    expect(outlineInset('clipped', 224, 64, 'bottom', 0)).toBe(0);
    expect(outlineInset('clipped', 224, 64, 'right', 64 - 8)).toBe(cut - 8);
    expect(outlineInset('clipped', 224, 64, 'right', 8)).toBe(0);
  });

  it("follows the document's wave along its bottom and up its sides", () => {
    const [w, h] = [224, 64];
    const sample = (t: number, [p0, p1, p2, p3]: ReturnType<typeof documentWave>[number]) => {
      const u = 1 - t;
      const mix = (k: 'x' | 'y') =>
        u ** 3 * p0[k] + 3 * u ** 2 * t * p1[k] + 3 * u * t ** 2 * p2[k] + t ** 3 * p3[k];
      return { x: mix('x'), y: mix('y') };
    };
    const [fall, rise] = documentWave(w, h);
    for (const segment of [fall, rise]) {
      for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        const p = sample(t, segment);
        expect(outlineInset('document', w, h, 'bottom', p.x)).toBeCloseTo(h - p.y, 3);
      }
    }
    // The trough touches the stroke line, the right side's foot sits a wave higher.
    expect(outlineInset('document', w, h, 'bottom', w * 0.2)).toBeCloseTo(0.5);
    expect(outlineInset('document', w, h, 'bottom', w)).toBeGreaterThan(10);
    // Straight sides down to where the wave starts, then curving in.
    expect(outlineInset('document', w, h, 'right', 32)).toBe(0);
    expect(outlineInset('document', w, h, 'right', fall[0].y + 4)).toBeGreaterThan(0);
    expect(outlineInset('document', w, h, 'left', 32)).toBe(0);
    expect(outlineInset('document', w, h, 'top', 0)).toBe(0);
  });
});
