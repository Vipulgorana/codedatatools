import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6. Draft until founder reviews content and approves publication.
export default {
  id: 'sql-formatter',
  slug: 'sql-formatter',
  name: 'SQL Formatter',
  icon: 'database',
  shortDescription:
    'Format Standard SQL, PostgreSQL and MySQL queries with token-preserving indents.',
  primaryCategory: 'sql-tools',
  secondaryCategories: [],
  aliases: ['sql beautifier', 'pretty print sql', 'format sql'],
  template: 'transform',
  io: { input: ['sql'], output: ['sql'] },
  relatedToolIds: ['sql-minifier'],
  featured: true,
  status: 'draft',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'sql-format', worker: 'threshold' },
  seo: {
    title: 'SQL Formatter Online – Standard, PostgreSQL & MySQL',
    description:
      'Format Standard SQL, PostgreSQL and MySQL locally in your browser. Preserves strings, dollar-quotes, identifiers, hints and placeholders without executing SQL.',
  },
  references: [
    {
      title: 'PostgreSQL Lexical Structure Documentation',
      url: 'https://www.postgresql.org/docs/current/sql-syntax-lexical.html',
    },
    {
      title: 'MySQL 8.4 Language Structure & Comment Syntax',
      url: 'https://dev.mysql.com/doc/refman/8.4/en/language-structure.html',
    },
  ],
} satisfies ToolDefinition;
