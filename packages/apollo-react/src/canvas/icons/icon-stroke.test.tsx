import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  FileSparklesCornerIcon,
  LayersArrowUpRightIcon,
  OrganizeIcon,
  ReturnToOriginIcon,
} from './index';

describe('icons that follow --apollo-icon-stroke-width', () => {
  // Fallbacks are each icon's own weight on lucide's 24px grid.
  it.each([
    ['LayersArrowUpRightIcon', LayersArrowUpRightIcon, 'var(--apollo-icon-stroke-width, 2)'],
    ['FileSparklesCornerIcon', FileSparklesCornerIcon, 'var(--apollo-icon-stroke-width, 2)'],
    [
      'ReturnToOriginIcon',
      ReturnToOriginIcon,
      'calc(var(--apollo-icon-stroke-width, 2) * 16 / 24)',
    ],
    ['OrganizeIcon', OrganizeIcon, 'calc(var(--apollo-icon-stroke-width, 1.8) * 20 / 24)'],
  ])('%s', (_name, Icon, width) => {
    const { container } = render(<Icon />);
    const widths = [...container.querySelectorAll('[stroke-width]')].map((el) =>
      el.getAttribute('stroke-width')
    );
    expect(widths[0]).toBe(width);
  });
});
