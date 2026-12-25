import { useState } from 'react';
import jsonToKotlin from '../../registry/tools/json-to-kotlin';
import { engine } from '../../engines/json-to-kotlin';
import { ToolWorkspace } from './ToolWorkspace';
import { typesConfig } from './types-config';

export function JsonToKotlin(props: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config = typesConfig({
    ...props,
    limits: jsonToKotlin.limits,
    language: 'Kotlin',
    file: 'Root.kt',
    options: [
      {
        type: 'select',
        id: 'library',
        label: 'Library',
        default: 'kotlinx',
        choices: [
          { value: 'kotlinx', label: 'kotlinx' },
          { value: 'moshi', label: 'Moshi' },
          { value: 'gson', label: 'Gson' },
        ],
      },
    ],
  });
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/json-to-kotlin/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
