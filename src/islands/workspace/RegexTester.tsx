import regexTester from '../../registry/tools/regex-tester';
import { RegexWorkspace, type RegexWorkspaceConfig } from './RegexWorkspace';

const DEFAULT_SAMPLE = [
  'Release dates:',
  '2026-12-18 (Prompt 18 checkpoint)',
  '2027-01-05 (Follow-up audit)',
].join('\n');

function makeWorker(): Worker {
  return new Worker(new URL('../../engines/regex-test/worker.ts', import.meta.url), {
    type: 'module',
  });
}

function resolveSample(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return DEFAULT_SAMPLE;
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as { text?: unknown };
      if (typeof parsed.text === 'string' && parsed.text.length > 0) return parsed.text;
    } catch {
      return DEFAULT_SAMPLE;
    }
  }
  return trimmed;
}

export function RegexTester({
  name,
  sample,
  slug,
}: {
  name: string;
  sample: string;
  slug: string;
}) {
  const config: RegexWorkspaceConfig = {
    toolName: name,
    ...(regexTester.limits ? { limits: regexTester.limits } : {}),
    defaultPattern: '(?<year>\\d{4})-(\\d{2})-(\\d{2})',
    defaultFlags: 'g',
    defaultReplacement: '$2/$3/$<year>',
    sampleInput: resolveSample(sample),
    accept: '.txt,.log,.csv,.json,text/plain',
    inputPlaceholder: 'Paste text or upload a file to match against your JavaScript regex…',
    autoPreferenceKey: 'cdt:ws:' + slug,
  };

  return <RegexWorkspace config={config} createWorker={makeWorker} />;
}
