import { useState } from 'react';
import sqlMinifier from '../../registry/tools/sql-minifier';
import { engine } from '../../engines/sql-minify';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function SqlMinifier({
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
    limits: sqlMinifier.limits,
    inputLabel: 'Input SQL',
    outputLabel: 'Minified SQL',
    language: 'sql',
    languageForOptions: (o) => (o.dialect === 'tsql' ? 'tsql' : 'sql'),
    sampleInput: sample,
    processLabel: 'Minify SQL',
    processIcon: 'compress',
    validLabel: 'Minified SQL',
    invalidLabel: 'SQL lexical error',
    downloadName: 'minified.sql',
    downloadUploadedSuffix: '.minified.sql',
    downloadMime: 'application/sql;charset=utf-8',
    accept: '.sql,application/sql,text/plain',
    inputPlaceholder:
      'Paste SQL to compact while keeping strings, placeholders and hints, or drop a .sql file',
    outputPlaceholder: 'Minified SQL will appear here.',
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
        type: 'checkbox',
        id: 'removeComments',
        label: 'Remove comments (keeps optimizer hints)',
        default: true,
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
        new Worker(new URL('../../engines/sql-minify/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
