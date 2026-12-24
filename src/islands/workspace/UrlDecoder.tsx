import { useState } from 'react';
import urlDecoder from '../../registry/tools/url-decoder';
import { engine } from '../../engines/url-decode';
import type { UrlParts } from '../../engines/url-decode/parts';
import { PartsTable } from './PartsTable';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function UrlDecoder({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: urlDecoder.limits,
    inputLabel: 'Encoded URL or query string',
    outputLabel: 'Decoded text',
    language: 'plain',
    outputLanguage: 'plain',
    allowWhitespaceOnly: true,
    sampleInput: sample,
    processLabel: 'Decode URL',
    processIcon: 'swap_horiz',
    validLabel: 'Decoded URL',
    invalidLabel: 'Malformed percent encoding',
    downloadName: 'url-decoded.txt',
    downloadUploadedSuffix: '.decoded.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.txt,.url,text/plain',
    inputPlaceholder: 'Paste percent-encoded text or URLs to decode locally, or drop a .txt file',
    outputPlaceholder: 'Decoded UTF-8 text will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    outputView: {
      label: 'Parts',
      textLabel: 'Decoded text',
      regionLabel: 'Parts of the address',
      optional: true,
      textFirst: true,
      render: (data) => {
        const { address, params } = data as UrlParts;
        return (
          <PartsTable
            groups={[
              ...(address.length > 0 ? [{ title: 'Address', rows: address }] : []),
              ...(params.length > 0
                ? [
                    {
                      title: `Query parameters (${params.length})`,
                      rows: params.map((p) => ({ label: p.name, value: p.value })),
                    },
                  ]
                : []),
            ]}
          />
        );
      },
    },
    options: [
      {
        type: 'checkbox',
        id: 'plusForSpace',
        label: 'Treat "+" as space',
        hint: 'For data sent by an HTML form.',
        default: false,
      },
    ],
    autoPreferenceKey: 'cdt:ws:' + slug,
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/url-decode/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
