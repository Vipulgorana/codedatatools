import type { CsvToXlsxData } from '../../engines/csv-to-xlsx';
import { columnName } from '../../engines/xlsx-shared';

/** The first rows as a spreadsheet shows them: numbers and dates on the right, text on the left. */
export function SheetPreview({ data }: { data: CsvToXlsxData }) {
  const { preview, rows, columns } = data;
  const width = Math.max(...preview.map((row) => row.length));
  const cut = rows > preview.length || columns > width;
  return (
    <>
      <p className="text-body-sm text-on-surface-secondary">
        {`${rows.toLocaleString('en-US')} ${rows === 1 ? 'row' : 'rows'} and ${columns.toLocaleString('en-US')} ${columns === 1 ? 'column' : 'columns'} in the sheet "${data.sheetName}".`}
        {cut && ` Shown here: the first ${preview.length} rows and ${width} columns.`}
      </p>
      <div
        role="region"
        aria-label="Preview of the sheet"
        // Focusable so the keyboard can scroll it (WCAG 2.1.1).
        // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
        tabIndex={0}
        className="min-h-0 flex-1 overflow-auto rounded-sm border border-border-input"
      >
        <table className="border-collapse text-mono-sm">
          <thead>
            <tr>
              <td className="border-r border-b border-border bg-surface-secondary" />
              {Array.from({ length: width }, (_, i) => (
                <th
                  key={i}
                  scope="col"
                  className="border-r border-b border-border bg-surface-secondary px-sm py-xs font-normal text-on-surface-secondary"
                >
                  {columnName(i)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {preview.map((row, y) => (
              <tr key={y}>
                <th
                  scope="row"
                  className="border-r border-b border-border bg-surface-secondary px-sm py-xs text-right font-normal text-on-surface-secondary"
                >
                  {y + 1}
                </th>
                {Array.from({ length: width }, (_, x) => {
                  const cell = row[x];
                  return (
                    <td
                      key={x}
                      data-cell-type={cell?.type}
                      className={`max-w-64 truncate border-r border-b border-border px-sm py-xs font-mono ${
                        cell && cell.type !== 'text' ? 'text-right tabular-nums' : ''
                      }`}
                    >
                      {cell?.text}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
