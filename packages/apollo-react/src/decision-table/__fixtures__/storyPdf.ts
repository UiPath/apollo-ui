const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const LINES_PER_PAGE = 34;

const escapeText = (text: string) => text.replace(/[\\()]/g, (character) => `\\${character}`);

const textAt = (x: number, y: number, size: number, text: string) =>
  `BT /F1 ${size} Tf ${x} ${y} Td (${escapeText(text)}) Tj ET`;

const pageContent = (title: string, page: number, pageCount: number) =>
  [
    textAt(72, 740, 18, title),
    textAt(72, 716, 11, `Page ${page} of ${pageCount}`),
    ...Array.from({ length: LINES_PER_PAGE }, (_unused, line) =>
      textAt(
        72,
        684 - line * 18,
        10,
        `${page}.${line + 1}  The applicant meets this clause when the stated condition holds on the date of application.`
      )
    ),
  ].join('\n');

/** A small text PDF, so the real DU viewer has pages to draw in the stories. */
export const storyPdf = (title: string, pageCount: number): Blob => {
  const objects: string[] = [];
  const pageIds = Array.from({ length: pageCount }, (_unused, index) => 4 + index * 2);
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>`;
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
  pageIds.forEach((pageId, index) => {
    const content = pageContent(title, index + 1, pageCount);
    objects[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] ` +
      `/Contents ${pageId + 1} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`;
    objects[pageId + 1] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
  });

  // Offsets count bytes; every character written here is ASCII, so one character is one byte.
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (let id = 1; id < objects.length; id++) {
    offsets[id] = pdf.length;
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id++)
    pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return new Blob([pdf], { type: 'application/pdf' });
};
