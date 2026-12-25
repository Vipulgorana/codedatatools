import { useState } from 'react';
import invisibleCharacterDetector from '../../registry/tools/invisible-character-detector';
import { engine } from '../../engines/invisible-characters';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function InvisibleCharacterDetector({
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
    limits: invisibleCharacterDetector.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,

    inputLabel: 'Text',
    outputLabel: 'Clean text',
    language: 'plain',
    wrapInput: true,
    allowWhitespaceOnly: true,
    processLabel: 'Find hidden characters',
    processIcon: 'search',
    validLabel: 'Checked',
    invalidLabel: 'Cannot check this',
    downloadName: 'clean-text.txt',
    downloadUploadedSuffix: '.clean.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.txt,.md,.csv,.json,.html,.js,.py,text/*',
    inputPlaceholder: 'Paste the text that behaves strangely',
    outputPlaceholder: 'The text without hidden characters will appear here.',
    options: [
      {
        type: 'select',
        id: 'show',
        label: 'Hidden characters',
        default: 'clean',
        choices: [
          { value: 'clean', label: 'Take out' },
          { value: 'marked', label: 'Show as codes' },
        ],
      },
      {
        type: 'checkbox',
        id: 'plainPunctuation',
        label: 'Plain quotes and dashes',
        hint: 'Turns curly quotes, long dashes and … into the ones on your keyboard.',
        default: false,
      },
    ],
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/invisible-characters/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
