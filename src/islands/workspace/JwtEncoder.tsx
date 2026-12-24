import { useState } from 'react';
import jwtEncoder from '../../registry/tools/jwt-encoder';
import { engine, EXAMPLE_SECRET } from '../../engines/jwt-encode';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function JwtEncoder({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: jwtEncoder.limits,
    sampleInput: sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + slug,

    inputLabel: 'Payload',
    outputLabel: 'Signed token',
    language: 'json',
    outputLanguage: 'plain',
    processLabel: 'Sign token',
    processIcon: 'key',
    validLabel: 'Token signed',
    invalidLabel: 'Not signed yet',
    downloadName: 'token.jwt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.json,application/json,text/plain',
    inputPlaceholder: '{"sub": "42", "exp": 1767225600}',
    outputPlaceholder: 'The token will appear here.',
    options: [
      {
        type: 'text',
        id: 'secret',
        label: 'Secret',
        hint: 'Replace this example. It is only used in this tab, not stored and not sent anywhere.',
        default: EXAMPLE_SECRET,
      },
      {
        type: 'select',
        id: 'algorithm',
        label: 'Algorithm',
        default: 'HS256',
        choices: [
          { value: 'HS256', label: 'HS256' },
          { value: 'HS384', label: 'HS384' },
          { value: 'HS512', label: 'HS512' },
        ],
      },
      {
        type: 'select',
        id: 'secretFormat',
        label: 'Secret is',
        default: 'text',
        choices: [
          { value: 'text', label: 'Text' },
          { value: 'base64', label: 'Base64' },
        ],
      },
      {
        type: 'text',
        id: 'keyId',
        label: 'Key ID',
        hint: 'Goes into the header as kid. Leave it empty if you have only one key.',
        default: '',
        short: true,
      },
    ],
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/jwt-encode/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
