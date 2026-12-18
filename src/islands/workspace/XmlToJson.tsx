import { useState } from 'react';
import xmlToJson from '../../registry/tools/xml-to-json';
import { engine } from '../../engines/xml-to-json';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function XmlToJson({ name, sample, slug }: { name: string; sample: string; slug: string }) {
  const [session, setSession] = useState(0);
  const config: WorkspaceConfig = {
    toolName: name,
    limits: xmlToJson.limits,
    inputLabel: 'Input XML',
    outputLabel: 'JSON output',
    language: 'xml',
    outputLanguage: 'json',
    sampleInput: sample,
    processLabel: 'Convert to JSON',
    processIcon: 'data_object',
    validLabel: 'Converted JSON',
    invalidLabel: 'Conversion error',
    downloadName: 'output.json',
    downloadUploadedSuffix: '.json',
    downloadMime: 'application/json;charset=utf-8',
    accept: '.xml,application/xml,text/xml,text/plain',
    inputPlaceholder: 'Paste XML to convert to JSON, or drop an .xml file',
    outputPlaceholder: 'JSON output will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [
      {
        type: 'select',
        id: 'indent',
        label: 'Indentation',
        default: '2',
        inlineOnDesktop: true,
        choices: [
          { value: '2', label: '2 spaces' },
          { value: '4', label: '4 spaces' },
          { value: 'compact', label: 'Compact (minified)' },
        ],
      },
      {
        type: 'select',
        id: 'attributePrefix',
        label: 'Attribute prefix',
        default: '@',
        choices: [
          { value: '@', label: '@ (default)' },
          { value: '_', label: '_' },
          { value: '', label: 'None' },
        ],
      },
      {
        type: 'select',
        id: 'textKey',
        label: 'Text content key',
        default: '#text',
        choices: [
          { value: '#text', label: '#text (default)' },
          { value: '$text', label: '$text' },
          { value: 'text', label: 'text' },
        ],
      },
      {
        type: 'select',
        id: 'arrayMode',
        label: 'Child elements',
        default: 'repeated',
        choices: [
          { value: 'repeated', label: 'Array when repeated' },
          { value: 'always', label: 'Always arrays' },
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
        new Worker(new URL('../../engines/xml-to-json/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
