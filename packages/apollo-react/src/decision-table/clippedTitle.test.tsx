import { fireEvent, render, screen } from '@testing-library/react';
import { showTitleIfClipped } from './clippedTitle';

/** jsdom lays nothing out, so the text's widths are stubbed. */
const setWidths = (element: HTMLElement, scrollWidth: number, clientWidth: number) => {
  Object.defineProperty(element, 'scrollWidth', { configurable: true, value: scrollWidth });
  Object.defineProperty(element, 'clientWidth', { configurable: true, value: clientWidth });
};

const renderText = () => {
  render(
    <div title="The cell's own message">
      <span onMouseEnter={showTitleIfClipped}>applicant.age &gt;= 18</span>
    </div>
  );
  return screen.getByText('applicant.age >= 18');
};

describe('showTitleIfClipped', () => {
  it('titles clipped text with the whole text', () => {
    const text = renderText();
    setWidths(text, 300, 100);
    fireEvent.mouseEnter(text);
    expect(text.title).toBe('applicant.age >= 18');
  });

  /** An empty `title` would still stop the browser's search for one, hiding the cell's message. */
  it('removes the title once the text fits, so the enclosing message shows', () => {
    const text = renderText();
    setWidths(text, 300, 100);
    fireEvent.mouseEnter(text);
    // Equal widths are how a browser reports text that fits.
    setWidths(text, 400, 400);
    fireEvent.mouseEnter(text);
    expect(text.hasAttribute('title')).toBe(false);
  });
});
