import { setupI18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@uipath/apollo-wind';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fireEvent,
  render,
  screen,
  type UserEvent,
  userEvent,
  waitFor,
} from '../../../utils/testing';
import type { ToolbarActionItem } from '../shared';
import { NodeToolbar } from './NodeToolbar';
import type { NodeToolbarConfig } from './NodeToolbar.types';

describe('NodeToolbar', () => {
  const mockAction1: ToolbarActionItem = {
    id: 'action-1',
    icon: 'edit',
    label: 'Edit',
    onAction: vi.fn(),
  };

  const mockAction2: ToolbarActionItem = {
    id: 'action-2',
    icon: 'delete',
    label: 'Delete',
    onAction: vi.fn(),
  };

  const mockPinnedAction: ToolbarActionItem = {
    id: 'pinned-action',
    icon: 'star',
    label: 'Star',
    isPinned: true,
    onAction: vi.fn(),
  };

  const mockDisabledAction: ToolbarActionItem = {
    id: 'disabled-action',
    icon: 'lock',
    label: 'Locked',
    disabled: true,
    onAction: vi.fn(),
  };

  const mockToggledAction: ToolbarActionItem = {
    id: 'toggled-action',
    icon: 'visibility',
    label: 'Toggle View',
    isToggled: true,
    color: '#4CAF50',
    onAction: vi.fn(),
  };

  const defaultConfig: NodeToolbarConfig = {
    actions: [mockAction1, mockAction2],
    position: 'top',
    align: 'end',
  };

  const defaultProps = {
    nodeId: 'test-node',
    config: defaultConfig,
    expanded: true,
  };

  describe('Display states', () => {
    it('should show all actions when expanded', () => {
      const configWithMixed: NodeToolbarConfig = {
        actions: [mockPinnedAction, mockAction1, mockAction2, mockToggledAction],
        position: 'top',
      };

      render(<NodeToolbar {...defaultProps} config={configWithMixed} expanded={true} />);

      expect(screen.getByLabelText('Star')).toBeInTheDocument();
      expect(screen.getByLabelText('Edit')).toBeInTheDocument();
      expect(screen.getByLabelText('Delete')).toBeInTheDocument();
      const toggleButton = screen.getByLabelText('Toggle View');
      expect(toggleButton).toBeInTheDocument();
      expect(toggleButton).toHaveAttribute('aria-pressed', 'true');
    });

    it('should show only pinned actions when not expanded', () => {
      const configWithMixed: NodeToolbarConfig = {
        actions: [mockPinnedAction, mockAction1, mockAction2],
        position: 'top',
      };

      render(<NodeToolbar {...defaultProps} config={configWithMixed} expanded={false} />);

      expect(screen.getByLabelText('Star')).toBeInTheDocument();
      expect(screen.queryByLabelText('Edit')).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Delete')).not.toBeInTheDocument();
    });

    it('should hide toolbar when not expanded and no pinned actions', () => {
      render(<NodeToolbar {...defaultProps} expanded={false} />);

      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
    });

    it('should hide all actions including pinned when hidden is true', () => {
      const configWithPinned: NodeToolbarConfig = {
        actions: [mockPinnedAction, mockAction1],
        position: 'top',
      };

      render(<NodeToolbar {...defaultProps} config={configWithPinned} hidden={true} />);

      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Star')).not.toBeInTheDocument();
    });
  });

  describe('Action interactions', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
      vi.clearAllMocks();
    });

    it('should call onAction when action button is clicked', async () => {
      render(<NodeToolbar {...defaultProps} />);

      await user.click(screen.getByLabelText('Edit'));

      // With the button pressed, for a panel to anchor to.
      expect(mockAction1.onAction).toHaveBeenCalledWith('test-node', expect.any(HTMLButtonElement));
    });

    it('should not call onAction when disabled action is clicked', async () => {
      const configWithDisabled: NodeToolbarConfig = {
        actions: [mockDisabledAction],
        position: 'top',
      };

      render(<NodeToolbar {...defaultProps} config={configWithDisabled} />);

      const disabledButton = screen.getByLabelText('Locked');
      expect(disabledButton).toHaveAttribute('aria-disabled', 'true');

      // Disabled button has pointer-events: none, so we verify it's disabled
      // rather than attempting to click it
      expect(mockDisabledAction.onAction).not.toHaveBeenCalled();
    });

    // A disabled button emits no pointer events, so its label tooltip only
    // survives if the trigger sits on a wrapper around it. Tooltip content
    // itself is unassertable here (the Radix tooltip is mocked out globally in
    // src/test/canvas-mocks.ts), so this guards the hover target instead.
    it('gives a disabled action a hover target so its tooltip still works', () => {
      const configWithDisabled: NodeToolbarConfig = {
        actions: [mockDisabledAction],
        position: 'top',
      };

      render(<NodeToolbar {...defaultProps} config={configWithDisabled} />);

      const hoverTarget = screen.getByTestId('toolbar-action-hover-target');
      expect(hoverTarget).toContainElement(screen.getByLabelText('Locked'));
    });

    it('does not wrap an enabled action, which is hoverable on its own', () => {
      render(<NodeToolbar {...defaultProps} />);

      expect(screen.queryByTestId('toolbar-action-hover-target')).not.toBeInTheDocument();
    });

    it('should call onAction with correct nodeId', async () => {
      const differentNodeId = 'different-node';
      render(<NodeToolbar {...defaultProps} nodeId={differentNodeId} />);

      await user.click(screen.getByLabelText('Delete'));

      expect(mockAction2.onAction).toHaveBeenCalledWith(differentNodeId, expect.anything());
    });
  });

  describe('test ids', () => {
    it('has none by default', () => {
      render(<NodeToolbar {...defaultProps} />);

      expect(screen.getByRole('toolbar')).not.toHaveAttribute('data-testid');
      expect(screen.getByLabelText('Edit')).not.toHaveAttribute('data-testid');
    });

    it('puts the config testId on the toolbar and each action testId on its button', async () => {
      const user = userEvent.setup();
      render(
        <NodeToolbar
          {...defaultProps}
          config={{
            actions: [{ ...mockAction1, testId: 'item-edit' }],
            overflowActions: [{ ...mockAction2, testId: 'item-delete' }],
            testId: 'toolbar',
          }}
        />
      );

      expect(screen.getByTestId('toolbar')).toHaveAttribute('role', 'toolbar');
      expect(screen.getByTestId('item-edit')).toBe(screen.getByLabelText('Edit'));

      await user.click(screen.getByLabelText('More options'));
      expect(screen.getByTestId('item-delete')).toHaveAttribute('role', 'menuitem');
    });
  });

  describe('Overflow menu', () => {
    let user: UserEvent;

    const overflowAction1: ToolbarActionItem = {
      id: 'overflow-1',
      icon: 'settings',
      label: 'Settings',
      onAction: vi.fn(),
    };

    const overflowAction2: ToolbarActionItem = {
      id: 'overflow-2',
      icon: 'info',
      label: 'Info',
      onAction: vi.fn(),
    };

    beforeEach(() => {
      user = userEvent.setup();
      vi.clearAllMocks();
    });

    it('names the overflow button and menu from the catalog, and lets the config override them', async () => {
      const i18n = setupI18n({
        locale: 'es',
        messages: { es: { 'canvas.toolbar.more_options': 'Más opciones' } },
      });
      const config: NodeToolbarConfig = {
        actions: [mockAction1],
        overflowActions: [overflowAction1],
        position: 'top',
      };
      const { rerender } = render(
        <I18nProvider i18n={i18n}>
          <NodeToolbar {...defaultProps} config={config} />
        </I18nProvider>
      );
      await user.click(screen.getByRole('button', { name: 'Más opciones' }));
      expect(screen.getByRole('menu', { name: 'Más opciones' })).toBeInTheDocument();

      rerender(
        <I18nProvider i18n={i18n}>
          <NodeToolbar {...defaultProps} config={{ ...config, overflowLabel: 'More' }} />
        </I18nProvider>
      );
      expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument();
      expect(screen.getByRole('menu', { name: 'More' })).toBeInTheDocument();
    });

    it('should render overflow button when overflowActions are provided and expanded', () => {
      const configWithOverflow: NodeToolbarConfig = {
        actions: [mockAction1],
        overflowActions: [overflowAction1, overflowAction2],
        position: 'top',
      };

      render(<NodeToolbar {...defaultProps} config={configWithOverflow} />);

      expect(screen.getByLabelText('More options')).toBeInTheDocument();
    });

    it('should not render overflow button when not expanded', () => {
      const configWithOverflow: NodeToolbarConfig = {
        actions: [mockPinnedAction],
        overflowActions: [overflowAction1],
        position: 'top',
      };

      render(<NodeToolbar {...defaultProps} config={configWithOverflow} expanded={false} />);

      expect(screen.queryByLabelText('More options')).not.toBeInTheDocument();
    });

    it('should not render overflow button when no overflowActions provided', () => {
      render(<NodeToolbar {...defaultProps} />);

      expect(screen.queryByLabelText('More options')).not.toBeInTheDocument();
    });

    it('should open dropdown menu when overflow button is clicked', async () => {
      const configWithOverflow: NodeToolbarConfig = {
        actions: [mockAction1],
        overflowActions: [overflowAction1, overflowAction2],
        position: 'top',
      };

      render(<NodeToolbar {...defaultProps} config={configWithOverflow} />);

      const overflowButton = screen.getByLabelText('More options');
      expect(overflowButton).toHaveAttribute('aria-expanded', 'false');

      await user.click(overflowButton);

      expect(overflowButton).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('menu')).toBeInTheDocument();
      expect(screen.getByText('Settings')).toBeInTheDocument();
      expect(screen.getByText('Info')).toBeInTheDocument();
    });

    it('marks an overflow item whose panel is open as expanded', async () => {
      const configWithOverflow: NodeToolbarConfig = {
        actions: [mockAction1],
        overflowActions: [{ ...overflowAction1, isExpanded: true }, overflowAction2],
        position: 'top',
      };

      render(<NodeToolbar {...defaultProps} config={configWithOverflow} />);
      await user.click(screen.getByLabelText('More options'));

      expect(screen.getByRole('menuitem', { name: 'Settings' })).toHaveAttribute(
        'aria-expanded',
        'true'
      );
      expect(screen.getByRole('menuitem', { name: 'Info' })).not.toHaveAttribute('aria-expanded');
    });

    it('should close dropdown menu when overflow button is clicked again', async () => {
      const configWithOverflow: NodeToolbarConfig = {
        actions: [mockAction1],
        overflowActions: [overflowAction1],
        position: 'top',
      };

      render(<NodeToolbar {...defaultProps} config={configWithOverflow} />);

      const overflowButton = screen.getByLabelText('More options');

      await user.click(overflowButton);
      expect(screen.getByRole('menu')).toBeInTheDocument();

      await user.click(overflowButton);
      await waitFor(() => {
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      });
    });

    it('closes on the first Escape from a menu item and returns focus to the button', async () => {
      const onKeyDown = vi.fn();
      document.addEventListener('keydown', onKeyDown);
      render(
        <NodeToolbar
          {...defaultProps}
          config={{ ...defaultConfig, overflowActions: [overflowAction1, overflowAction2] }}
        />
      );
      const overflowButton = screen.getByLabelText('More options');
      overflowButton.focus();
      await user.keyboard('{Enter}');
      await user.tab();
      expect(screen.getByRole('menuitem', { name: 'Settings' })).toHaveFocus();
      onKeyDown.mockClear();

      await user.keyboard('{Escape}');

      expect(overflowButton).toHaveAttribute('aria-expanded', 'false');
      expect(overflowButton).toHaveFocus();
      await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
      // The canvas must not see this Escape: it would deselect the node.
      expect(onKeyDown).not.toHaveBeenCalled();

      // With the menu closed, Escape goes to the canvas again.
      await user.keyboard('{Escape}');
      expect(onKeyDown).toHaveBeenCalledTimes(1);
      document.removeEventListener('keydown', onKeyDown);
    });

    it('keeps Escape scoped to the menu that owns focus', async () => {
      render(
        <>
          <NodeToolbar
            {...defaultProps}
            config={{
              ...defaultConfig,
              overflowLabel: 'First options',
              overflowActions: [overflowAction1],
            }}
          />
          <NodeToolbar
            {...defaultProps}
            nodeId="second-node"
            config={{
              ...defaultConfig,
              overflowLabel: 'Second options',
              overflowActions: [overflowAction2],
            }}
          />
        </>
      );
      const firstButton = screen.getByLabelText('First options');
      const secondButton = screen.getByLabelText('Second options');
      firstButton.focus();
      await user.keyboard('{Enter}');
      secondButton.focus();
      await user.keyboard('{Enter}');
      screen.getByRole('menuitem', { name: 'Settings' }).focus();

      await user.keyboard('{Escape}');

      expect(firstButton).toHaveAttribute('aria-expanded', 'false');
      expect(firstButton).toHaveFocus();
      expect(secondButton).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('menu', { name: 'Second options' })).toBeInTheDocument();
      await waitFor(() =>
        expect(screen.queryByRole('menu', { name: 'First options' })).not.toBeInTheDocument()
      );
    });

    it('closes only one of two open menus when focus is outside both', async () => {
      const labels = ['First options', 'Second options'];
      render(
        <>
          {labels.map((overflowLabel) => (
            <NodeToolbar
              key={overflowLabel}
              {...defaultProps}
              nodeId={overflowLabel}
              config={{ ...defaultConfig, overflowLabel, overflowActions: [overflowAction1] }}
            />
          ))}
        </>
      );
      const [first, second] = labels.map((label) => screen.getByLabelText(label));
      first?.focus();
      await user.keyboard('{Enter}');
      second?.focus();
      await user.keyboard('{Enter}');
      second?.blur();

      await user.keyboard('{Escape}');

      expect(first).toHaveAttribute('aria-expanded', 'false');
      expect(first).toHaveFocus();
      expect(second).toHaveAttribute('aria-expanded', 'true');
    });

    it.each([
      'dialog',
      'alertdialog',
    ])('leaves Escape to another open %s that has focus', async (role) => {
      const onDialogKeyDown = vi.fn();
      render(
        <>
          <NodeToolbar
            {...defaultProps}
            config={{ ...defaultConfig, overflowActions: [overflowAction1] }}
          />
          <div role={role} onKeyDown={onDialogKeyDown}>
            <button type="button">Confirm</button>
          </div>
        </>
      );
      const overflowButton = screen.getByLabelText('More options');
      await user.click(overflowButton);
      screen.getByRole('button', { name: 'Confirm' }).focus();

      await user.keyboard('{Escape}');

      expect(onDialogKeyDown).toHaveBeenCalledTimes(1);
      expect(overflowButton).toHaveAttribute('aria-expanded', 'true');
    });

    it('leaves Escape to a native dialog that has focus', async () => {
      const onDialogKeyDown = vi.fn();
      render(
        <>
          <NodeToolbar
            {...defaultProps}
            config={{ ...defaultConfig, overflowActions: [overflowAction1] }}
          />
          <dialog open onKeyDown={onDialogKeyDown}>
            <button type="button">Confirm</button>
          </dialog>
        </>
      );
      const overflowButton = screen.getByLabelText('More options');
      await user.click(overflowButton);
      screen.getByText('Confirm').focus();

      await user.keyboard('{Escape}');

      expect(onDialogKeyDown).toHaveBeenCalledTimes(1);
      expect(overflowButton).toHaveAttribute('aria-expanded', 'true');
    });

    it('closes on Escape when focus is on the button of a closed menu', async () => {
      render(
        <>
          <NodeToolbar
            {...defaultProps}
            config={{ ...defaultConfig, overflowActions: [overflowAction1] }}
          />
          <button type="button" aria-haspopup="menu" aria-expanded="false">
            Closed menu
          </button>
        </>
      );
      const overflowButton = screen.getByLabelText('More options');
      await user.click(overflowButton);
      screen.getByText('Closed menu').focus();

      await user.keyboard('{Escape}');

      expect(overflowButton).toHaveAttribute('aria-expanded', 'false');
    });

    it('closes before the dialog that the toolbar is in', async () => {
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Settings</DialogTitle>
            <NodeToolbar
              {...defaultProps}
              config={{ ...defaultConfig, overflowActions: [overflowAction1] }}
            />
            <button type="button">Elsewhere</button>
          </DialogContent>
        </Dialog>
      );
      const overflowButton = screen.getByLabelText('More options');
      await user.click(overflowButton);
      screen.getByRole('button', { name: 'Elsewhere' }).focus();

      await user.keyboard('{Escape}');

      expect(overflowButton).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();

      await user.keyboard('{Escape}');
      expect(screen.queryByRole('dialog', { name: 'Settings' })).not.toBeInTheDocument();
    });

    it('closes before a popover that was open first', async () => {
      const onKeyDown = vi.fn();
      document.addEventListener('keydown', onKeyDown);
      render(
        <>
          <Popover defaultOpen>
            <PopoverTrigger>Details</PopoverTrigger>
            <PopoverContent onInteractOutside={(event) => event.preventDefault()}>
              Popover text
            </PopoverContent>
          </Popover>
          <NodeToolbar
            {...defaultProps}
            config={{ ...defaultConfig, overflowActions: [overflowAction1] }}
          />
        </>
      );
      const overflowButton = screen.getByLabelText('More options');
      await user.click(overflowButton);
      overflowButton.focus();

      await user.keyboard('{Escape}');

      expect(overflowButton).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByText('Popover text')).toBeInTheDocument();
      expect(onKeyDown).not.toHaveBeenCalled();
      document.removeEventListener('keydown', onKeyDown);
    });

    it('closes on Escape when focus is outside the menu', async () => {
      render(
        <NodeToolbar
          {...defaultProps}
          config={{ ...defaultConfig, overflowActions: [overflowAction1] }}
        />
      );
      const overflowButton = screen.getByLabelText('More options');
      await user.click(overflowButton);
      overflowButton.blur();

      await user.keyboard('{Escape}');

      expect(overflowButton).toHaveAttribute('aria-expanded', 'false');
      expect(overflowButton).toHaveFocus();
    });

    it('should call overflow action onAction when clicked', async () => {
      const configWithOverflow: NodeToolbarConfig = {
        actions: [mockAction1],
        overflowActions: [overflowAction1, overflowAction2],
        position: 'top',
      };

      render(<NodeToolbar {...defaultProps} config={configWithOverflow} />);

      await user.click(screen.getByLabelText('More options'));
      await user.click(screen.getByText('Settings'));

      expect(overflowAction1.onAction).toHaveBeenCalledWith(
        'test-node',
        expect.any(HTMLButtonElement)
      );
    });

    it('should close dropdown after clicking overflow action', async () => {
      const configWithOverflow: NodeToolbarConfig = {
        actions: [mockAction1],
        overflowActions: [overflowAction1],
        position: 'top',
      };

      render(<NodeToolbar {...defaultProps} config={configWithOverflow} />);

      await user.click(screen.getByLabelText('More options'));
      await user.click(screen.getByText('Settings'));

      await waitFor(() => {
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      });
    });

    it('should not call overflow action onAction when disabled item is clicked', async () => {
      const disabledOverflowAction: ToolbarActionItem = {
        id: 'overflow-disabled',
        icon: 'lock',
        label: 'Disabled Option',
        disabled: true,
        onAction: vi.fn(),
      };

      const configWithOverflow: NodeToolbarConfig = {
        actions: [mockAction1],
        overflowActions: [disabledOverflowAction],
        position: 'top',
      };

      render(<NodeToolbar {...defaultProps} config={configWithOverflow} />);

      await user.click(screen.getByLabelText('More options'));

      const disabledOption = screen.getByLabelText('Disabled Option');
      expect(disabledOption).toHaveAttribute('aria-disabled', 'true');

      // Disabled button has pointer-events: none, so we verify it's disabled
      // rather than attempting to click it
      expect(disabledOverflowAction.onAction).not.toHaveBeenCalled();
    });

    it('should render separators in overflow menu', async () => {
      const configWithOverflow: NodeToolbarConfig = {
        actions: [mockAction1],
        overflowActions: [overflowAction1, { id: 'separator' }, overflowAction2],
        position: 'top',
      };

      render(<NodeToolbar {...defaultProps} config={configWithOverflow} />);

      await user.click(screen.getByLabelText('More options'));

      expect(screen.getByRole('menu')).toBeInTheDocument();
      expect(screen.getByText('Settings')).toBeInTheDocument();
      expect(screen.getByText('Info')).toBeInTheDocument();
    });

    it('should close dropdown when clicking outside', async () => {
      const configWithOverflow: NodeToolbarConfig = {
        actions: [mockAction1],
        overflowActions: [overflowAction1],
        position: 'top',
      };

      const { container } = render(<NodeToolbar {...defaultProps} config={configWithOverflow} />);

      await user.click(screen.getByLabelText('More options'));
      expect(screen.getByRole('menu')).toBeInTheDocument();

      await user.click(container);
      await waitFor(() => {
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      });
    });
  });

  describe('Error handling', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
      vi.clearAllMocks();
      vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should handle errors in onAction gracefully', async () => {
      const errorAction: ToolbarActionItem = {
        id: 'error-action',
        icon: 'error',
        label: 'Error Action',
        onAction: vi.fn(() => {
          throw new Error('Test error');
        }),
      };

      const configWithError: NodeToolbarConfig = {
        actions: [errorAction],
        position: 'top',
      };

      render(<NodeToolbar {...defaultProps} config={configWithError} />);

      await user.click(screen.getByLabelText('Error Action'));

      expect(errorAction.onAction).toHaveBeenCalled();
      expect(console.error).toHaveBeenCalled();
    });

    it('should handle errors in overflow action onAction gracefully', async () => {
      const errorOverflowAction: ToolbarActionItem = {
        id: 'overflow-error',
        icon: 'error',
        label: 'Error Overflow',
        onAction: vi.fn(() => {
          throw new Error('Overflow error');
        }),
      };

      const configWithError: NodeToolbarConfig = {
        actions: [mockAction1],
        overflowActions: [errorOverflowAction],
        position: 'top',
      };

      render(<NodeToolbar {...defaultProps} config={configWithError} />);

      await user.click(screen.getByLabelText('More options'));
      await user.click(screen.getByText('Error Overflow'));

      expect(errorOverflowAction.onAction).toHaveBeenCalled();
      expect(console.error).toHaveBeenCalled();
    });
  });

  describe('Custom icons', () => {
    it('should render custom icon component', () => {
      const customIconAction: ToolbarActionItem = {
        id: 'custom-icon',
        icon: <div data-testid="custom-icon">Custom</div>,
        label: 'Custom Icon',
        onAction: vi.fn(),
      };

      const configWithCustomIcon: NodeToolbarConfig = {
        actions: [customIconAction],
        position: 'top',
      };

      render(<NodeToolbar {...defaultProps} config={configWithCustomIcon} />);

      expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
    });

    it('should render custom icon in overflow menu', async () => {
      const customIconOverflow: ToolbarActionItem = {
        id: 'custom-overflow',
        icon: <div data-testid="custom-overflow-icon">Custom Overflow</div>,
        label: 'Custom Overflow',
        onAction: vi.fn(),
      };

      const configWithCustomIcon: NodeToolbarConfig = {
        actions: [mockAction1],
        overflowActions: [customIconOverflow],
        position: 'top',
      };

      const user = userEvent.setup();
      render(<NodeToolbar {...defaultProps} config={configWithCustomIcon} />);

      await user.click(screen.getByLabelText('More options'));

      expect(screen.getByTestId('custom-overflow-icon')).toBeInTheDocument();
    });
  });

  describe('Offset and hover bridge', () => {
    const bridge = () => screen.queryByTestId('node-toolbar-hover-bridge');
    const positioner = () => screen.getByRole('toolbar').parentElement;

    it('renders the hover bridge and no offset when offsetToolbar is unset', () => {
      render(<NodeToolbar {...defaultProps} />);

      expect(bridge()).toBeInTheDocument();
      expect(positioner()?.style.getPropertyValue('--toolbar-offset')).toBe('');
    });

    it('renders the hover bridge and a smaller offset for a label collision', () => {
      render(<NodeToolbar {...defaultProps} offsetToolbar="label" />);

      const offset = Number.parseInt(
        positioner()?.style.getPropertyValue('--toolbar-offset') ?? '',
        10
      );
      expect(bridge()).toBeInTheDocument();
      expect(offset).toBeGreaterThan(0);
      expect(offset).toBeLessThan(48); // smaller than the button offset
    });

    it('skips the hover bridge and applies the larger offset for a button collision', () => {
      render(<NodeToolbar {...defaultProps} offsetToolbar="button" />);

      expect(bridge()).not.toBeInTheDocument();
      expect(positioner()?.style.getPropertyValue('--toolbar-offset')).toBe('48px');
    });

    it("beside an add button, bridges only the gap beyond the button's own bridge", () => {
      render(<NodeToolbar {...defaultProps} offsetToolbar={72} clearsAddButton />);

      // The add button's bridge spans 12px + 48px out from the node; the toolbar sits 12px + 72px out.
      expect(bridge()).toBeInTheDocument();
      expect(bridge()?.style.height).toBe('24px');
      expect(positioner()?.style.getPropertyValue('--toolbar-offset')).toBe('72px');
    });

    it("adds no bridge beside an add button when the button's bridge reaches the toolbar", () => {
      render(<NodeToolbar {...defaultProps} offsetToolbar={40} clearsAddButton />);

      expect(bridge()).not.toBeInTheDocument();
    });

    it('keeps the hover bridge for a numeric offset with no add button to clear', () => {
      render(<NodeToolbar {...defaultProps} offsetToolbar={72} />);

      expect(bridge()).toBeInTheDocument();
    });

    it('treats offsetToolbar={true} as a back-compat alias for "button"', () => {
      render(<NodeToolbar {...defaultProps} offsetToolbar={true} />);

      expect(bridge()).not.toBeInTheDocument();
      expect(positioner()?.style.getPropertyValue('--toolbar-offset')).toBe('48px');
    });

    it('applies a smaller offset for an add button that has no label', () => {
      render(<NodeToolbar {...defaultProps} offsetToolbar="button-only" />);

      expect(bridge()).not.toBeInTheDocument();
      expect(positioner()?.style.getPropertyValue('--toolbar-offset')).toBe('36px');
    });

    it('applies an explicit pixel offset and keeps the hover bridge', () => {
      render(<NodeToolbar {...defaultProps} offsetToolbar={16} />);

      expect(bridge()).toBeInTheDocument();
      expect(positioner()?.style.getPropertyValue('--toolbar-offset')).toBe('16px');
    });

    it('does not render the hover bridge when the toolbar is hidden', () => {
      render(<NodeToolbar {...defaultProps} expanded={false} />);

      expect(bridge()).not.toBeInTheDocument();
    });
  });

  describe('Action hover', () => {
    const hoverConfig = (onHoverChange: ToolbarActionItem['onHoverChange']): NodeToolbarConfig => ({
      actions: [{ ...mockAction1, onHoverChange }],
    });

    it('reports the pointer entering and leaving an action', async () => {
      const onHoverChange = vi.fn();
      const user = userEvent.setup();
      render(<NodeToolbar {...defaultProps} config={hoverConfig(onHoverChange)} />);

      await user.hover(screen.getByRole('button', { name: 'Edit' }));
      expect(onHoverChange).toHaveBeenLastCalledWith('test-node', true);

      await user.unhover(screen.getByRole('button', { name: 'Edit' }));
      expect(onHoverChange).toHaveBeenLastCalledWith('test-node', false);
      expect(onHoverChange).toHaveBeenCalledTimes(2);
    });

    it('reports the leave when the toolbar closes under the pointer', async () => {
      const onHoverChange = vi.fn();
      const user = userEvent.setup();
      const config = hoverConfig(onHoverChange);
      const { rerender } = render(<NodeToolbar {...defaultProps} config={config} />);

      await user.hover(screen.getByRole('button', { name: 'Edit' }));
      rerender(<NodeToolbar {...defaultProps} config={config} hidden />);

      await waitFor(() => expect(onHoverChange).toHaveBeenLastCalledWith('test-node', false));
    });

    it('ends the report when the host stops listening while an action is hovered', async () => {
      const onHoverChange = vi.fn();
      const user = userEvent.setup();
      const { rerender } = render(
        <NodeToolbar {...defaultProps} config={hoverConfig(onHoverChange)} />
      );

      await user.hover(screen.getByRole('button', { name: 'Edit' }));
      rerender(<NodeToolbar {...defaultProps} config={hoverConfig(undefined)} />);

      expect(onHoverChange).toHaveBeenLastCalledWith('test-node', false);
      expect(onHoverChange).toHaveBeenCalledTimes(2);
    });

    it('forgets a pointer that left while the host was not listening', async () => {
      const onHoverChange = vi.fn();
      const user = userEvent.setup();
      const { rerender } = render(
        <NodeToolbar {...defaultProps} config={hoverConfig(onHoverChange)} />
      );
      const edit = () => screen.getByRole('button', { name: 'Edit' });

      await user.hover(edit());
      rerender(<NodeToolbar {...defaultProps} config={hoverConfig(undefined)} />);
      await user.unhover(edit());
      rerender(<NodeToolbar {...defaultProps} config={hoverConfig(onHoverChange)} />);
      onHoverChange.mockClear();

      fireEvent.focus(edit());
      fireEvent.blur(edit());
      expect(onHoverChange.mock.calls).toEqual([
        ['test-node', true],
        ['test-node', false],
      ]);
    });

    it('reports hover on a disabled overflow item', async () => {
      const onHoverChange = vi.fn();
      const user = userEvent.setup();
      const config: NodeToolbarConfig = {
        actions: [mockAction1],
        overflowActions: [
          {
            id: 'locked',
            icon: 'lock',
            label: 'Locked',
            disabled: true,
            onAction: vi.fn(),
            onHoverChange,
          },
        ],
      };
      render(<NodeToolbar {...defaultProps} config={config} />);

      await user.click(screen.getByLabelText('More options'));
      const target = screen.getByTestId('toolbar-menu-item-hover-target');
      await user.hover(target);
      expect(onHoverChange).toHaveBeenLastCalledWith('test-node', true);
      await user.unhover(target);
      expect(onHoverChange).toHaveBeenLastCalledWith('test-node', false);
    });

    it('ends a focus report when the focused action becomes disabled', async () => {
      const onHoverChange = vi.fn();
      const user = userEvent.setup();
      const config = (disabled: boolean): NodeToolbarConfig => ({
        actions: [{ ...mockAction1, disabled, onHoverChange }],
      });
      const { rerender } = render(<NodeToolbar {...defaultProps} config={config(false)} />);

      fireEvent.focus(screen.getByRole('button', { name: 'Edit' }));
      rerender(<NodeToolbar {...defaultProps} config={config(true)} />);
      expect(onHoverChange).toHaveBeenLastCalledWith('test-node', false);

      const target = screen.getByTestId('toolbar-action-hover-target');
      await user.hover(target);
      expect(onHoverChange).toHaveBeenLastCalledWith('test-node', true);
      await user.unhover(target);
      expect(onHoverChange).toHaveBeenLastCalledWith('test-node', false);
    });
  });
});
