import { afterEach, describe, expect, it } from 'vitest';

import {
  buttonPaddingX,
  compactOnly,
  controlHeight,
  controlPaddingX,
  controlPaddingY,
  dialogPadding,
  headerHeight,
  headerPaddingY,
  hostIsCompact,
  iconSize,
  rowHeight,
  rowPaddingX,
  rowPaddingY,
  toolbarButtonSize,
  toolbarIconSize,
  trimmed,
} from './densityVars';

describe('densityVars', () => {
  afterEach(() => document.body.removeAttribute('data-density'));

  it.each([
    [controlHeight, 'control-height'],
    [controlPaddingX, 'control-padding-x'],
    [buttonPaddingX, 'button-padding-x'],
    [rowPaddingX, 'row-padding-x'],
    [rowHeight, 'row-height'],
    [rowPaddingY, 'row-padding-y'],
    [headerHeight, 'header-height'],
    [iconSize, 'icon-size'],
    [toolbarButtonSize, 'toolbar-button-size'],
    [toolbarIconSize, 'toolbar-icon-size'],
    [dialogPadding, 'dialog-padding'],
  ])('clamps to the old value and uses it as the fallback (%#: --apollo-%s)', (helper, name) => {
    expect(helper('40px')).toBe(`min(40px, var(--apollo-${name}, 40px))`);
  });

  it('removes from a padding half of what the box must lose', () => {
    expect(controlPaddingY('12px', '40px')).toBe(
      'max(0px, calc(12px - max(0px, 40px - var(--apollo-control-height, 40px)) / 2))'
    );
    expect(headerPaddingY('10px', '40px')).toBe(
      'max(0px, calc(10px - max(0px, 40px - var(--apollo-header-height, 40px)) / 2))'
    );
  });

  it('keeps trimmed for paddings', () => {
    expect(trimmed('8px')).toBe('calc(8px - 1 * var(--apollo-control-trim, 0px))');
  });

  it('gives compact-only styles only when the body asks for compact density', () => {
    expect(hostIsCompact()).toBe(false);
    expect(compactOnly({ minHeight: '1px' })).toEqual({});
    document.body.setAttribute('data-density', 'compact');
    expect(hostIsCompact()).toBe(true);
    expect(compactOnly({ minHeight: '1px' })).toEqual({ minHeight: '1px' });
  });
});
