import { useState } from 'react';
import entityDecoder from '../../registry/tools/html-entity-decoder';
import { engine } from '../../engines/html-entity-decode';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function HtmlEntityDecoder({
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
    limits: entityDecoder.limits,
    inputLabel: 'HTML entities input',
    outputLabel: 'Decoded plain text',
    language: 'plain',
    outputLanguage: 'plain',
    allowWhitespaceOnly: true,
    sampleInput: sample,
    processLabel: 'Decode Entities',
    processIcon: 'web',
    validLabel: 'Decoded text',
    invalidLabel: 'Invalid input',
    downloadName: 'decoded-entities.txt',
    downloadUploadedSuffix: '.decoded.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.txt,.html,.htm,text/plain,text/html',
    inputPlaceholder: 'Paste HTML entity references (named, decimal, or hex) to decode locally',
    outputPlaceholder: 'Decoded plain text will appear here (never rendered as live HTML).',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'checkbox',
        id: 'attributeContext',
        label: 'Attribute value rules',
        hint: 'Keeps &name= as written when the semicolon is missing.',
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
        new Worker(new URL('../../engines/html-entity-decode/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
