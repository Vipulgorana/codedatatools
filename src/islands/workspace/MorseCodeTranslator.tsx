import { useState } from 'react';
import morseCodeTranslator from '../../registry/tools/morse-code-translator';
import { engine } from '../../engines/morse';
import type { MorseData } from '../../engines/morse';
import { MorsePlayer } from './MorsePlayer';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function MorseCodeTranslator({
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
    limits: morseCodeTranslator.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,
    inputLabel: 'Text or Morse code',
    outputLabel: 'Translation',
    language: 'plain',
    outputLanguage: 'plain',
    processLabel: 'Translate',
    processIcon: 'swap_horiz',
    validLabel: 'Translated',
    invalidLabel: 'Nothing to translate',
    downloadName: 'morse.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.txt,text/plain',
    inputPlaceholder: 'Type a text, or dots and dashes such as ... --- ...',
    outputPlaceholder: 'The translation will appear here.',
    wrapInput: true,
    outputView: {
      label: 'Listen',
      textLabel: 'Text',
      regionLabel: 'Translation',
      render: (data) => <MorsePlayer data={data as MorseData} />,
    },
    options: [
      {
        type: 'select',
        id: 'direction',
        label: 'Direction',
        default: 'auto',
        choices: [
          { value: 'auto', label: 'Notice by itself' },
          { value: 'encode', label: 'Text to Morse' },
          { value: 'decode', label: 'Morse to text' },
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
        new Worker(new URL('../../engines/morse/worker.ts', import.meta.url), { type: 'module' })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
