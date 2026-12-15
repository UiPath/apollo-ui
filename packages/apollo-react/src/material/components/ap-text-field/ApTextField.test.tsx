import { ThemeProvider } from '@mui/material/styles';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { apolloMaterialUiThemeLight } from '../../theme';
import { ApTextField } from './ApTextField';
import type { TextFieldSize } from './ApTextField.types';

/**
 * The declarations of the `sx` rule of the field root for its input: `.css-x .MuiInputBase-input`.
 * The last value of each property wins.
 */
const inputRule = (size: TextFieldSize): Record<string, string> => {
  const { container } = render(
    <ThemeProvider theme={apolloMaterialUiThemeLight}>
      <ApTextField label="Name" size={size} value="Untitled section 1" />
    </ThemeProvider>
  );
  const root = container.querySelector<HTMLElement>('.MuiTextField-root');
  const emotionClass = [...(root?.classList ?? [])].find((name) => name.startsWith('css-'));
  if (!emotionClass) throw new Error('the field root has no emotion class');
  const css = [...document.querySelectorAll('style')].map((style) => style.textContent).join('\n');
  const declarations: Record<string, string> = {};
  for (const [, body] of css.matchAll(
    new RegExp(`\\.${emotionClass} \\.MuiInputBase-input\\{([^}]*)\\}`, 'g')
  )) {
    for (const [, name, value] of body.matchAll(/(?:^|;)\s*([a-z-]+):([^;]+)/g)) {
      declarations[name] = value.trim();
    }
  }
  return declarations;
};

describe('ApTextField density', () => {
  afterEach(cleanup);

  it('keeps the small input paddings of the theme without a host, and holds the text line in a compact host', () => {
    const rule = inputRule('small');
    expect(rule.height).toBe('0px');
    // Without a host the variables are not set: max(11.38px, 0px) and max(12px, 0px), the theme values.
    // Studio Desktop (24px control, 4px trim): max(3.38px, 12px) and max(4px, 12px), so the box is 24px.
    expect(rule['padding-top']).toBe(
      'max(max(0px, calc(11.38px - max(0px, 40px - var(--apollo-control-height, 40px)) / 2)), calc(var(--apollo-control-height, 0px) / 2))'
    );
    expect(rule['padding-bottom']).toBe(
      'max(max(0px, calc(12px - max(0px, 40px - var(--apollo-control-height, 40px)) / 2)), calc(var(--apollo-control-height, 0px) / 2))'
    );
  });

  it('does not change the paddings of the tall input, which has a height of its own', () => {
    const rule = inputRule('tall');
    expect(rule.height).toBeUndefined();
    expect(rule['padding-top']).toBeUndefined();
    expect(rule['padding-bottom']).toBeUndefined();
  });
});
