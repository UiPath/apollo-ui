import { describe, expect, it, vi } from 'vitest';
import { expectArbitrary } from '../../../test/density';
import { fireEvent, render, screen } from '../../utils/testing';
import { ProbeCardFrame } from './ProbeCardFrame';

const noop = () => {};

function setup(
  props: Partial<React.ComponentProps<typeof ProbeCardFrame>> = {},
  body: React.ReactNode = <p>Body</p>
) {
  const onClose = vi.fn();
  const utils = render(
    <ProbeCardFrame
      onDragStart={noop}
      onDrag={noop}
      onDragEnd={noop}
      onResizeStart={noop}
      onResize={noop}
      onResizeEnd={noop}
      onClose={onClose}
      {...props}
    >
      {body}
    </ProbeCardFrame>
  );
  return { onClose, ...utils };
}

describe('ProbeCardFrame', () => {
  it('renders its title, header actions and body, with the card named by its label', () => {
    setup({ title: 'Output', headerActions: <button type="button">Collapse</button> });

    expect(screen.getByRole('group', { name: 'Probe' })).toBeInTheDocument();
    expect(screen.getByText('Output')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Collapse' })).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
  });

  it('takes its text from `strings`, falling back to English for the rest', () => {
    setup({ strings: { label: 'Sonde', close: 'Sonde entfernen' } });

    expect(screen.getByRole('group', { name: 'Sonde' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sonde entfernen' })).toBeInTheDocument();
  });

  it('closes from the close button', () => {
    const { onClose } = setup();

    fireEvent.click(screen.getByRole('button', { name: 'Remove probe' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on Delete from a focused button inside it, so the canvas cannot delete the selected node', () => {
    const { onClose } = setup({ headerActions: <button type="button">Collapse</button> });
    const reachedDocument = vi.fn();
    document.addEventListener('keydown', reachedDocument);
    const collapse = screen.getByRole('button', { name: 'Collapse' });
    collapse.focus();

    fireEvent.keyDown(collapse, { key: 'Delete' });
    document.removeEventListener('keydown', reachedDocument);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(reachedDocument).not.toHaveBeenCalled();
  });

  it('leaves Delete to a focused input inside it', () => {
    const { onClose } = setup({}, <input aria-label="field" />);
    screen.getByRole('textbox', { name: 'field' }).focus();

    fireEvent.keyDown(screen.getByRole('textbox', { name: 'field' }), { key: 'Delete' });

    expect(onClose).not.toHaveBeenCalled();
  });

  it('focuses the card when its header is pressed', () => {
    setup({ title: 'Output' });
    const card = screen.getByRole('group', { name: 'Probe' });

    fireEvent.mouseDown(screen.getByText('Output'), { button: 0 });

    expect(card).toHaveFocus();
  });

  it('moves with the arrow keys and resizes with Shift + arrow keys, only while the card itself has focus', () => {
    const onNudge = vi.fn();
    const onResizeBy = vi.fn();
    setup({ onNudge, onResizeBy, headerActions: <button type="button">Collapse</button> });
    const card = screen.getByRole('group', { name: 'Probe' });

    fireEvent.keyDown(screen.getByRole('button', { name: 'Collapse' }), { key: 'ArrowRight' });
    expect(onNudge).not.toHaveBeenCalled();

    fireEvent.keyDown(card, { key: 'ArrowLeft' });
    expect(onNudge).toHaveBeenCalledWith({ x: -10, y: 0 });
    fireEvent.keyDown(card, { key: 'ArrowDown', shiftKey: true });
    expect(onResizeBy).toHaveBeenCalledWith({ x: 0, y: 10 });
  });

  it('does not move the card on Shift + arrow when the host only supplied onNudge', () => {
    const onNudge = vi.fn();
    setup({ onNudge });

    fireEvent.keyDown(screen.getByRole('group', { name: 'Probe' }), {
      key: 'ArrowRight',
      shiftKey: true,
    });

    expect(onNudge).not.toHaveBeenCalled();
  });

  it('keeps the English text for a `strings` entry the host leaves undefined', () => {
    setup({ strings: { label: undefined, close: undefined } });

    expect(screen.getByRole('group', { name: 'Probe' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove probe' })).toBeInTheDocument();
  });

  it('advertises only the keys its callbacks make work', () => {
    const { unmount } = setup({ onNudge: vi.fn() });
    let card = screen.getByRole('group', { name: 'Probe' });
    expect(card).toHaveAttribute(
      'aria-keyshortcuts',
      'ArrowUp ArrowDown ArrowLeft ArrowRight Delete'
    );
    expect(card).toHaveAccessibleDescription('Arrow keys move the probe, and Delete removes it.');
    unmount();

    const second = setup({ onResizeBy: vi.fn() });
    card = screen.getByRole('group', { name: 'Probe' });
    expect(card).toHaveAttribute(
      'aria-keyshortcuts',
      'Shift+ArrowUp Shift+ArrowDown Shift+ArrowLeft Shift+ArrowRight Delete'
    );
    expect(card).toHaveAccessibleDescription(
      'Shift plus arrow keys resize the probe, and Delete removes it.'
    );
    second.unmount();

    setup({ onNudge: vi.fn(), strings: { keyboardHint: 'Pfeiltasten verschieben die Sonde.' } });
    expect(screen.getByRole('group', { name: 'Probe' })).toHaveAccessibleDescription(
      'Pfeiltasten verschieben die Sonde.'
    );
  });

  it('does not start a drag, or take the press, when a header control is pressed', () => {
    const onDragStart = vi.fn();
    setup({ onDragStart, headerActions: <button type="button">Collapse</button> });

    const notPrevented = fireEvent.mouseDown(screen.getByRole('button', { name: 'Collapse' }), {
      button: 0,
    });

    expect(onDragStart).not.toHaveBeenCalled();
    expect(notPrevented).toBe(true);
  });

  it('describes its keys to a screen reader only when the keyboard can move it', () => {
    const { unmount } = setup();
    expect(screen.getByRole('group', { name: 'Probe' })).not.toHaveAccessibleDescription();
    unmount();

    setup({ onNudge: vi.fn() });
    expect(screen.getByRole('group', { name: 'Probe' })).toHaveAccessibleDescription(
      /Arrow keys move the probe/
    );
  });

  it('leaves the wheel to a child with its own scrollbar until that child reaches its end', () => {
    const onCanvasPan = vi.fn();
    setup(
      { onCanvasPan },
      <div data-testid="tree" style={{ overflowY: 'auto', height: 40 }}>
        <p>Row</p>
      </div>
    );
    const tree = screen.getByTestId('tree');
    Object.defineProperty(tree, 'scrollHeight', { value: 400, configurable: true });
    Object.defineProperty(tree, 'clientHeight', { value: 40, configurable: true });
    tree.scrollTop = 100;

    const scrolling = new WheelEvent('wheel', { deltaY: 30, bubbles: true, cancelable: true });
    screen.getByText('Row').dispatchEvent(scrolling);
    expect(scrolling.defaultPrevented).toBe(false);
    expect(onCanvasPan).not.toHaveBeenCalled();

    tree.scrollTop = 360;
    const atEnd = new WheelEvent('wheel', { deltaY: 30, bubbles: true, cancelable: true });
    screen.getByText('Row').dispatchEvent(atEnd);
    expect(onCanvasPan).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape from the card and from a plain input inside it', () => {
    const { onClose } = setup({}, <input aria-label="field" />);

    fireEvent.keyDown(screen.getByRole('group', { name: 'Probe' }), { key: 'Escape' });
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'field' }), { key: 'Escape' });

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('leaves Escape to a control in the body that already used it', () => {
    const { onClose } = setup(
      {},
      <input
        aria-label="search"
        onKeyDown={(e) => {
          if (e.key === 'Escape') e.preventDefault();
        }}
      />
    );

    fireEvent.keyDown(screen.getByRole('textbox', { name: 'search' }), { key: 'Escape' });

    expect(onClose).not.toHaveBeenCalled();
  });

  it('leaves a sideways wheel to a child with horizontal overflow until it reaches its end', () => {
    const onCanvasPan = vi.fn();
    setup(
      { onCanvasPan },
      <div data-testid="wide" style={{ overflowX: 'auto', width: 40 }}>
        <p>Cell</p>
      </div>
    );
    const wide = screen.getByTestId('wide');
    Object.defineProperty(wide, 'scrollWidth', { value: 400, configurable: true });
    Object.defineProperty(wide, 'clientWidth', { value: 40, configurable: true });
    wide.scrollLeft = 100;

    const scrolling = new WheelEvent('wheel', { deltaX: 30, bubbles: true, cancelable: true });
    screen.getByText('Cell').dispatchEvent(scrolling);
    expect(scrolling.defaultPrevented).toBe(false);
    expect(onCanvasPan).not.toHaveBeenCalled();

    wide.scrollLeft = 360;
    screen
      .getByText('Cell')
      .dispatchEvent(new WheelEvent('wheel', { deltaX: 30, bubbles: true, cancelable: true }));
    expect(onCanvasPan).toHaveBeenCalledTimes(1);
  });

  it('leaves Delete to a focused select inside it', () => {
    const { onClose } = setup(
      {},
      <select aria-label="kind">
        <option>a</option>
      </select>
    );
    screen.getByRole('combobox', { name: 'kind' }).focus();

    fireEvent.keyDown(screen.getByRole('combobox', { name: 'kind' }), { key: 'Delete' });

    expect(onClose).not.toHaveBeenCalled();
  });

  it('keeps a right-click from reaching the canvas', () => {
    setup();
    const reachedDocument = vi.fn();
    document.addEventListener('contextmenu', reachedDocument);

    fireEvent.contextMenu(screen.getByRole('group', { name: 'Probe' }));
    document.removeEventListener('contextmenu', reachedDocument);

    expect(reachedDocument).not.toHaveBeenCalled();
  });

  it('pans the canvas on Shift + wheel over a scrollable body, on platforms where that is horizontal', () => {
    const onCanvasPan = vi.fn();
    setup({ onCanvasPan });
    const body = screen.getByText('Body').parentElement as HTMLElement;
    // jsdom applies no Tailwind classes, so the body's `overflow-y-auto` is stated inline.
    body.style.overflowY = 'auto';
    Object.defineProperty(body, 'scrollHeight', { value: 500, configurable: true });
    Object.defineProperty(body, 'clientHeight', { value: 100, configurable: true });
    const userAgent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Windows');

    // jsdom's WheelEvent does not carry modifier keys from the init dict.
    const event = new WheelEvent('wheel', { deltaY: 40, bubbles: true, cancelable: true });
    Object.defineProperty(event, 'shiftKey', { value: true, configurable: true });
    screen.getByText('Body').dispatchEvent(event);
    userAgent.mockRestore();

    // A purely horizontal pan: the whole wheel delta goes sideways and none of it scrolls the body.
    expect(onCanvasPan).toHaveBeenCalledTimes(1);
    const [pan] = onCanvasPan.mock.calls[0];
    expect(pan.x).toBe(-20);
    expect(pan.y === 0).toBe(true);
  });
});

describe('ProbeCardFrame compact density', () => {
  it('makes the header the host header height (8 + 24 + 8 + 1px border = 41px box)', () => {
    setup({ title: 'Probe' });
    const header = screen.getByText('Probe').parentElement as HTMLElement;
    // Without a host: the old 8px. With the host: 1.5px, so 1.5 + 24 + 1.5 + 1 = 28px.
    expectArbitrary(header.className, 'py', 8, 1.5);
  });
});
