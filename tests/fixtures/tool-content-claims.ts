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
  // json-formatter
  {
    tool: 'json-formatter',
    input: '{"size": "5" wide"}',
    code: 'JSON_MISSING_COMMA',
    message: 'Expected a comma or the closing delimiter.',
  },
  { tool: 'json-formatter', input: '{"size": "5\\" wide"}', contains: ['5\\" wide'] },
  {
    tool: 'json-formatter',
    input: '<!doctype html>',
    quoted: false,
    code: 'JSON_UNEXPECTED_CHARACTER',
    message: 'Expected a JSON value.',
  },
  {
    tool: 'json-formatter',
    input: "{'a': 1}",
    quoted: false,
    code: 'JSON_EXPECTED_KEY',
    message: 'Expected a double-quoted member name.',
  },
  // json-validator
  {
    tool: 'json-validator',
    input: '{\n  "name": "nightly",\n  "days": [1, 3, 5}\n}',
    code: 'JSON_MISSING_COMMA',
    line: 3,
  },
  {
    tool: 'json-validator',
    input: '{\n  "name": "nightly",\n  "days": [1, 3, 5]\n}',
    contains: ['Valid JSON'],
  },
  {
    tool: 'json-validator',
    input: '{"zip": 01234}',
    code: 'JSON_INVALID_NUMBER',
    message: 'Invalid number continuation.',
  },
  { tool: 'json-validator', input: '{"zip": "01234"}', contains: ['Valid JSON'] },
  {
    tool: 'json-validator',
    input: '{"due": 2024-01-05}',
    code: 'JSON_MISSING_COMMA',
    message: 'Expected a comma or the closing delimiter.',
  },
  { tool: 'json-validator', input: '[1e400]', quoted: false, contains: ['Valid JSON'] },
  {
    tool: 'json-validator',
    input: '{"a": "x\ty"}',
    quoted: false,
    code: 'JSON_CONTROL_CHARACTER_IN_STRING',
    message: 'Escape the control character.',
  },
  {
    tool: 'json-validator',
    input: '{"a": [1',
    quoted: false,
    code: 'JSON_UNEXPECTED_END',
    message: 'Expected a complete JSON value.',
  },
  // json-viewer
  {
    tool: 'json-viewer',
    input: '{"a":1}\n{"a":2}',
    quoted: false,
    code: 'JSON_TRAILING_CONTENT',
    message: 'This looks like NDJSON (one JSON value per line), which this tool does not process.',
  },
  // json-repair
  {
    tool: 'json-repair',
    input: "{'status': 'can't connect'}",
    code: 'REPAIR_AMBIGUOUS_SYNTAX',
    message: 'Missing comma or unexpected token between items',
  },
  {
    tool: 'json-repair',
    input: "{'status': \"can't connect\"}",
    contains: ['"status": "can\'t connect"'],
  },
  { tool: 'json-repair', input: 'callback({"id":1})', code: 'REPAIR_AMBIGUOUS_SYNTAX' },
  { tool: 'json-repair', input: 'const x = {"id":1}', code: 'REPAIR_AMBIGUOUS_SYNTAX' },
  { tool: 'json-repair', input: '{"id":1};', quoted: false, code: 'REPAIR_UNSUPPORTED_CONSTRUCT' },
  {
    tool: 'json-repair',
    input: '{"id":1}\n{"id":2}',
    quoted: false,
    code: 'JSON_TRAILING_CONTENT',
  },
  { tool: 'json-repair', input: '{"dir": "C:\\data"}', code: 'JSON_INVALID_ESCAPE' },
  { tool: 'json-repair', input: '{"dir": "C:\\new"}', quoted: false, contains: ['C:\\new'] },
  ...['NaN', 'Infinity', 'undefined', '0x10', '007'].map((v) => ({
    tool: 'json-repair',
    input: `{"a": ${v}}`,
    quoted: false,
    code: 'REPAIR_UNSUPPORTED_CONSTRUCT',
  })),
  ...['.5', '“x”', ''].map((v) => ({
    tool: 'json-repair',
    input: `{"a": ${v}}`,
    quoted: false,
    code: 'REPAIR_AMBIGUOUS_SYNTAX',
  })),
  { tool: 'json-repair', input: '{"a": [1', quoted: false, code: 'JSON_UNEXPECTED_END' },
  // json-diff
  {
    tool: 'json-diff',
    input: JSON.stringify({ left: '{"a":null,"b":"5"}', right: '{"b":5}' }),
    quoted: false,
    contains: ['- $.a: null', '~ $.b: "5" → 5'],
  },
  {
    tool: 'json-diff',
    input: JSON.stringify({ left: '{"port":1,"port":2}', right: '{"port":1}' }),
    quoted: false,
    contains: ['- $["port (2)"]: 2'],
    code: 'JSON_DUPLICATE_KEY',
  },
  {
    tool: 'json-diff',
    input: JSON.stringify({ left: '[10.0, 1e0]', right: '[10, 1]' }),
    options: { numericMode: 'numeric-value' },
    quoted: false,
    contains: ['No structural differences.'],
  },
  {
    tool: 'json-diff',
    input: JSON.stringify({ left: '{"a":', right: '{}' }),
    quoted: false,
    code: 'DIFF_LEFT_INVALID',
    message: 'Left JSON: Expected a complete JSON value.',
  },
  // json-escape
  {
    tool: 'json-escape',
    input: 'SELECT name\nFROM users',
    quoted: false,
    output: 'SELECT name\\nFROM users',
  },
  {
    tool: 'json-escape',
    input: 'a </script>',
    quoted: false,
    options: { escapeSlash: true },
    output: 'a <\\/script>',
  },
  // json-unescape
  { tool: 'json-unescape', input: 'C:\\new\\Users', code: 'JSON_INVALID_ESCAPE' },
  { tool: 'json-unescape', input: 'C:\\new', quoted: false, output: 'C:\new' },
  { tool: 'json-unescape', input: '{"a":"b"}', code: 'JSON_UNESCAPED_QUOTE' },
  { tool: 'json-unescape', input: "it\\'s", code: 'JSON_INVALID_ESCAPE' },
  { tool: 'json-unescape', input: ' "a"', quoted: false, code: 'JSON_UNESCAPED_QUOTE' },
  { tool: 'json-unescape', input: '\\uD83D\\uDE00', quoted: false, output: '😀' },
  // json-to-typescript
  { tool: 'json-to-typescript', input: '[{"a":null},{"a":1}]', contains: ['null | number'] },
  {
    tool: 'json-to-typescript',
    input: '{"date":{"year":2026}}',
    quoted: false,
    contains: ['date: DateType'],
  },
  {
    tool: 'json-to-typescript',
    input: '{"id":9007199254740993}',
    quoted: false,
    code: 'TS_PRECISION_LOSS_WARNING',
  },
  // json-to-yaml
  {
    tool: 'json-to-yaml',
    input: '{"when":"2026-12-23","s":"a\\r\\nb"}',
    quoted: false,
    contains: ['when: "2026-12-23"', 's: "a\\r\\nb"'],
  },
  // json-to-xml
  {
    tool: 'json-to-xml',
    input: '{"line":{"@sku":"X1","#text":"Widget & tax <v2>"}}',
    options: { useAttributePrefix: true },
    contains: ['<line sku="X1">Widget &amp; tax &lt;v2&gt;</line>'],
  },
  {
    tool: 'json-to-xml',
    input: '{"a b":1,"a_b":2,"soap:Body":3}',
    quoted: false,
    contains: ['<a_b>1</a_b>', '<a_b>2</a_b>', '<soap_Body>3</soap_Body>'],
    code: 'XML_KEY_SANITIZED',
  },
  {
    tool: 'json-to-xml',
    input: '{"x":"\\u0000"}',
    quoted: false,
    code: 'XML_UNSUPPORTED_CHARACTER',
  },
  // csv-to-json
  {
    tool: 'csv-to-json',
    input: 'a,b\n "1",2',
    quoted: false,
    contains: ['" \\"1\\""'],
  },
  {
    tool: 'csv-to-json',
    input: 'a\n"12"\n12',
    quoted: false,
    contains: ['"a": 12\n  },\n  {\n    "a": 12'],
  },
  {
    tool: 'csv-to-json',
    input: 'a,a\n1,2',
    quoted: false,
    contains: ['"a (2)": 2'],
    code: 'CSV_DUPLICATE_HEADER',
  },
  {
    tool: 'csv-to-json',
    input: 'a,b\n"x,2',
    quoted: false,
    code: 'CSV_UNTERMINATED_QUOTE',
    message: 'A quoted field is never closed.',
  },
  // xml-formatter
  {
    tool: 'xml-formatter',
    input: '<p><b>Bold</b> <i>Italic</i></p>',
    quoted: false,
    contains: ['<b>Bold</b>\n  <i>Italic</i>'],
  },
  // xml-minifier
  {
    tool: 'xml-minifier',
    input: '<p><b>Bold</b> <i>Italic</i></p>',
    output: '<p><b>Bold</b><i>Italic</i></p>',
    quoted: false,
  },
  {
    tool: 'xml-minifier',
    input: '<p xml:space="preserve"><b>A</b> <i>B</i></p>',
    quoted: false,
    contains: ['</b> <i>'],
  },
  {
    tool: 'xml-minifier',
    input: '<p>Hello <b>you</b></p>',
    output: '<p>Hello <b>you</b></p>',
  },
  // xml-validator
  { tool: 'xml-validator', input: '<a href="/s?q=1&page=2"/>', code: 'XML_INVALID_ENTITY_REF' },
  { tool: 'xml-validator', input: '<a width=10/>', code: 'XML_INVALID_ATTRIBUTE' },
  { tool: 'xml-validator', input: '<ul></UL>', code: 'XML_TAG_MISMATCH' },
  { tool: 'xml-validator', input: '<a/><b/>', code: 'XML_MULTIPLE_ROOTS' },
  { tool: 'xml-validator', input: '<m:entry/>', code: 'XML_UNBOUND_NAMESPACE' },
  // xml-to-json
  {
    tool: 'xml-to-json',
    input: '<a id="1"><id>2</id></a>',
    options: { attributePrefix: '' },
    contains: ['"id": "1",\n    "id": "2"'],
  },
  {
    tool: 'xml-to-json',
    input: '<p>Hello <b>big</b> world</p>',
    contains: ['"#text": "Hello  world"'],
    code: 'XML_JSON_LOSSY_CONVERSION',
  },
  // sql-formatter
  { tool: 'sql-formatter', input: 'selec * form t', output: 'selec * form t', quoted: false },
  {
    tool: 'sql-formatter',
    input: 'select 1 where a between 1 and 2 having count(*) > 2',
    quoted: false,
    contains: ['BETWEEN 1\nAND 2', 'count(*)> 2'],
  },
  {
    tool: 'sql-formatter',
    input: "select 'it\\'s'",
    quoted: false,
    code: 'SQL_UNTERMINATED_STRING',
    message: 'Unterminated single-quoted string literal.',
  },
  // sql-minifier
  {
    tool: 'sql-minifier',
    input: 'select 1 # x\nfrom t',
    output: 'select 1 # x from t',
    quoted: false,
  },
  {
    tool: 'sql-minifier',
    input: 'select 1 --x\nfrom t',
    options: { dialect: 'mysql' },
    output: 'select 1 - - x from t',
    quoted: false,
  },
  // css-formatter
  { tool: 'css-formatter', input: 'a{colr red}', quoted: false, contains: ['colr red'] },
  { tool: 'css-formatter', input: 'a{color:red;;}', quoted: false, contains: ['\n  ;\n'] },
  // html-formatter
  {
    tool: 'html-formatter',
    input: '<div><p>one<p>two</div>',
    code: 'HTML_UNCLOSED_TAG',
  },
  {
    tool: 'html-formatter',
    input: '<p>a   \n b</p>',
    quoted: false,
    output: '<p>a b</p>',
  },
  // html-entity-encoder
  {
    tool: 'html-entity-encoder',
    input: 'café 🚀',
    quoted: false,
    options: { mode: 'named' },
    output: 'caf&eacute; &#128640;',
  },
  { tool: 'html-entity-encoder', input: '&amp;', quoted: false, output: '&amp;amp;' },
  // html-entity-decoder
  { tool: 'html-entity-decoder', input: '?a=1&copy=2&region=eu', output: '?a=1©=2®ion=eu' },
  {
    tool: 'html-entity-decoder',
    input: '?a=1&copy=2&region=eu',
    options: { attributeContext: true },
    output: '?a=1&copy=2&region=eu',
  },
  { tool: 'html-entity-decoder', input: '&amp;lt;b&amp;gt;', quoted: false, output: '&lt;b&gt;' },
  { tool: 'html-entity-decoder', input: '&#150;', output: '–', quoted: false },
  // url-encoder
  { tool: 'url-encoder', input: "!*()'", quoted: false, output: "!*()'" },
  {
    tool: 'url-encoder',
    input: 'a+b c',
    quoted: false,
    options: { plusForSpace: true },
    output: 'a%2Bb+c',
  },
  {
    tool: 'url-encoder',
    input: '[::1]',
    quoted: false,
    options: { mode: 'full' },
    output: '%5B::1%5D',
  },
  // url-decoder
  {
    tool: 'url-decoder',
    input: '100% sure',
    code: 'URL_INVALID_PERCENT',
  },
  { tool: 'url-decoder', input: 'caf%E9', quoted: false, code: 'URL_INVALID_UTF8' },
  { tool: 'url-decoder', input: 'a%2', quoted: false, code: 'URL_INVALID_PERCENT' },
  // jwt-decoder
  { tool: 'jwt-decoder', input: 'abc.def', quoted: false, code: 'JWT_INVALID_SEGMENTS' },
  { tool: 'jwt-decoder', input: 'Bearer a.b.c', quoted: false, code: 'JWT_BEARER_PREFIX' },
  // base64-decoder
  {
    tool: 'base64-decoder',
    input: 'Zg=',
    code: 'BASE64_INVALID_PADDING',
  },
  { tool: 'base64-decoder', input: 'a+b-', quoted: false, code: 'BASE64_MIXED_ALPHABET' },
  {
    tool: 'base64-decoder',
    input: 'Basic dXNlcjpwYXNz',
    quoted: false,
    code: 'BASE64_WHITESPACE_NOT_ALLOWED',
  },
  // binary-translator
  { tool: 'binary-translator', input: '01000001', output: 'A' },
  // hex-to-text
  { tool: 'hex-to-text', input: '5A 6F C3 AB', quoted: false, output: 'Zoë' },
  { tool: 'hex-to-text', input: '%48%69', code: 'BYTES_INVALID_DIGIT' },
  // hash-generator
  { tool: 'hash-generator', input: 'abc', contains: ['ba7816bf8f01cfea'] },
  // case-converter
  {
    tool: 'case-converter',
    input: 'user.email',
    options: { mode: 'snake' },
    output: 'user.email',
  },
  { tool: 'case-converter', input: "it's", options: { mode: 'snake' }, output: "it's" },
  {
    tool: 'case-converter',
    input: 'iOS SHA256',
    quoted: false,
    options: { mode: 'snake' },
    output: 'i_os_sha_256',
  },
  {
    tool: 'case-converter',
    input: 'HTTPServer',
    options: { mode: 'title' },
    output: 'Httpserver',
  },
  // word-counter
  { tool: 'word-counter', input: 'browser-local', contains: ['Words: 2'] },
  // cron-expression-parser
  {
    tool: 'cron-expression-parser',
    input: '0 0 30 2 *',
    quoted: false,
    code: 'CRON_IMPOSSIBLE_SCHEDULE',
  },
  { tool: 'cron-expression-parser', input: '@reboot', code: 'CRON_UNSUPPORTED_DIALECT' },
  // unix-timestamp-converter
  {
    tool: 'unix-timestamp-converter',
    input: '2023',
    contains: ['Unix seconds: 2023'],
  },
  // yaml-to-json
  { tool: 'yaml-to-json', input: '012', quoted: false, contains: ['12'] },
  {
    tool: 'yaml-to-json',
    input: 'note: see: below',
    quoted: false,
    code: 'YAML_SYNTAX_ERROR',
  },
  {
    tool: 'yaml-to-json',
    input: 'a: 1\na: 2',
    quoted: false,
    contains: ['"a": 2'],
    code: 'YAML_DUPLICATE_KEY',
  },
  // json-schema-validator: the input is a schema and data pair, so the page shows only parts of it.
  {
    tool: 'json-schema-validator',
    input: JSON.stringify({ left: '{"minLenght": 3}', right: '"a"' }),
    quoted: false,
    contains: ['Valid: '],
    code: 'SCHEMA_KEYWORD_UNKNOWN',
    message: 'Did you mean "minLength"?',
  },
  {
    tool: 'json-schema-validator',
    input: JSON.stringify({ left: '{"minimum": 5}', right: '"abc"' }),
    quoted: false,
    contains: ['Valid: '],
  },
  {
    tool: 'json-schema-validator',
    input: JSON.stringify({ left: '{"properties": {"email": {"required": true}}}', right: '{}' }),
    quoted: false,
    code: 'SCHEMA_INVALID',
    message: '"required" must be a list of property names',
  },
  {
    tool: 'json-schema-validator',
    input: JSON.stringify({ left: '{"$ref": "address.json"}', right: '1' }),
    quoted: false,
    code: 'SCHEMA_REF_UNRESOLVED',
    message: 'other files are not downloaded',
  },
  {
    tool: 'json-schema-validator',
    input: JSON.stringify({ left: '{"items": [{}]}', right: '[1]' }),
    quoted: false,
    code: 'SCHEMA_INVALID',
    message: 'In 2020-12, "items" takes one schema.',
  },
  {
    tool: 'json-schema-validator',
    input: JSON.stringify({ left: '{"pattern": "[0-9]{4}"}', right: '"abc12345"' }),
    quoted: false,
    contains: ['Valid: '],
  },
  {
    tool: 'json-schema-validator',
    input: JSON.stringify({ left: '{"pattern": "^[0-9]{4}$"}', right: '"abc12345"' }),
    quoted: false,
    contains: ['Not valid: 1 error.'],
  },
  {
    tool: 'json-schema-validator',
    input: JSON.stringify({ left: '{"format": "idn-hostname"}', right: '"-"' }),
    quoted: false,
    contains: ['Valid: '],
    code: 'SCHEMA_FORMAT_UNKNOWN',
  },
  {
    tool: 'json-schema-validator',
    input: JSON.stringify({
      left: '{"$defs": {"a": {"$id": "address.json", "type": "string"}}, "$ref": "address.json"}',
      right: '1',
    }),
    quoted: false,
    contains: ['Expected string'],
  },
  {
    tool: 'json-schema-validator',
    input: JSON.stringify({
      left: '{"allOf": [{"properties": {"a": {}}}], "unevaluatedProperties": false}',
      right: '{"a": 1, "b": 2}',
    }),
    quoted: false,
    contains: ['Property "b" is not allowed here'],
  },
];
