import { searchStatuses, type StatusRow } from '../../engines/http-status';
import { LookupWorkspace, type LookupConfig } from './LookupWorkspace';

export function HttpStatusCodes({ name }: { name: string; sample: string; slug: string }) {
  const config: LookupConfig<StatusRow> = {
    toolName: name,
    searchLabel: 'Find a code or a word',
    placeholder: '404, 5xx, redirect or timeout',
    search: searchStatuses,
    rowId: (row) => String(row.code),
    columns: [
      { heading: 'Code', cell: (r) => String(r.code), mono: true },
      { heading: 'Name', cell: (r) => r.name },
      { heading: 'What it means', cell: (r) => `${r.meaning}${r.fix ? ` ${r.fix}` : ''}` },
      {
        heading: 'Defined by',
        cell: (r) => (r.unofficial ? `${r.source}, not a standard` : r.source),
        wideOnly: true,
      },
    ],
    copy: (r) => ({ text: `${r.code} ${r.name}`, label: `${r.code} ${r.name}` }),
    filters: [
      { label: 'Success', query: '2xx' },
      { label: 'Redirects', query: '3xx' },
      { label: 'Request errors', query: '4xx' },
      { label: 'Server errors', query: '5xx' },
    ],
    nothing: (query) => `No status code fits "${query.slice(0, 40)}".`,
  };
  return <LookupWorkspace config={config} />;
}
