import type { DecisionGraphMark } from './decisionGraphTypes';
import type { CellReview, ColumnMark, ColumnReview, Mark, RowMark, TableMarks } from './marks';

/**
 * Type-level checks, run by the typecheck: the `@ts-expect-error` lines fail it if they start to
 * compile. Code written before reviews keeps compiling, and each review rejects what the table
 * cannot draw.
 */

describe('the mark types', () => {
  it('still take column marks typed as cell marks, as they did before reviews', () => {
    const columns = new Map<string, Mark>([['age', { tone: 'error', title: 'Unknown type' }]]);
    const marks: TableMarks = { rows: new Map(), columns };
    const read: Mark | undefined = marks.columns.get('age');
    const header: ColumnMark = { columnReview: { change: 'update', previous: { label: 'old' } } };
    const asCell: Mark = header;
    expect([read?.tone, asCell.title]).toEqual(['error', undefined]);
  });

  it('still take row marks typed as cell marks, as they did before reviews', () => {
    const row: RowMark = { tone: 'error', rowReview: { change: 'add', number: '4' } };
    const asCell: Mark = row;
    const graph: DecisionGraphMark = { kind: 'rule', mark: row, rowId: 'r1' };
    expect([asCell.tone, graph.kind]).toEqual(['error', 'rule']);
  });

  it('take every review a table draws', () => {
    const rows: RowMark[] = [
      { rowReview: { change: 'delete', number: '3' } },
      { rowReview: { change: 'delete', number: '4', link: 'moved' } },
      { rowReview: { change: 'add', number: '8', link: 'moved' } },
      { rowReview: { change: 'delete', number: '5', pair: 'old' } },
      { rowReview: { change: 'add', number: '4', pair: 'new' } },
      { rowReview: { number: '6' } },
      { rowReview: { change: 'update' } },
    ];
    const cells: Mark[] = [
      { review: { change: 'add' } },
      { review: { change: 'update', previous: '30' }, tone: 'error', glyph: true },
      { review: { note: 'Moved up 3' } },
    ];
    expect(rows.length + cells.length).toBe(10);
  });

  it('reject reviews a table cannot draw', () => {
    const invalid = [
      // @ts-expect-error: an added rule is never the old half of a replaced pair.
      { rowReview: { change: 'add', pair: 'old' } } satisfies RowMark,
      // @ts-expect-error: an updated rule is not half of a pair.
      { rowReview: { change: 'update', pair: 'new' } } satisfies RowMark,
      // @ts-expect-error: an updated cell says what it held.
      { review: { change: 'update' } } satisfies Mark,
      // @ts-expect-error: one second line, the old value or a note.
      { review: { change: 'update', previous: '30', note: 'Moved' } } satisfies Mark,
      // @ts-expect-error: a note sits on a cell with no change of its own.
      { review: { change: 'add', note: 'Moved' } } satisfies Mark,
      // @ts-expect-error: a header takes a column's review, not a cell's.
      { review: { change: 'add' } } satisfies ColumnMark,
      // @ts-expect-error: a row takes its review as `rowReview`.
      { review: { change: 'add' } } satisfies RowMark,
    ];
    expect(invalid).toHaveLength(7);
  });

  it('reject the same reviews held in a variable, past excess-property checks', () => {
    const updateWithNote = { change: 'update', previous: '30', note: 'Moved' } as const;
    const addWithPrevious = { change: 'add', previous: '30' } as const;
    const addedColumnWithPrevious = { change: 'add', previous: { label: 'old' } } as const;
    // @ts-expect-error: one second line, the old value or a note.
    const cellBoth: CellReview = updateWithNote;
    // @ts-expect-error: an added cell held nothing before.
    const cellAdded: CellReview = addWithPrevious;
    // @ts-expect-error: an added column had no old name.
    const column: ColumnReview = addedColumnWithPrevious;
    expect([cellBoth, cellAdded, column]).toHaveLength(3);
  });
});
