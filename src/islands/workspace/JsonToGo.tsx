import { useState } from 'react';
import jsonToGo from '../../registry/tools/json-to-go';
import { engine } from '../../engines/json-to-go';
import { ToolWorkspace } from './ToolWorkspace';
import { datesOption, typesConfig } from './types-config';

export function JsonToGo(props: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config = typesConfig({
    ...props,
    limits: jsonToGo.limits,
    language: 'Go',
    file: 'types.go',
    rootLabel: 'Type name',
    options: [datesOption('A text such as 2025-11-03T14:30:00Z becomes a time.Time.')],
  });
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/json-to-go/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
