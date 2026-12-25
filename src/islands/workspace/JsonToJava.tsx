import { useState } from 'react';
import jsonToJava from '../../registry/tools/json-to-java';
import { engine } from '../../engines/json-to-java';
import { ToolWorkspace } from './ToolWorkspace';
import { datesOption, typesConfig } from './types-config';

export function JsonToJava(props: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config = typesConfig({
    ...props,
    limits: jsonToJava.limits,
    language: 'Java',
    file: 'Root.java',
    options: [
      {
        type: 'select',
        id: 'style',
        label: 'Written as',
        default: 'record',
        choices: [
          { value: 'record', label: 'Records' },
          { value: 'class', label: 'Classes' },
        ],
      },
      {
        type: 'select',
        id: 'library',
        label: 'Library',
        default: 'jackson',
        choices: [
          { value: 'jackson', label: 'Jackson' },
          { value: 'gson', label: 'Gson' },
        ],
      },
      datesOption(
        'A text such as 2025-11-03T14:30:00Z becomes an OffsetDateTime. Jackson needs its jsr310 module for that, and Gson an adapter.',
        false,
      ),
    ],
  });
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/json-to-java/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
