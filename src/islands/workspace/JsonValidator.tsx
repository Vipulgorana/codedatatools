import { useState } from 'react';
import validator from '../../registry/tools/json-validator';
import { engine } from '../../engines/json-validate';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function JsonValidator({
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
    limits: validator.limits,
    inputLabel: 'Input JSON',
    outputLabel: 'Validation report',
    language: 'json',
    outputMode: 'report',
    sampleInput: sample,
    processLabel: 'Validate JSON',
    processIcon: 'check_circle',
    validLabel: 'Valid JSON',
    invalidLabel: 'Invalid JSON',
    downloadName: 'validation-report.txt',
    downloadUploadedSuffix: '.validation-report.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.json,application/json,text/plain',
    inputPlaceholder: 'Paste JSON text to validate against RFC 8259, or drop a .json file',
    outputPlaceholder:
      'Validation status, document summary, duplicate-key warnings, and RFC 8259 scope notes will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [],
    autoPreferenceKey: 'cdt:ws:' + slug,
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/json-validate/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
