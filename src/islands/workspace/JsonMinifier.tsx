import { useState } from 'react';
import minifier from '../../registry/tools/json-minifier';
import { engine } from '../../engines/json-minify';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';
export function JsonMinifier({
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
    limits: minifier.limits,
    inputLabel: 'Input JSON',
    outputLabel: 'Minified output',
    language: 'json',
    sampleInput: sample,
    showSavings: true,
    processLabel: 'Minify JSON',
    validLabel: 'Valid JSON',
    invalidLabel: 'Invalid JSON',
    downloadName: 'minified.json',
    downloadMime: 'application/json',
    accept: '.json,application/json,text/plain',
    inputPlaceholder: 'Paste JSON or drop a .json file',
    outputPlaceholder: 'Minified JSON will appear here.',
    dataHandlingHref: '#validation-and-file-handling',
    options: [],
    autoPreferenceKey: 'cdt:ws:' + slug,
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/json-minify/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
