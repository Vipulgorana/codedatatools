import { useState } from 'react';
import csvToSql from '../../registry/tools/csv-to-sql';
import { engine } from '../../engines/csv-to-sql';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function CsvToSql({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: csvToSql.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'CSV',
    language: 'plain',
    invalidLabel: 'Invalid CSV',
    accept: '.csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain',
    inputPlaceholder: 'Paste CSV or cells from a spreadsheet, or drop a .csv file',
    outputLabel: 'SQL',
    outputLanguage: 'sql',
    processLabel: 'Convert to SQL',
    processIcon: 'database',
    validLabel: 'SQL ready',
    downloadName: 'table.sql',
    downloadUploadedSuffix: '.sql',
    downloadMime: 'application/sql;charset=utf-8',
    outputPlaceholder: 'The SQL will appear here.',
    options: [
      {
        type: 'select',
        id: 'dialect',
        label: 'Database',
        default: 'postgresql',
        choices: [
          { value: 'postgresql', label: 'PostgreSQL' },
          { value: 'mysql', label: 'MySQL, MariaDB' },
          { value: 'sqlite', label: 'SQLite' },
          { value: 'sqlserver', label: 'SQL Server' },
        ],
      },
      {
        type: 'text',
        id: 'tableName',
        label: 'Table name',
        default: '',
        placeholder: 'my_table',
        hint: 'With a schema in front if you need one, as in sales.orders.',
      },
      {
        type: 'select',
        id: 'delimiter',
        label: 'Delimiter',
        default: 'auto',
        choices: [
          { value: 'auto', label: 'Auto-detect' },
          { value: ',', label: 'Comma (,)' },
          { value: ';', label: 'Semicolon (;)' },
          { value: 'tab', label: 'Tab (TSV)' },
          { value: '|', label: 'Pipe (|)' },
        ],
      },
      {
        type: 'checkbox',
        id: 'hasHeader',
        label: 'Header row',
        hint: 'The first row has the column names.',
        default: true,
      },
      {
        type: 'checkbox',
        id: 'createTable',
        label: 'Create the table',
        hint: 'Puts CREATE TABLE above the rows.',
        default: true,
      },
      {
        type: 'checkbox',
        id: 'emptyIsNull',
        label: 'Empty means NULL',
        hint: 'Off: empty cells in text columns become an empty text.',
        default: true,
      },
    ],
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/csv-to-sql/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
