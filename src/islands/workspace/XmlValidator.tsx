import { useState } from 'react';
import xmlValidator from '../../registry/tools/xml-validator';
import { engine } from '../../engines/xml-validate';
import { ToolWorkspace, type WorkspaceConfig } from './ToolWorkspace';

export function XmlValidator({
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
    limits: xmlValidator.limits,
    inputLabel: 'Input XML',
    outputLabel: 'Validation summary',
    language: 'xml',
    outputLanguage: 'plain',
    outputMode: 'report',
    sampleInput: sample,
    processLabel: 'Validate XML',
    processIcon: 'check_circle',
    validLabel: 'Well-formed XML',
    invalidLabel: 'Malformed XML',
    downloadName: 'xml-validation.txt',
    downloadUploadedSuffix: '.validation.txt',
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.xml,application/xml,text/xml,text/plain',
    inputPlaceholder: 'Paste XML to check XML 1.0 well-formedness, or drop an .xml file',
    outputPlaceholder: 'Validation results will appear here.',
    dataHandlingHref: '#limits-and-resource-protection',
    options: [],
    autoPreferenceKey: 'cdt:ws:' + slug,
  };
  return (
    <ToolWorkspace
      key={session}
      config={config}
      inlineEngine={engine}
      createWorker={() =>
        new Worker(new URL('../../engines/xml-validate/worker.ts', import.meta.url), {
          type: 'module',
        })
      }
      onReset={() => setSession((s) => s + 1)}
    />
  );
}
