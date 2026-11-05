import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { onTestFinished, vi } from 'vitest';
import { GridCell, type GridCellProps } from './GridCell';
import { RowHeightContext } from './rowHeightContext';

const renderCell = (props: Partial<GridCellProps> = {}, rowHeightPx?: number) => {
  const handlers = {
    onSelect: vi.fn(),
    onStartEdit: vi.fn(),
    onCommit: vi.fn(),
    onCancel: vi.fn(),
  };
  render(
    <RowHeightContext.Provider value={rowHeightPx}>
      <table>
        <tbody>
          <tr>
            <GridCell
              value="42"
              row={0}
              col={0}
              selected
              editing={false}
              focusable
              dataTestId="cell"
              ariaLabel="Amount, row 1"
              {...handlers}
              {...props}
            />
          </tr>
        </tbody>
      </table>
    </RowHeightContext.Provider>
  );
  return handlers;
};

const EditingCell = () => {
  const [editing, setEditing] = useState(true);
  const settle = () => setEditing(false);
  return (
    <table>
      <tbody>
        <tr>
          <GridCell
            value="42"
            row={0}
            col={0}
            selected
            editing={editing}
            focusable
            dataTestId="cell"
            ariaLabel="Amount, row 1"
            onSelect={vi.fn()}
            onStartEdit={vi.fn()}
            onCommit={settle}
            onCancel={settle}
          />
        </tr>
      </tbody>
    </table>
  );
};

