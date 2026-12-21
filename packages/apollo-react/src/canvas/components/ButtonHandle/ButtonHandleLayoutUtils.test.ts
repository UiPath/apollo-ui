import { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it } from 'vitest';
import { getInwardHandleLayout } from './ButtonHandleLayoutUtils';

describe('getInwardHandleLayout', () => {
  it('overlaps the default notch by half its width', () => {
    expect(getInwardHandleLayout(Position.Right, 'input').notchStyle).toEqual({ marginRight: -4 });
    expect(getInwardHandleLayout(Position.Left, 'output').notchStyle).toEqual({ marginLeft: -6 });
  });

  it('centres a styled notch on the label edge, whatever the handle type', () => {
    expect(getInwardHandleLayout(Position.Right, 'input', true).notchStyle).toEqual({
      marginRight: -7,
    });
    expect(getInwardHandleLayout(Position.Top, 'output', true).notchStyle).toEqual({
      marginTop: -7,
    });
  });
});
