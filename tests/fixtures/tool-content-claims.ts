/**
 * Statements on tool pages that name an input and what the tool does with it. Each case is run
 * through the real engine by tests/unit/tool-content.test.ts, which also checks that the page still
 * contains the text, so neither side can change alone. Examples in front matter need no entry:
 * their output is computed at build time.
 */
export interface Claim {
  tool: string;
  /** The page must contain this text unless `quoted` is false (the page describes it in words). */
  input: string;
  options?: Record<string, unknown>;
  quoted?: boolean;
  /** Exact output. Shown on the page unless `quoted` is false. */
  output?: string;
  /** Parts of the output that the page mentions. */
  contains?: readonly string[];
  /** Diagnostic code, and the message or the part of it that the page quotes. */
  code?: string;
  message?: string;
  line?: number;
}

export const claims: readonly Claim[] = [
  // json-minifier
  {
    tool: 'json-minifier',
    input: '{\n  "debug": false,\n  "level": "info",\n}',
    code: 'JSON_TRAILING_COMMA',
    message: 'Remove the trailing comma.',
    line: 3,
  },
  {
    tool: 'json-minifier',
    input: '{"logDir": "C:\\data\\logs"}',
    code: 'JSON_INVALID_ESCAPE',
    message: 'Invalid JSON escape.',
  },
  {
    tool: 'json-minifier',
    input: '{"logDir": "C:\\\\data\\\\logs"}',
    contains: ['C:\\\\data'],
  },
  { tool: 'json-minifier', input: '{"dir":"C:\\temp"}', quoted: false, contains: ['C:\\temp'] },
  {
    tool: 'json-minifier',
    input: '{"a":1}\n{"a":2}',
    quoted: false,
    code: 'JSON_TRAILING_CONTENT',
    message: 'This looks like NDJSON (one JSON value per line)',
  },
  { tool: 'json-minifier', input: "{'active': True}", code: 'JSON_EXPECTED_KEY' },
  // json-to-csv
  { tool: 'json-to-csv', input: '{"a":{"b":{"c":1}}}', output: 'a.b.c\n1', quoted: false },
  { tool: 'json-to-csv', input: '[{"a.b":1,"a":{"b":2}}]', contains: ['a.b,a.b (2)'] },
  {
    tool: 'json-to-csv',
    input: '[{"balance":-5,"note":"=SUM(A1)"}]',
    options: { protectFormulas: true },
    output: "balance,note\n'-5,'=SUM(A1)",
    code: 'CSV_FORMULA_INJECTION',
  },
  { tool: 'json-to-csv', input: '{"items":[{"id":1}]}', contains: ['items\n'] },
  {
    tool: 'json-to-csv',
    input: '[1,2]',
    quoted: false,
    code: 'CSV_UNSUPPORTED_SHAPE',
    message: 'Array item 0 is number; expected a JSON array of objects or a single object.',
  },
  { tool: 'json-to-csv', input: '[{"value":1},{"value":2}]', contains: ['value\n1\n2'] },
  // base64-encoder
  { tool: 'base64-encoder', input: '>>>???', output: 'Pj4+Pz8/' },
  {
    tool: 'base64-encoder',
    input: '>>>???',
    options: { alphabet: 'url-safe', padding: false },
    output: 'Pj4-Pz8_',
  },
  { tool: 'base64-encoder', input: 'user:pass', output: 'dXNlcjpwYXNz' },
  { tool: 'base64-encoder', input: 'user:pass\n', quoted: false, output: 'dXNlcjpwYXNzCg==' },
  // css-minifier: the known problems below are defects. Remove a row when the engine is fixed.
  {
    tool: 'css-minifier',
    input: '.menu { & .item { color: teal; } }',
    quoted: false,
    contains: ['&.item'],
  },
  {
    tool: 'css-minifier',
    input: '@container sidebar (min-width: 20em) { a { b: c } }',
    quoted: false,
    contains: ['sidebar(min-width:20em)'],
  },
  {
    tool: 'css-minifier',
    input: '@scope (.a) to (.b) { c { d: e } }',
    quoted: false,
    contains: ['to(.b)'],
  },
  {
    tool: 'css-minifier',
    input: 'a { width: abs(1px - 2px); }',
    quoted: false,
    contains: ['abs(1px-2px)'],
  },
  {
    tool: 'css-minifier',
    input: 'a { width: -webkit-calc(100% - 10px); }',
    quoted: false,
    contains: ['-webkit-calc(100%-10px)'],
  },
  {
    tool: 'css-minifier',
    input: '@media print {\n  .sidebar { display: none;\n}',
    code: 'CSS_UNCLOSED_BRACE',
    message: 'Unclosed "{" brace block in CSS.',
    line: 1,
  },
  { tool: 'css-minifier', input: '@media print { .ad { } }', contains: ['.ad{}'] },
  {
    tool: 'css-minifier',
    input: '@media print { .ad { } }',
    options: { restructure: true },
    code: 'CSS_UNEXPECTED_CLOSE_BRACE',
    message: 'Unexpected "}" with no matching "{".',
  },
  // uuid-generator
  {
    tool: 'uuid-generator',
    input: 'count=0',
    quoted: false,
    code: 'UUID_INVALID_COUNT',
    message: 'Count must be an integer between 1 and 1000.',
  },
];
