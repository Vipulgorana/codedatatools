import { useState } from 'react';
import jsonToRust from '../../registry/tools/json-to-rust';
import { engine } from '../../engines/json-to-rust';
import { ToolWorkspace } from './ToolWorkspace';
import { typesConfig } from './types-config';

export function JsonToRust(props: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config = typesConfig({
    ...props,
    limits: jsonToRust.limits,
    language: 'Rust',
    file: 'types.rs',
    rootLabel: 'Struct name',
    options: [],
  });
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/json-to-rust/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
