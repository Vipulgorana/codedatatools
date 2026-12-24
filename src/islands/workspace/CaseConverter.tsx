import { useState } from 'react';
import caseConverter from '../../registry/tools/case-converter';
import { engine } from '../../engines/case-convert';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function CaseConverter({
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
    limits: caseConverter.limits,
    inputLabel: 'Input text',
    outputLabel: 'Converted text',
    language: 'plain',
    outputLanguage: 'plain',
    sampleInput: sample,
    processLabel: 'Convert Case',
    processIcon: 'text_fields',
    validLabel: 'Converted text',
    invalidLabel: 'Conversion error',
    downloadName: 'converted.txt',
    downloadUploadedSuffix: '.converted.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.txt,.md,.csv,.json,text/plain',
    inputPlaceholder: 'Paste identifiers or text lines to convert locally…',
    outputPlaceholder: 'Converted text will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'mode',
        label: 'Case style',
        default: 'camel',
        choices: [
          { value: 'camel', label: 'camelCase' },
          { value: 'pascal', label: 'PascalCase' },
          { value: 'snake', label: 'snake_case' },
          { value: 'kebab', label: 'kebab-case' },
          { value: 'constant', label: 'CONSTANT_CASE' },
          { value: 'title', label: 'Title Case' },
          { value: 'sentence', label: 'Sentence case' },
          { value: 'upper', label: 'UPPERCASE' },
          { value: 'lower', label: 'lowercase' },
        ],
      },
      {
        type: 'checkbox',
        id: 'smallWords',
        label: 'Small words lowercase',
        hint: 'For Title Case: The Lord of the Rings instead of The Lord Of The Rings.',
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
        new Worker(new URL('../../engines/case-convert/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
