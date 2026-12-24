import { useState } from 'react';
import hexToText from '../../registry/tools/hex-to-text';
import { engine } from '../../engines/hex-text';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function HexToText({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: hexToText.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'Input hex or text',
    outputLabel: 'Result',
    language: 'plain',
    allowWhitespaceOnly: true,
    processLabel: 'Convert',
    processIcon: 'swap_horiz',
    validLabel: 'Converted',
    invalidLabel: 'Cannot convert',
    downloadName: 'converted.txt',
    downloadUploadedSuffix: '.converted.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.txt,.hex,text/plain',
    inputPlaceholder: 'Paste hex such as 48 65 6C 6C 6F or 0x48,0x65',
    outputPlaceholder: 'The converted text will appear here.',
    options: [
      {
        type: 'select',
        id: 'direction',
        label: 'Direction',
        default: 'to-text',
        choices: [
          { value: 'to-text', label: 'Hex to text' },
          { value: 'to-hex', label: 'Text to hex' },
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
      { type: 'checkbox', id: 'uppercase', label: 'Uppercase hex digits', default: false },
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
        new Worker(new URL('../../engines/hex-text/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
