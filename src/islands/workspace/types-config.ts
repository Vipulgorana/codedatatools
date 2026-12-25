import type { WorkspaceLimits } from '../../workspace/limits';
import type { OptionSpec, WorkspaceConfig } from './ToolWorkspace';

/** What the tools that turn JSON into classes have in common. */
export function typesConfig(tool: {
  name: string;
  slug: string;
  sample: string;
  limits: Partial<WorkspaceLimits>;
  language: string;
  file: string;
  options: readonly OptionSpec[];
  /** What the class for the whole document is called in the settings. */
  rootLabel?: string;
}): WorkspaceConfig {
  return {
    toolName: tool.name,
    limits: tool.limits,
    sampleInput: tool.sample,
    dataHandlingHref: '#limits-and-resource-protection',
    autoPreferenceKey: 'cdt:ws:' + tool.slug,
    inputLabel: 'JSON',
    outputLabel: `${tool.language} code`,
    language: 'json',
    outputLanguage: 'plain',
    processLabel: `Make ${tool.language}`,
    processIcon: 'code',
    validLabel: 'Code ready',
    invalidLabel: 'Invalid JSON',
    downloadName: tool.file,
    downloadMime: 'text/plain;charset=utf-8',
    accept: '.json,.jsonl,.ndjson,application/json,text/plain',
    inputPlaceholder: 'Paste a JSON response, or drop a .json file',
    outputPlaceholder: `The ${tool.language} code will appear here.`,
    options: [
      {
        type: 'text',
        id: 'rootName',
        label: tool.rootLabel ?? 'Class name',
        hint: 'For the whole document. The others are named after their keys.',
        default: 'Root',
        placeholder: 'Root',
        short: true,
      },
      ...tool.options,
    ],
  };
}

export const datesOption = (hint: string, on = true): OptionSpec => ({
  type: 'checkbox',
  id: 'dates',
  label: 'Read dates',
  hint,
  default: on,
});
