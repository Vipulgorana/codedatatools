import { useState } from 'react';
import escapeTool from '../../registry/tools/json-escape';
import { engine } from '../../engines/json-escape';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function JsonEscape({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: escapeTool.limits,
    inputLabel: 'Plain text input',
    outputLabel: 'Escaped JSON string',
    language: 'plain',
    sampleInput: sample,
    processLabel: 'Escape JSON',
    processIcon: 'text_fields',
    validLabel: 'Escaped string',
    invalidLabel: 'Input error',
    downloadName: 'escaped.txt',
    downloadUploadedSuffix: '.escaped.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.txt,.json,text/plain,application/json',
    inputPlaceholder: 'Paste text to escape as a JSON string literal, or drop a UTF-8 file',
    outputPlaceholder: 'Escaped JSON string output will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'checkbox',
        id: 'wrapInQuotes',
        label: 'Wrap in double quotes',
        hint: 'Adds the opening and closing quote.',
        default: false,
      },
      {
        type: 'checkbox',
        id: 'escapeNonAscii',
        label: 'Escape non-ASCII',
        hint: 'Writes characters such as é as codes.',
        default: false,
      },
      {
        type: 'checkbox',
        id: 'escapeSlash',
        label: 'Escape forward slash',
        hint: 'Writes / as \\/, which is safer inside an HTML page.',
        default: false,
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
        new Worker(new URL('../../engines/json-escape/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
