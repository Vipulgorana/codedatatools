import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'sql-minifier',
  slug: 'sql-minifier',
  name: 'SQL Minifier',
  icon: 'compress',
  shortDescription:
    'Compact SQL safely while preserving literals, dollar-quoting, placeholders and hints.',
  primaryCategory: 'sql-tools',
  secondaryCategories: [],
  aliases: ['compress sql', 'minify sql'],
  template: 'transform',
  io: { input: ['sql'], output: ['sql'] },
  relatedToolIds: ['sql-formatter'],
  featured: false,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'sql-minify', worker: 'threshold' },
  seo: {
    title: 'SQL Minifier Online – Compact SQL Safely Locally',
    description:
      'Minify Standard SQL, PostgreSQL and MySQL in browser memory without touching literals, identifiers, PostgreSQL dollar quotes or /*+ optimizer hints */.',
  },
  references: [
    {
      title: 'PostgreSQL Lexical Structure Documentation',
      url: 'https://www.postgresql.org/docs/current/sql-syntax-lexical.html',
    },
    {
      title: 'MySQL 8.4 Optimizer Hints Syntax',
      url: 'https://dev.mysql.com/doc/refman/8.4/en/optimizer-hints.html',
    },
  ],
} satisfies ToolDefinition;
