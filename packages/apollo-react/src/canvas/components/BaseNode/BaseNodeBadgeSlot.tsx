import { memo } from 'react';
import { NODE_BADGE_SIZE } from '../../constants';
import type { NodeShape } from '../../schema';
import { cx } from '../../utils/CssUtil';
import { getNodeBadgeInset } from './BaseNodeBadgeSlot.utils';

export interface BaseBadgeSlotProps {
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  shape?: NodeShape;
  /** Distance from the corner. Defaults to the inset for `shape`. */
  inset?: number;
  /** Widens along its edge, from the badge size, to hold several badges side by side. */
  grow?: boolean;
  children: React.ReactNode;
}

export const BaseBadgeSlot = memo(
  ({ position, shape, inset, grow, children }: BaseBadgeSlotProps) => {
    const offset = inset ?? getNodeBadgeInset(shape);
    const style: React.CSSProperties = {
      [grow ? 'minWidth' : 'width']: NODE_BADGE_SIZE,
      height: NODE_BADGE_SIZE,
    };
    switch (position) {
      case 'top-left':
        style.top = offset;
        style.left = offset;
        break;
      case 'top-right':
        style.top = offset;
        style.right = offset;
        break;
      case 'bottom-left':
        style.bottom = offset;
        style.left = offset;
        break;
      case 'bottom-right':
        style.bottom = offset;
        style.right = offset;
        break;
    }
    return (
      <div
        className={cx(
          'absolute flex items-center justify-center bg-transparent',
          grow && 'gap-0.5'
        )}
        style={style}
      >
        {children}
      </div>
    );
  }
);
