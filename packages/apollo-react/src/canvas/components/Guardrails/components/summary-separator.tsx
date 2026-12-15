/** The `|` between the parts of a row's summary line, hidden from screen readers. */
export function SummarySeparator() {
  return (
    <>
      {' '}
      <span aria-hidden="true" className="mx-0.5 opacity-50">
        |
      </span>{' '}
    </>
  );
}
