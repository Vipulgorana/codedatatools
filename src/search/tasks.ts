/**
 * Everyday words for a job, and the jobs the search offers before anything is typed (ADR-128).
 * Tool IDs only; names and links come from the registry.
 */

/** Phrases people type, and the tools that do the job. The best tool comes first. */
export const TASKS: readonly { phrases: readonly string[]; tools: readonly string[] }[] = [
  {
    phrases: [
      'fix broken json',
      'broken json',
      'fix invalid json',
      'my json has an error',
      'unreadable json',
    ],
    tools: ['json-repair', 'json-validator', 'json-formatter'],
  },
  {
    phrases: ['photo under kb', 'image under kb', 'reduce photo size', 'make photo smaller'],
    tools: ['image-compressor', 'passport-photo-maker', 'image-resizer'],
  },
  {
    phrases: ['sign a document', 'sign document', 'sign a contract', 'add signature to document'],
    tools: ['sign-pdf', 'signature-maker'],
  },
];

/** `wideOnly`: left out on phones, where the list would get long. */
export const COMMON_JOBS: readonly { tool: string; label: string; wideOnly?: true }[] = [
  { tool: 'image-compressor', label: 'Get a photo under 50 KB' },
  { tool: 'compress-pdf', label: 'Make a PDF small enough to email' },
  { tool: 'heic-to-jpg', label: 'Open iPhone photos on a PC' },
  { tool: 'csv-to-excel', label: 'Open a CSV in Excel' },
  { tool: 'json-formatter', label: 'Format messy JSON', wideOnly: true },
  { tool: 'json-repair', label: 'Fix broken JSON' },
  { tool: 'jwt-decoder', label: 'Decode a JWT' },
];
