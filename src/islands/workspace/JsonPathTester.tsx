import { useState } from 'react';
import jsonpathTester from '../../registry/tools/jsonpath-tester';
import { engine } from '../../engines/json-path';
import { DEFAULT_PATH } from '../../engines/json-path';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function JsonPathTester({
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
    limits: jsonpathTester.limits,
    sampleInput: sample.slice(sample.indexOf('\n') + 1),
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'JSON',
    outputLabel: 'Matches',
    language: 'json',
    processLabel: 'Run',
    processIcon: 'account_tree',
    validLabel: 'Expression is valid',
    invalidLabel: 'Error',
    downloadName: 'matches.json',
    downloadUploadedSuffix: '.matches.json',
    downloadMime: 'application/json;charset=utf-8',
    accept: '.json,.jsonl,.ndjson,.txt,application/json,text/plain',
    inputPlaceholder: 'Paste JSON, or drop a .json file',
    outputPlaceholder: 'The matching values will appear here.',
    options: [
      {
        type: 'text',
        id: 'path',
        label: 'JSONPath',
        default: DEFAULT_PATH,
        placeholder: '$.store.book[?@.price < 10].title',
      },
      {
        type: 'select',
        id: 'show',
        label: 'Show',
        default: 'values',
        choices: [
          { value: 'values', label: 'Values' },
          { value: 'paths', label: 'Paths' },
          { value: 'both', label: 'Paths and values' },
        ],
      },
    ],
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/json-path/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
