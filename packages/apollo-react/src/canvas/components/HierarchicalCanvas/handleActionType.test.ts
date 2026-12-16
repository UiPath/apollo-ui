import { describe, expect, it } from 'vitest';
import { getHandleActionType } from './handleActionType';

describe('getHandleActionType', () => {
  it("follows the event's type, whatever the handle's kind", () => {
    expect(getHandleActionType({ type: 'target', handleType: 'artifact' })).toBe('target');
    expect(getHandleActionType({ type: 'target', handleType: 'output' })).toBe('target');
    expect(getHandleActionType({ type: 'source', handleType: 'input' })).toBe('source');
  });

  it('falls back to the handle kind for an event without a type', () => {
    expect(getHandleActionType({ handleType: 'input' })).toBe('target');
    expect(getHandleActionType({ handleType: 'output' })).toBe('source');
    expect(getHandleActionType({ handleType: 'artifact' })).toBe('source');
  });
});
