import { searchAscii, type AsciiRow } from '../../engines/ascii-table';
import { LookupWorkspace, type LookupConfig } from './LookupWorkspace';

export function AsciiTable({ name }: { name: string; sample: string; slug: string }) {
  const config: LookupConfig<AsciiRow> = {
    toolName: name,
    searchLabel: 'Find a character, a code or a name',
    placeholder: 'A, 65, 0x41, tab or \\n',
    search: searchAscii,
    rowId: (row) => String(row.code),
    columns: [
      { heading: 'Sign', cell: (r) => r.char, mono: true },
      { heading: 'Decimal', cell: (r) => String(r.code), mono: true },
      { heading: 'Hex', cell: (r) => r.hex, mono: true },
      { heading: 'Octal', cell: (r) => r.octal, mono: true, wideOnly: true },
      { heading: 'Binary', cell: (r) => r.binary, mono: true, wideOnly: true },
      { heading: 'Name', cell: (r) => r.name },
      { heading: 'In code', cell: (r) => r.escape ?? r.html ?? '', mono: true, wideOnly: true },
    ],
    // A control character cannot be seen in the clipboard, so its code is more useful.
    copy: (r) =>
      r.code < 32 || r.code === 127
        ? { text: r.escape ?? `\\x${r.hex}`, label: `the code for ${r.name}` }
        : { text: String.fromCharCode(r.code), label: r.name },
    filters: [
      { label: 'Digits', query: 'digit' },
      { label: 'Capital letters', query: 'capital letter' },
      { label: 'Small letters', query: 'small letter' },
    ],
    nothing: (query) =>
      `Nothing in ASCII fits "${query.slice(0, 40)}". It ends at 127, so letters such as é are not in it.`,
  };
  return <LookupWorkspace config={config} />;
}
