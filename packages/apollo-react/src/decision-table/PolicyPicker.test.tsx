import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { PolicyGroup } from './PolicyPicker';
import { PolicyPicker } from './PolicyPicker';

afterEach(cleanup);

const groupsWith = (summary?: string): PolicyGroup[] => [
  {
    id: 'g',
    options: [
      {
        kind: 'option',
        value: 'x',
        code: 'X',
        label: 'Ex',
        ...(summary === undefined ? {} : { summary }),
        note: { kind: 'hint', text: '' },
      },
    ],
  },
];

describe('PolicyPicker trigger', () => {
  it.each([
    ['its summary', 'ex words', 'ex words'],
    ['its label without a summary', undefined, 'Ex'],
  ])('shows the picked option with %s', (_, summary, text) => {
    render(
      <PolicyPicker
        value="x"
        groups={groupsWith(summary)}
        onChange={() => {}}
        label="P"
        dataTestId="t"
      />
    );
    expect(screen.getByTestId('t-policy').textContent).toBe(text);
    expect(screen.getByTestId('t-policy')).toHaveAccessibleName(`${text}, P`);
  });
});

describe('PolicyPicker trigger chip', () => {
  it('is a quiet text button with a focus ring', () => {
    render(
      <PolicyPicker
        value="x"
        groups={groupsWith('ex words')}
        onChange={() => {}}
        label="P"
        dataTestId="t"
      />
    );
    const classes = screen.getByTestId('t-policy').className.split(' ');
    expect(classes).toEqual(
      expect.arrayContaining([
        'h-6',
        'text-xs',
        'text-foreground-de-emp',
        'focus-visible:ring-1',
        'focus-visible:ring-primary',
      ])
    );
    expect(classes).not.toContain('border');
  });
});
