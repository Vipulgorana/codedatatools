import { useState } from 'react';
import entityEncoder from '../../registry/tools/html-entity-encoder';
import { engine } from '../../engines/html-entity-encode';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function HtmlEntityEncoder({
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
    limits: entityEncoder.limits,
    inputLabel: 'Input text',
    outputLabel: 'Encoded HTML entities',
    language: 'plain',
    outputLanguage: 'plain',
    allowWhitespaceOnly: true,
    sampleInput: sample,
    processLabel: 'Encode Entities',
    processIcon: 'html',
    validLabel: 'Encoded entities',
    invalidLabel: 'Invalid Unicode',
    downloadName: 'encoded-entities.txt',
    downloadUploadedSuffix: '.entities.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.txt,.html,.htm,text/plain,text/html',
    inputPlaceholder: 'Paste text or markup snippets to escape into HTML character references',
    outputPlaceholder: 'HTML entity encoded text will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'mode',
        label: 'Mode',
        default: 'minimal',
        inlineOnDesktop: true,
        choices: [
          { value: 'minimal', label: 'Minimal (& < > " \')' },
          { value: 'non-ascii-numeric', label: 'All non-ASCII (numeric)' },
          { value: 'named', label: 'Named HTML5 entities' },
        ],
      },
      {
        type: 'select',
        id: 'numericFormat',
        label: 'Numeric fallback base',
        default: 'decimal',
        choices: [
          { value: 'decimal', label: 'Decimal (&#128640;)' },
          { value: 'hex', label: 'Hexadecimal (&#x1f680;)' },
        ],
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
        new Worker(new URL('../../engines/html-entity-encode/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
