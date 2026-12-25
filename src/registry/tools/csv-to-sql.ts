import type { ToolDefinition } from '../types';

// Spec: docs/TOOLS.md §6.
export default {
  id: 'csv-to-sql',
  slug: 'csv-to-sql',
  name: 'CSV to SQL Converter',
  icon: 'database',
  shortDescription: 'Turn a table into CREATE TABLE and INSERT statements.',
  primaryCategory: 'csv-tools',
  secondaryCategories: ['sql-tools'],
  aliases: [
    'csv to insert',
    'csv to sql insert',
    'csv to mysql',
    'csv to postgresql',
    'excel to sql',
    'import csv sql',
  ],
  template: 'transform',
  io: { input: ['csv'], output: ['sql'] },
  relatedToolIds: ['sql-formatter', 'csv-to-json', 'excel-to-csv', 'csv-to-markdown'],
  featured: false,
  status: 'published',
  lastMeaningfulModified: '2026-12-25',
  privacy: 'local',
  limits: {
    hardBytes: 10 * 1024 * 1024,
    softBytes: 1024 * 1024,
    workerThresholdBytes: 64 * 1024,
    timeoutMs: 30000,
  },
  engine: { module: 'csv-to-sql', worker: 'threshold' },
  seo: {
    title: 'CSV to SQL Converter – CREATE and INSERT',
    description:
      'Paste CSV and copy CREATE TABLE and INSERT statements for PostgreSQL, MySQL, SQLite or SQL Server. Column types are read from the data.',
  },
  references: [
    { title: 'PostgreSQL: INSERT', url: 'https://www.postgresql.org/docs/current/sql-insert.html' },
    { title: 'SQLite: Datatypes', url: 'https://www.sqlite.org/datatype3.html' },
  ],
} satisfies ToolDefinition;
