import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateUuid } from './generate-uuid';

describe('generateUuid', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('builds a v4 UUID from getRandomValues without crypto.randomUUID (insecure contexts)', () => {
    // Single-digit bytes need padding; 0xff at 6 and 8 exercises both version and variant masks.
    const getRandomValues = vi.fn((bytes: Uint8Array) => {
      bytes.set([0, 1, 2, 3, 4, 5, 0xff, 7, 0xff, 9, 10, 11, 12, 13, 14, 15]);
      return bytes;
    });
    vi.stubGlobal('crypto', { getRandomValues });

    expect(generateUuid()).toBe('00010203-0405-4f07-bf09-0a0b0c0d0e0f');
    expect(getRandomValues).toHaveBeenCalledTimes(1);
  });
});
