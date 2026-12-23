import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'sql-formatter',
  slug: 'sql-formatter',
  name: 'SQL Formatter',
  icon: 'database',
  shortDescription: 'Format SQL clause by clause without changing strings or placeholders.',
  primaryCategory: 'sql-tools',
  secondaryCategories: [],
  aliases: ['sql beautifier', 'pretty print sql', 'format sql', 'tsql formatter'],
  template: 'transform',
  io: { input: ['sql'], output: ['sql'] },
  relatedToolIds: ['sql-minifier', 'text-diff'],
  featured: true,
  status: 'published',
  lastMeaningfulModified: '2026-12-23',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 512 * 1024,
    workerThresholdBytes: 128 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'sql-format', worker: 'threshold' },
  seo: {
    title: 'SQL Formatter: SQL Server, PostgreSQL, MySQL',
    description:
      'Lay out a long SQL query clause by clause for SQL Server, PostgreSQL, MySQL or standard SQL. Strings stay as written and nothing is executed.',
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
    {
      title: 'Transact-SQL Reserved Keywords',
      url: 'https://learn.microsoft.com/en-us/sql/t-sql/language-elements/reserved-keywords-transact-sql',
    },
  ],
} satisfies ToolDefinition;
