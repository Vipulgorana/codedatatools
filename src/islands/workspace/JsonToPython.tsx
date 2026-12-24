import { useState } from 'react';
import jsonToPython from '../../registry/tools/json-to-python';
import { engine } from '../../engines/json-to-python';
import { ToolWorkspace } from './ToolWorkspace';
import { datesOption, typesConfig } from './types-config';

export function JsonToPython(props: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config = typesConfig({
    ...props,
    limits: jsonToPython.limits,
    language: 'Python',
    file: 'models.py',
    options: [
      {
        type: 'select',
        id: 'style',
        label: 'Written as',
        default: 'pydantic',
        choices: [
          { value: 'pydantic', label: 'Pydantic' },
          { value: 'dataclass', label: 'Dataclasses' },
          { value: 'typeddict', label: 'TypedDict' },
        ],
      },
      datesOption('For Pydantic: a text such as 2025-11-03T14:30:00Z becomes a datetime.'),
    ],
  });
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/json-to-python/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
