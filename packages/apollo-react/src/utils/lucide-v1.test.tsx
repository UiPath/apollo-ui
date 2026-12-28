import { render } from '@testing-library/react';
import * as lucideV1 from 'lucide-react-v1';
import { describe, expect, it, vi } from 'vitest';

import { getIcon } from '../canvas/utils/icon-registry';
import { getLucideIcon, resolveLucideIconName } from './lucide';

// Runs the by-name lookups against a real lucide 1.x build, which hosts may resolve instead.
vi.mock('lucide-react', () => import('lucide-react-v1'));

// Brand logos that lucide 1.x removed without an alias.
const REMOVED_IN_V1 = [
  'Chromium',
  'Codepen',
  'Codesandbox',
  'Dribbble',
  'Facebook',
  'Figma',
  'Framer',
  'Github',
  'Gitlab',
  'Instagram',
  'Linkedin',
  'Pocket',
  'RailSymbol',
  'Slack',
  'Trello',
  'Twitch',
  'Twitter',
  'Youtube',
];

const markup = (Icon: ReturnType<typeof getIcon>) =>
  render(<Icon w={24} h={24} />).container.innerHTML;

describe('lucide 1.x lookups', () => {
  it('uses the 1.x build, where renamed icons are missing from the icons map', () => {
    expect(getLucideIcon('trash-2')).toBe(lucideV1.Trash2);
    expect(lucideV1.icons).not.toHaveProperty('Trash2');
  });

  it.each([
    ['circle-alert', lucideV1.CircleAlert],
    ['triangle-alert', lucideV1.TriangleAlert],
    ['trash-2', lucideV1.Trash2],
    ['star', lucideV1.Star],
  ])('getIcon draws %s', (id, Expected) => {
    const { container } = render(<Expected width={24} height={24} />);
    expect(markup(getIcon(id))).toBe(container.innerHTML);
    expect(markup(getIcon(id))).not.toBe(markup(getIcon()));
  });

  it.each([
    'not-a-lucide-icon',
    'LucideProvider',
    'lucide-provider',
    'Icon',
    'github',
  ])('getIcon falls back to Box for %s', (id) => {
    const { container } = render(<lucideV1.Box width={24} height={24} />);
    expect(markup(getIcon(id))).toBe(container.innerHTML);
  });

  it.each([
    'LucideProvider',
    'lucide-provider',
    'useLucideContext',
    'createLucideIcon',
    'icons',
  ])('does not resolve the non-icon export %s', (name) => {
    expect(resolveLucideIconName(name)).toBeUndefined();
  });

  it('resolves every icon in the 0.x icons map except the removed brand logos', async () => {
    const { icons } = await vi.importActual<typeof import('lucide-react')>('lucide-react');
    const unresolved = Object.keys(icons).filter((name) => !resolveLucideIconName(name));
    expect(unresolved.sort()).toEqual(REMOVED_IN_V1);
  });
});
