import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'sql-minifier',
  slug: 'sql-minifier',
  name: 'SQL Minifier',
  icon: 'compress',
  shortDescription: 'Minify SQL to one line without breaking strings, hints or comments.',
  primaryCategory: 'sql-tools',
  secondaryCategories: [],
  aliases: ['compress sql', 'minify sql'],
  template: 'transform',
  io: { input: ['sql'], output: ['sql'] },
  relatedToolIds: ['sql-formatter', 'json-escape'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'sql-minify', worker: 'threshold' },
  seo: {
    title: 'SQL Minifier Online – Compact SQL Queries',
    description:
      'Put a multi-line SQL query on one line for a config value or JSON field. Strings and hints are kept, and ordinary comments can be removed or kept.',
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
    {
      title: 'SQL Server GO Command',
      url: 'https://learn.microsoft.com/en-us/sql/t-sql/language-elements/sql-server-utilities-statements-go',
    },
  ],
} satisfies ToolDefinition;