describe('GridCell', () => {
  it('marks itself while its editor is open, for the row hover to skip its row', () => {
    renderCell({ editing: true });
    expect(screen.getByTestId('cell').getAttribute('data-editing')).toBe('true');
  });

  it('carries no editing marker at rest', () => {
    renderCell();
    expect(screen.getByTestId('cell').hasAttribute('data-editing')).toBe(false);
  });

  describe('Enter on a resting cell', () => {
    it('opens the editor when this cell is the selected one', () => {
      const { onStartEdit } = renderCell();
      fireEvent.keyDown(screen.getByTestId('cell'), { key: 'Enter' });
      expect(onStartEdit).toHaveBeenCalled();
    });

    /**
     * Arrows move the selection without moving DOM focus, so the cell the user clicked keeps the
     * focus after arrowing away. Answering Enter there would drag the selection back and open the
     * wrong cell; left alone, the event reaches the grid's navigation, which opens the selected one.
     */
    it('stands aside when the selection has moved to another cell', () => {
      const { onStartEdit, onSelect } = renderCell({ selected: false });
      const event = fireEvent.keyDown(screen.getByTestId('cell'), { key: 'Enter' });
      expect(onStartEdit).not.toHaveBeenCalled();
      expect(onSelect).not.toHaveBeenCalled();
      // Not claimed either, so the grid container still sees it.
      expect(event).toBe(true);
    });
  });

  describe('the built-in editor', () => {
    it('commits a draft on blur after a commit the consumer refused', () => {
      // `editing` stays true: the consumer rejected the Enter commit and kept the editor open.
      const { onCommit } = renderCell({ editing: true });
      const editor = screen.getByTestId('cell-editor');

      fireEvent.keyDown(editor, { key: 'Enter' });
      expect(onCommit).toHaveBeenCalledTimes(1);

      fireEvent.change(editor, { target: { value: '43' } });
      fireEvent.blur(editor);
      // Without the reset, the spent Enter would mark this blur as already settled and the
      // edited draft would be dropped.
      expect(onCommit).toHaveBeenCalledTimes(2);
      expect(onCommit).toHaveBeenLastCalledWith('43', 'none');
    });

    it('ignores Enter while an IME composition is being confirmed', () => {
      const { onCommit } = renderCell({ editing: true });
      const editor = screen.getByTestId('cell-editor');

      // Safari reports the confirming Enter with isComposing already false and keyCode 229.
      fireEvent.keyDown(editor, { key: 'Enter', keyCode: 229 });
      expect(onCommit).not.toHaveBeenCalled();

      fireEvent.keyDown(editor, { key: 'Enter' });
      expect(onCommit).toHaveBeenCalledTimes(1);
    });

    it.each([
      'Enter',
      'Tab',
      'Escape',
    ])('returns focus to the cell once %s settles the edit', (key) => {
      render(<EditingCell />);
      fireEvent.keyDown(screen.getByTestId('cell-editor'), { key });
      expect(screen.queryByTestId('cell-editor')).toBeNull();
      expect(document.activeElement).toBe(screen.getByTestId('cell'));
    });

    it('leaves focus where it went once a blur settles the edit', () => {
      const outside = document.body.appendChild(document.createElement('button'));
      onTestFinished(() => outside.remove());
      render(<EditingCell />);
      act(() => outside.focus());
      expect(screen.queryByTestId('cell-editor')).toBeNull();
      expect(document.activeElement).toBe(outside);
    });

    it.each([
      ['while the editor stays open', false],
      ['once focus leaves before the host closes the editor a moment later', true],
    ])('commits nothing on a blur after Escape cancels the draft, %s', async (_, late) => {
      const outside = document.body.appendChild(document.createElement('button'));
      onTestFinished(() => outside.remove());
      const onCommit = vi.fn();
      const SlowCancelCell = () => {
        const [editing, setEditing] = useState(true);
        return (
          <table>
            <tbody>
              <tr>
                <GridCell
                  value="42"
                  row={0}
                  col={0}
                  selected
                  editing={editing}
                  focusable
                  dataTestId="cell"
                  ariaLabel="Amount, row 1"
                  onSelect={vi.fn()}
                  onStartEdit={vi.fn()}
                  onCommit={onCommit}
                  onCancel={() => {
                    if (late) void Promise.resolve().then(() => setEditing(false));
                  }}
                />
              </tr>
            </tbody>
          </table>
        );
      };
      render(<SlowCancelCell />);
      const editor = screen.getByTestId('cell-editor');
      fireEvent.change(editor, { target: { value: 'cancelled' } });
      fireEvent.keyDown(editor, { key: 'Escape' });
      act(() => outside.focus());
      await act(async () => {});
      expect(onCommit).not.toHaveBeenCalled();
    });

    it('labels itself for a screen reader', () => {
      renderCell({ editing: true });
      expect(screen.getByTestId('cell-editor')).toHaveAttribute('aria-label', 'Amount, row 1');
    });
  });

  describe('a change mark', () => {
    it('paints the change from its data attribute', () => {
      renderCell({ mark: { review: { change: 'add' } } });
      expect(screen.getByTestId('cell').getAttribute('data-change')).toBe('add');
    });

    it('shows what the cell held, struck through, above what it holds', () => {
      renderCell({ mark: { review: { change: 'update', previous: '30' } } });
      const cell = screen.getByTestId('cell');
      expect(cell.querySelector('del')?.textContent).toBe('30');
      expect(cell.textContent).toBe('3042');
    });

    it('titles a clipped note on hover, as it does the value', () => {
      const note = 'Moved down 12, below the rules it used to shadow';
      renderCell({ mark: { review: { note } } });
      const noteText = screen.getByText(note);
      Object.defineProperty(noteText, 'scrollWidth', { configurable: true, value: 300 });
      Object.defineProperty(noteText, 'clientWidth', { configurable: true, value: 100 });
      fireEvent.mouseEnter(noteText);
      expect(noteText.title).toBe(note);
    });

    it('titles a clipped old value on hover, as it does the value', () => {
      const previous = 'applicant.age >= 18 and applicant.age < 65';
      renderCell({ mark: { review: { change: 'update', previous } } });
      const old = screen.getByTestId('cell').querySelector('del')!;
      // jsdom lays nothing out, so the clip is stubbed.
      Object.defineProperty(old, 'scrollWidth', { configurable: true, value: 300 });
      Object.defineProperty(old, 'clientWidth', { configurable: true, value: 100 });
      fireEvent.mouseEnter(old);
      expect(old.title).toBe(previous);
    });

    it('shows an empty previous value as the dash, not as nothing', () => {
      renderCell({ value: '', mark: { review: { change: 'update', previous: '' } } });
      expect(screen.getByTestId('cell').querySelector('del')?.textContent).toBe('—');
    });

    it('shows an empty previous value as the dash, not as the placeholder', () => {
      renderCell({
        value: '',
        placeholder: 'Any',
        mark: { review: { change: 'update', previous: '' } },
      });
      expect(screen.getByTestId('cell').querySelector('del')?.textContent).toBe('—');
    });

    it('shows a note under the text, outside the old value', () => {
      renderCell({ mark: { review: { note: 'Moved up 3' } } });
      const cell = screen.getByTestId('cell');
      expect(screen.getByText('Moved up 3')).toBeTruthy();
      expect(cell.querySelector('del')).toBeNull();
      expect(cell.hasAttribute('data-change')).toBe(false);
    });

    /** A third stacked line would overflow the row's fixed height and clip the glyph. */
    it.each([
      ['the old value', { change: 'update', previous: '30' }],
      ['a note', { note: 'Moved up 3' }],
    ] as const)("keeps the glyph on the value's line under %s", (_, review) => {
      renderCell({ mark: { tone: 'error', glyph: true, review } });
      const surface = screen.getByTestId('cell').firstElementChild;
      const valueLine = screen.getByText('42').parentElement;
      expect(valueLine?.parentElement).toBe(surface);
      expect(valueLine?.querySelector('svg')).not.toBeNull();
      expect(surface?.children).toHaveLength(2);
    });

    it('drops the old value and the note while editing', () => {
      renderCell({ editing: true, mark: { review: { change: 'update', previous: '30' } } });
      expect(screen.getByTestId('cell').querySelector('del')).toBeNull();
    });

    it('stays one line without a change', () => {
      renderCell();
      expect(screen.getByTestId('cell').hasAttribute('data-change')).toBe(false);
      expect(screen.getByTestId('cell').className).not.toContain('align-top');
    });

    describe('in a row too short for two lines', () => {
      const COMPACT_ROW = 24;

      it('leads the value with the old value, struck through, on one line', () => {
        renderCell({ mark: { review: { change: 'update', previous: '30' } } }, COMPACT_ROW);
        const cell = screen.getByTestId('cell');
        const valueLine = screen.getByText('42').parentElement;
        expect(valueLine?.querySelector('del')?.textContent).toBe('30');
        expect(valueLine?.firstElementChild?.tagName).toBe('DEL');
        expect(cell.firstElementChild?.children).toHaveLength(1);
        expect(cell.className).not.toContain('align-top');
      });

      it('moves the note into the hover message, on a line after the title', () => {
        renderCell({ mark: { title: 'Moved rule', review: { note: 'Moved up 3' } } }, COMPACT_ROW);
        const cell = screen.getByTestId('cell');
        expect(screen.queryByText('Moved up 3')).toBeNull();
        expect(cell.getAttribute('data-mark-title')).toBe('Moved rule\nMoved up 3');
      });

      it.each([
        ['is the note', 'Moved up 3'],
        ['has the note as a line', 'Was: 5\nMoved up 3'],
        ['has the note as a CRLF line with trailing space', 'Moved up 3 \r\nWas: 5'],
      ])('does not repeat the note when the title %s', (_, title) => {
        renderCell({ mark: { title, review: { note: 'Moved up 3' } } }, COMPACT_ROW);
        expect(screen.getByTestId('cell').getAttribute('data-mark-title')).toBe(title);
      });

      it('still adds the note when the title only contains it inside a longer line', () => {
        renderCell({ mark: { title: 'Moved up 30', review: { note: 'Moved up 3' } } }, COMPACT_ROW);
        expect(screen.getByTestId('cell').getAttribute('data-mark-title')).toBe(
          'Moved up 30\nMoved up 3'
        );
      });

      it('sizes the line to the cell while the old value leads it, so its cap is half the cell', () => {
        renderCell({ mark: { review: { change: 'update', previous: '30' } } }, COMPACT_ROW);
        expect(screen.getByText('42').parentElement?.classList.contains('w-full')).toBe(true);
      });

      it.each([
        ['without an old value', COMPACT_ROW, {}],
        [
          'in a row tall enough for two lines',
          40,
          { review: { change: 'update', previous: '30' } },
        ],
      ] as const)('leaves the line its content width %s', (_, rowHeightPx, mark) => {
        renderCell({ mark }, rowHeightPx);
        expect(screen.getByText('42').parentElement?.classList.contains('w-full')).toBe(false);
      });

      it('makes the note the hover message when the mark has no title', () => {
        renderCell({ mark: { review: { note: 'Moved up 3' } } }, COMPACT_ROW);
        expect(screen.getByTestId('cell').getAttribute('data-mark-title')).toBe('Moved up 3');
      });

      it('keeps two lines from 35px', () => {
        renderCell({ mark: { title: 'Moved rule', review: { note: 'Moved up 3' } } }, 35);
        expect(screen.getByText('Moved up 3')).toBeTruthy();
        expect(screen.getByTestId('cell').getAttribute('data-mark-title')).toBe('Moved rule');
      });
    });
  });
});
