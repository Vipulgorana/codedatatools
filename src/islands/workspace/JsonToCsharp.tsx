import { useState } from 'react';
import jsonToCsharp from '../../registry/tools/json-to-csharp';
import { engine } from '../../engines/json-to-csharp';
import { ToolWorkspace } from './ToolWorkspace';
import { datesOption, typesConfig } from './types-config';

export function JsonToCsharp(props: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config = typesConfig({
    ...props,
    limits: jsonToCsharp.limits,
    language: 'C#',
    file: 'Root.cs',
    options: [
      {
        type: 'select',
        id: 'style',
        label: 'Written as',
        default: 'class',
        choices: [
          { value: 'class', label: 'Classes' },
          { value: 'record', label: 'Records' },
        ],
      },
      {
        type: 'select',
        id: 'library',
        label: 'Library',
        default: 'system',
        choices: [
          { value: 'system', label: 'Built into .NET' },
          { value: 'newtonsoft', label: 'Newtonsoft' },
        ],
      },
      datesOption('A text such as 2025-11-03T14:30:00Z becomes a DateTimeOffset.'),
      {
        type: 'checkbox',
        id: 'decimals',
        label: 'Decimal for prices',
        hint: 'Uses decimal instead of double, so 0.1 + 0.2 is exactly 0.3.',
        default: false,
      },
    ],
  });
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/json-to-csharp/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
