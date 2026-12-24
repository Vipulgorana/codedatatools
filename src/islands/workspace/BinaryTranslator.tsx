import { useState } from 'react';
import binaryTranslator from '../../registry/tools/binary-translator';
import { engine } from '../../engines/binary-text';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function BinaryTranslator({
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
    limits: binaryTranslator.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'Input text or binary',
    outputLabel: 'Translation',
    language: 'plain',
    allowWhitespaceOnly: true,
    processLabel: 'Translate',
    processIcon: 'swap_horiz',
    validLabel: 'Translated',
    invalidLabel: 'Cannot translate',
    downloadName: 'translation.txt',
    downloadUploadedSuffix: '.translation.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.txt,text/plain',
    inputPlaceholder: 'Type text, or paste binary such as 01001000 01101001',
    outputPlaceholder: 'The translation will appear here.',
    options: [
      {
        type: 'select',
        id: 'direction',
        label: 'Direction',
        default: 'auto',
        choices: [
          { value: 'auto', label: 'Detect' },
          { value: 'to-text', label: 'Binary to text' },
          { value: 'to-binary', label: 'Text to binary' },
        ],
      },
      {
        type: 'select',
        id: 'separator',
        label: 'Between bytes',
        default: 'space',
        choices: [
          { value: 'space', label: 'Space' },
          { value: 'none', label: 'Nothing' },
        ],
      },
      {
        type: 'select',
        id: 'invalid',
        label: 'Invalid bytes',
        hint: 'What to do with bytes that are not UTF-8 text.',
        default: 'error',
        choices: [
          { value: 'error', label: 'Stop with an error' },
          { value: 'replace', label: 'Replace with \uFFFD' },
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
        new Worker(new URL('../../engines/binary-text/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
