import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ValueChecklist } from './ValueChecklist';

const renderChecklist = (checked: readonly string[], locked?: string) => {
  const onToggle = vi.fn();
  render(
    <ValueChecklist
      listed={['"web"', '"app"']}
      checked={checked}
      notAllowed={[]}
      notAllowedLabel="Not allowed"
      onToggle={onToggle}
      locked={locked}
      onAdd={undefined}
      adding=""
      onAddingChange={() => undefined}
      addLabel="Add value"
      focused={undefined}
      focusRef={() => undefined}
      label="channel"
      describedBy={undefined}
      keyShortcuts={undefined}
      dataTestId="checklist"
    />
  );
  return onToggle;
};

describe('ValueChecklist', () => {
  afterEach(cleanup);

  it('keeps a locked value checked and reads it as disabled', async () => {
    const onToggle = renderChecklist(['"web"'], '"web"');
    const web = screen.getByRole('checkbox', { name: '"web"' });
    expect(web.getAttribute('aria-disabled')).toBe('true');
    await userEvent.click(web);
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('toggles a value that is not locked', async () => {
    const onToggle = renderChecklist(['"web"'], '"web"');
    await userEvent.click(screen.getByRole('checkbox', { name: '"app"' }));
    expect(onToggle).toHaveBeenCalledWith('"app"', true);
  });
});
