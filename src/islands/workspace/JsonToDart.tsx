import { useState } from 'react';
import jsonToDart from '../../registry/tools/json-to-dart';
import { engine } from '../../engines/json-to-dart';
import { ToolWorkspace } from './ToolWorkspace';
import { datesOption, typesConfig } from './types-config';

export function JsonToDart(props: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config = typesConfig({
    ...props,
    limits: jsonToDart.limits,
    language: 'Dart',
    file: 'root.dart',
    options: [datesOption('A text such as 2025-11-03T14:30:00Z becomes a DateTime.')],
  });
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/json-to-dart/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
