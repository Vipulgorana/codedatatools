import { useState } from 'react';
import sqlFormatter from '../../registry/tools/sql-formatter';
import { engine } from '../../engines/sql-format';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function SqlFormatter({
  name,
  sample,
  slug,
}: {
  name: string;
  sample: string;
  slug: string;
}) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: sqlFormatter.limits,
    inputLabel: 'Input SQL',
    outputLabel: 'Formatted SQL',
    language: 'sql',
    languageForOptions: (o) => (o.dialect === 'tsql' ? 'tsql' : 'sql'),
    sampleInput: sample,
    processLabel: 'Format SQL',
    processIcon: 'database',
    validLabel: 'Formatted SQL',
    invalidLabel: 'SQL lexical error',
    downloadName: 'formatted.sql',
    downloadUploadedSuffix: '.formatted.sql',
    downloadMime: 'application/sql;charset=utf-8',
    accept: '.sql,application/sql,text/plain',
    inputPlaceholder: 'Paste a SQL query and choose its dialect, or drop a .sql file',
    outputPlaceholder: 'Formatted SQL will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'dialect',
        label: 'Dialect',
        default: 'standard',
        inlineOnDesktop: true,
        choices: [
          { value: 'standard', label: 'Standard SQL' },
          { value: 'postgresql', label: 'PostgreSQL' },
          { value: 'mysql', label: 'MySQL' },
          { value: 'tsql', label: 'SQL Server' },
        ],
      },
      {
        type: 'select',
        id: 'indent',
        label: 'Indentation',
        default: '2',
        choices: [
          { value: '2', label: '2 spaces' },
          { value: '4', label: '4 spaces' },
          { value: 'tab', label: 'Tab' },
        ],
      },
      {
        type: 'select',
        id: 'keywordCase',
        label: 'Keywords',
        default: 'upper',
        choices: [
          { value: 'upper', label: 'UPPERCASE' },
          { value: 'lower', label: 'lowercase' },
          { value: 'preserve', label: 'Preserve case' },
        ],
      },
    ],
    autoPreferenceKey: 'cdt:ws:' + slug,
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/sql-format/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
