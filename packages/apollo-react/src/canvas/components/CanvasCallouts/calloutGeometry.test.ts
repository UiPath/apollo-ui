import { describe, expect, it } from 'vitest';
import { clampCardCenter, getCalloutScale, getCardSize, isCalloutShown } from './calloutGeometry';

const CANVAS = { width: 1600, height: 900 };
const SMALL = { x: 0, y: 0, width: 200, height: 100 };

describe('getCalloutScale', () => {
  it('follows the zoom of the canvas', () => {
    expect(getCalloutScale(SMALL, 0.4, CANVAS)).toBeCloseTo(1);
    expect(getCalloutScale(SMALL, 0.5, CANVAS)).toBeCloseTo(1.25);
  });

  it('does not go below the smallest scale on a very small diagram', () => {
    expect(getCalloutScale(SMALL, 0.1, CANVAS)).toBe(0.8);
  });

  it('stops at the largest scale', () => {
    expect(getCalloutScale(SMALL, 2, CANVAS)).toBe(1.4);
  });

  it('keeps a wide source inside the largest card, even below the smallest scale', () => {
    // 608 px less the padding on both sides.
    expect(getCalloutScale({ ...SMALL, width: 1056 }, 0.4, CANVAS)).toBe(0.5);
  });

  it('takes a share of a small canvas at most', () => {
    // 60% of 400 px less the padding on both sides.
    const canvas = { width: 400, height: 900 };
    expect(getCalloutScale({ ...SMALL, width: 320 }, 0.4, canvas)).toBe(0.5);
  });
});

describe('getCardSize', () => {
  it('adds the header and the padding to the source', () => {
    expect(getCardSize(SMALL, 1)).toEqual({ width: 280, height: 188 });
  });

  it('keeps room for the header around a very small source', () => {
    expect(getCardSize({ x: 0, y: 0, width: 30, height: 30 }, 1)).toEqual({
      width: 112,
      height: 118,
    });
  });
});

describe('isCalloutShown', () => {
  it('hides a callout that shows its source less than 1.15 times larger', () => {
    expect(isCalloutShown(1.15, 1)).toBe(true);
    expect(isCalloutShown(1.14, 1)).toBe(false);
  });
});

describe('clampCardCenter', () => {
  const card = { width: 200, height: 100 };

  it('keeps the whole card inside the canvas', () => {
    expect(clampCardCenter({ x: -50, y: 2000 }, card, CANVAS)).toEqual({ x: 104, y: 846 });
    expect(clampCardCenter({ x: 800, y: 450 }, card, CANVAS)).toEqual({ x: 800, y: 450 });
  });

  it('starts a card larger than the canvas at the top left', () => {
    const canvas = { width: 100, height: 50 };
    expect(clampCardCenter({ x: 0, y: 0 }, card, canvas)).toEqual({ x: 104, y: 54 });
  });
});
