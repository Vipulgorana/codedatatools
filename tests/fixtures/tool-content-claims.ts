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

const SHIPMENTS = JSON.stringify({
  warehouse: 'Rotterdam',
  'street name': 'Kade',
  shipments: [
    { id: 'S-311', weight: 12.5, status: 'sent' },
    { id: 'S-312', weight: 48, status: 'waiting', note: 'Fragile' },
    { id: 'S-313', weight: 30.2, status: 'waiting' },
  ],
});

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
    message: 'JSON does not know this escape',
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
    output: '{"a":1}\n{"a":2}',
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
    message: 'Item 0 of the list is not an object but number.',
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
  // css-minifier
  {
    tool: 'css-minifier',
    input: '.menu { & .item { color: teal; } }',
    quoted: false,
    output: '.menu{& .item{color:teal;}}',
  },
  {
    tool: 'css-minifier',
    input: '@container sidebar (min-width: 20em) { a { b: c } }',
    quoted: false,
    output: '@container sidebar (min-width:20em){a{b:c}}',
  },
  {
    tool: 'css-minifier',
    input: 'a { width: calc(100% - 10px); height: abs(1px - 2px); }',
    quoted: false,
    output: 'a{width:calc(100% - 10px);height:abs(1px - 2px);}',
  },
  {
    tool: 'css-minifier',
    input: '@media print { .ad { } } @layer base { }',
    options: { restructure: true },
    quoted: false,
    output: '@layer base{}',
  },
  {
    tool: 'css-minifier',
    input: '@media print {\n  .sidebar { display: none;\n}',
    code: 'CSS_UNCLOSED_BRACE',
    message: 'This { is never closed.',
    line: 1,
  },
  // uuid-generator
  {
    tool: 'uuid-generator',
    input: 'count=0',
    quoted: false,
    code: 'UUID_INVALID_COUNT',
    message: 'Enter a number of UUIDs from 1 to 1000.',
  },
  // json-formatter
  {
    tool: 'json-formatter',
    input: '{"size": "5" wide"}',
    code: 'JSON_MISSING_COMMA',
    message: 'Expected a comma or a closing bracket.',
  },
  { tool: 'json-formatter', input: '{"size": "5\\" wide"}', contains: ['5\\" wide'] },
  {
    tool: 'json-formatter',
    input: '<!doctype html>',
    quoted: false,
    code: 'JSON_UNEXPECTED_CHARACTER',
    message: 'Expected a value.',
  },
  {
    tool: 'json-formatter',
    input: "{'a': 1}",
    quoted: false,
    code: 'JSON_EXPECTED_KEY',
    message: 'Expected a key in double quotes.',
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
    message: 'This number is followed by a character that does not belong to it.',
  },
  { tool: 'json-validator', input: '{"zip": "01234"}', contains: ['Valid JSON'] },
  {
    tool: 'json-validator',
    input: '{"due": 2024-01-05}',
    code: 'JSON_MISSING_COMMA',
    message: 'Expected a comma or a closing bracket.',
  },
  { tool: 'json-validator', input: '[1e400]', quoted: false, contains: ['Valid JSON'] },
  {
    tool: 'json-validator',
    input: '{"a": "x\ty"}',
    quoted: false,
    code: 'JSON_CONTROL_CHARACTER_IN_STRING',
    message: 'A string cannot contain a real line break, tab or other control character.',
  },
  {
    tool: 'json-validator',
    input: '{"a": [1',
    quoted: false,
    code: 'JSON_UNEXPECTED_END',
    message: 'The text ends before the JSON is complete.',
  },
  // json-viewer
  {
    tool: 'json-viewer',
    input: '{"a":1}\n{"a":2}',
    quoted: false,
    contains: ['$[1].a'],
  },
  // json-repair
  {
    tool: 'json-repair',
    input: "{'status': 'can't connect'}",
    code: 'REPAIR_AMBIGUOUS_SYNTAX',
    message: 'A comma may be missing here',
  },
  {
    tool: 'json-repair',
    input: "{'status': \"can't connect\"}",
    contains: ['"status": "can\'t connect"'],
  },
  ...['callback({"id":1})', 'const x = {"id":1}'].map((input) => ({
    tool: 'json-repair',
    input,
    contains: ['"id": 1'],
  })),
  {
    tool: 'json-repair',
    input: '{"id":1}\n{"id":2}',
    quoted: false,
    code: 'JSON_TRAILING_CONTENT',
  },
  { tool: 'json-repair', input: '{"dir": "C:\\data"}', contains: ['C:\\\\data'] },
  { tool: 'json-repair', input: '{"dir": "C:\\new"}', quoted: false, contains: ['C:\\new'] },
  ...['NaN', 'Infinity', 'undefined', '0x10', '007'].map((v) => ({
    tool: 'json-repair',
    input: `{"a": ${v}}`,
    quoted: false,
    code: 'REPAIR_UNSUPPORTED_CONSTRUCT',
  })),
  { tool: 'json-repair', input: '{"a": }', quoted: false, code: 'REPAIR_AMBIGUOUS_SYNTAX' },
  { tool: 'json-repair', input: '{"a": .5}', quoted: false, contains: ['0.5'] },
  { tool: 'json-repair', input: '{"a": [1', quoted: false, contains: ['1\n  ]\n}'] },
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
    message: 'The text ends before the JSON is complete.',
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
    output: '<p><b>Bold</b> <i>Italic</i></p>',
    quoted: false,
  },
  {
    tool: 'xml-minifier',
    input: '<p><b>Bold</b>\n<i>Italic</i></p>',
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
    contains: ['"@id": "1",\n    "id": "2"'],
    code: 'XML_JSON_KEY_RENAMED',
  },
  {
    tool: 'xml-to-json',
    input: '<p>Hello <b>big</b> world</p>',
    contains: ['"#text": "Hello  world"'],
    code: 'XML_JSON_LOSSY_CONVERSION',
  },
  // xml-viewer
  {
    tool: 'xml-viewer',
    input: '<!DOCTYPE a><a/>',
    quoted: false,
    code: 'XML_DTD_UNSUPPORTED',
    message: 'This tool does not read DOCTYPE declarations',
  },
  {
    tool: 'xml-viewer',
    input: '<?xml-stylesheet href="a.xsl"?><a>R &amp; D</a>',
    quoted: false,
    contains: ['?xml-stylesheet: href="a.xsl"', 'a: R & D'],
  },
  // sql-formatter
  { tool: 'sql-formatter', input: 'selec * form t', output: 'selec * form t', quoted: false },
  {
    tool: 'sql-formatter',
    input:
      'select case when a = 1 and b = 2 then 3 end from t where c between 1 and 2 and (d or e)',
    quoted: false,
    output:
      'SELECT CASE WHEN a = 1\nAND b = 2 THEN 3 END\nFROM t\nWHERE c BETWEEN 1 AND 2\nAND (d\n  OR e)',
  },
  {
    tool: 'sql-formatter',
    input: "select 'it\\'s'",
    quoted: false,
    code: 'SQL_UNTERMINATED_STRING',
    message: 'This string has no closing quote.',
  },
  {
    tool: 'sql-formatter',
    input:
      'select top (10) o.id, o.[Order Date] from dbo.Orders o with (nolock) where o.total>@min\ngo',
    options: { dialect: 'tsql' },
    output:
      'SELECT TOP (10) o.id, o.[Order Date]\nFROM dbo.Orders o WITH (nolock)\nWHERE o.total > @min\nGO',
  },
  {
    tool: 'sql-formatter',
    input: 'set nocount on if @a = 1 begin print 1 end if @a = 2 print 2',
    options: { dialect: 'tsql' },
    quoted: false,
    output: 'SET nocount ON\nIF @a = 1\nBEGIN\n  PRINT 1\nEND\nIF @a = 2\nPRINT 2',
  },
  {
    tool: 'sql-formatter',
    input: 'select 1\ngo\nselect 2',
    quoted: false,
    output: 'SELECT 1 go\nSELECT 2',
  },
  // sql-minifier
  {
    tool: 'sql-minifier',
    input: 'select 1\ngo\nselect 2',
    options: { dialect: 'tsql' },
    output: 'select 1\ngo\nselect 2',
    quoted: false,
  },
  {
    tool: 'sql-minifier',
    input: 'select 1\ngo\nselect 2',
    output: 'select 1 go select 2',
    quoted: false,
    contains: ['select 1 go select 2'],
  },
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
    output: 'select 1 - -x from t',
    quoted: false,
  },
  // css-formatter
  { tool: 'css-formatter', input: 'a{colr red}', quoted: false, contains: ['colr red'] },
  { tool: 'css-formatter', input: 'a{color:red;;}', quoted: false, contains: ['\n  ;\n'] },
  // html-formatter
  {
    tool: 'html-formatter',
    input: '<div><p>one<p>two</div>',
    contains: ['<div>\n  <p>one\n  <p>two\n</div>'],
  },
  {
    tool: 'html-formatter',
    input: '<p>a<div>b</div></p>',
    quoted: false,
    code: 'HTML_UNEXPECTED_CLOSING_TAG',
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
  { tool: 'hex-to-text', input: '48656c6c6f', output: 'Hello' },
  { tool: 'hex-to-text', input: '%48%69', code: 'BYTES_INVALID_DIGIT' },
  // hash-generator
  { tool: 'hash-generator', input: 'abc', contains: ['ba7816bf8f01cfea'] },
  // case-converter
  {
    tool: 'case-converter',
    input: 'user.email',
    options: { mode: 'snake' },
    output: 'user_email',
  },
  { tool: 'case-converter', input: "it's", options: { mode: 'snake' }, output: 'its' },
  { tool: 'case-converter', input: '2nd try', options: { mode: 'snake' }, output: '2_nd_try' },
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
  { tool: 'word-counter', input: 'well-lit', contains: ['Words: 2'] },
  // cron-expression-parser
  {
    tool: 'cron-expression-parser',
    input: '0 0 30 2 *',
    quoted: false,
    code: 'CRON_IMPOSSIBLE_SCHEDULE',
  },
  {
    tool: 'cron-expression-parser',
    input: '0 0 */2 * 1',
    quoted: false,
    contains: ['if it is Mon'],
  },
  { tool: 'cron-expression-parser', input: '@reboot', code: 'CRON_UNSUPPORTED_DIALECT' },
  // unix-timestamp-converter
  {
    tool: 'unix-timestamp-converter',
    input: '2023',
    contains: ['Unix seconds: 2023'],
  },
  {
    tool: 'unix-timestamp-converter',
    input: '2026-03-08',
    options: { day: 'start', timeZone: 'America/New_York' },
    contains: ['Unix seconds: 1772946000', 'ISO 8601 (UTC): 2026-03-08T05:00:00.000Z'],
  },
  {
    tool: 'unix-timestamp-converter',
    input: '2026-03-08',
    options: { day: 'end', timeZone: 'America/New_York' },
    contains: ['Unix seconds: 1773028799'],
  },
  // subnet-calculator
  {
    tool: 'subnet-calculator',
    input: '172.16.40.9/21',
    quoted: false,
    contains: ['Network: 172.16.40.0/21', 'Broadcast: 172.16.47.255'],
  },
  { tool: 'subnet-calculator', input: '192.168.01.1/24', code: 'SUBNET_INVALID_ADDRESS' },
  {
    tool: 'subnet-calculator',
    input: '10.0.0.0 0.0.0.255',
    quoted: false,
    code: 'SUBNET_INVALID_MASK',
  },
  { tool: 'subnet-calculator', input: '100.64.0.0/10', contains: ['Type: Shared by carriers'] },
  ...(
    [
      [30, '255.255.255.252', '2'],
      [29, '255.255.255.248', '6'],
      [28, '255.255.255.240', '14'],
      [27, '255.255.255.224', '30'],
      [26, '255.255.255.192', '62'],
      [25, '255.255.255.128', '126'],
      [24, '255.255.255.0', '254'],
      [20, '255.255.240.0', '4,094'],
      [16, '255.255.0.0', '65,534'],
    ] as const
  ).map(([prefix, mask, count]) => ({
    tool: 'subnet-calculator',
    input: `10.0.0.0/${prefix}`,
    quoted: false,
    contains: [`Subnet mask: ${mask}`, `Usable count: ${count}`],
  })),
  // lorem-ipsum-generator
  {
    tool: 'lorem-ipsum-generator',
    input: 'unit=paragraphs count=500',
    quoted: false,
    code: 'LOREM_INVALID_COUNT',
  },
  {
    tool: 'lorem-ipsum-generator',
    input: 'unit=words count=5',
    quoted: false,
    output: 'Lorem ipsum dolor sit amet',
  },
  // number-base-converter
  {
    tool: 'number-base-converter',
    input: '0x1F4',
    quoted: false,
    contains: ['Decimal: 500'],
  },
  {
    tool: 'number-base-converter',
    input: '0xFFFFFFFFFFFFFFFF',
    contains: ['18446744073709551615'],
  },
  { tool: 'number-base-converter', input: 'DEAD BEEF', contains: ['Decimal: 3735928559'] },
  { tool: 'number-base-converter', input: '1_000_000', contains: ['Decimal: 1000000'] },
  { tool: 'number-base-converter', input: '1,234,567', contains: ['Decimal: 1234567'] },
  { tool: 'number-base-converter', input: '1010', contains: ['Decimal: 1010'] },
  { tool: 'number-base-converter', input: '0b1010', contains: ['Decimal: 10\n'] },
  { tool: 'number-base-converter', input: '0755', contains: ['Decimal: 755'] },
  { tool: 'number-base-converter', input: '0o755', contains: ['Decimal: 493'] },
  { tool: 'number-base-converter', input: '1e5', contains: ['Decimal: 485'] },
  {
    tool: 'number-base-converter',
    input: 'FF',
    options: { bits: '8' },
    contains: ['Decimal: 255', '8-bit signed: -1'],
  },
  {
    tool: 'number-base-converter',
    input: '-1',
    options: { bits: '8' },
    contains: ['11111111', '8-bit unsigned: 255'],
  },
  // yaml-formatter
  {
    tool: 'yaml-formatter',
    input: '[80, 443 # HTTPS\n]',
    quoted: false,
    output: '- 80\n- 443 # HTTPS\n',
  },
  {
    tool: 'yaml-formatter',
    input: 'path: {{ app_dir }}',
    quoted: false,
    code: 'YAML_UNQUOTED_TEMPLATE',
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
  // markdown-viewer
  { tool: 'markdown-viewer', input: '#Title', output: '<p>#Title</p>\n', quoted: false },
  { tool: 'markdown-viewer', input: '# Title', output: '<h1>Title</h1>\n', quoted: false },
  {
    tool: 'markdown-viewer',
    input: '[a](javascript:b) <button onclick="c">d</button>',
    quoted: false,
    output: '<p>a &lt;button onclick=&quot;c&quot;&gt;d&lt;/button&gt;</p>\n',
  },
  {
    tool: 'markdown-viewer',
    input: '---\ntitle: x\n---\n',
    quoted: false,
    output: '<hr />\n<h2>title: x</h2>\n',
  },
  {
    tool: 'markdown-viewer',
    input: '| a |\n| - |\n| x \\| y |',
    quoted: false,
    contains: ['<td>x | y</td>'],
  },
  {
    tool: 'markdown-viewer',
    input: '[a](docs/setup.md)',
    quoted: false,
    output: '<p><a href="docs/setup.md">a</a></p>\n',
  },
  {
    tool: 'markdown-viewer',
    input: '<!-- c -->\n\nH<sub>2</sub>O<br>x',
    quoted: false,
    output: '<p>H<sub>2</sub>O<br />x</p>\n',
  },
  {
    tool: 'markdown-viewer',
    input: '> '.repeat(60) + 'deep',
    quoted: false,
    code: 'MARKDOWN_NESTING_LIMIT',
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
  // remove-duplicate-lines
  {
    tool: 'remove-duplicate-lines',
    input: 'item 10\nitem 2',
    options: { sort: 'asc' },
    quoted: false,
    output: 'item 2\nitem 10',
  },
  {
    tool: 'remove-duplicate-lines',
    input: 'Blue\nblue',
    options: { ignoreCase: true },
    quoted: false,
    output: 'Blue',
  },
  // json-schema-generator
  {
    tool: 'json-schema-generator',
    input: '[{"status":"open"},{"status":4}]',
    quoted: false,
    contains: ['["string", "integer"]'],
    code: 'SCHEMA_GEN_MIXED_TYPES',
  },
  { tool: 'json-schema-generator', input: '{} {}', quoted: false, code: 'JSON_TRAILING_CONTENT' },
  // color-converter
  { tool: 'color-converter', input: 'rgb(0 0 0 0.5)', code: 'COLOR_INVALID_VALUE' },
  { tool: 'color-converter', input: 'rgb(0 0 0 / 0.5)', contains: ['HEX: #00000080'] },
  { tool: 'color-converter', input: 'var(--brand)', code: 'COLOR_UNSUPPORTED' },
  { tool: 'color-converter', input: 'teal', contains: ['HEX: #008080'] },
  {
    tool: 'color-converter',
    input: '#0f766e80',
    contains: ['RGB: rgba(15, 118, 110, 0.5)'],
  },
  // svg-to-png
  { tool: 'svg-to-png', input: '<html/>', quoted: false, code: 'SVG_NOT_FOUND' },
  {
    tool: 'svg-to-png',
    input: '<svg><defs><path/></defs></svg>',
    quoted: false,
    code: 'SVG_NOTHING_DRAWN',
  },
  { tool: 'svg-to-png', input: '<svg><path/></svg>', quoted: false, code: 'SVG_NO_SIZE' },
  // svg-viewer
  { tool: 'svg-viewer', input: '<button><svg/></button>', quoted: false, code: 'SVG_NOT_FOUND' },
  {
    tool: 'svg-viewer',
    input: '<svg fill={color}/>',
    quoted: false,
    code: 'XML_INVALID_ATTRIBUTE',
  },
  {
    tool: 'svg-viewer',
    input: '<svg xmlns="http://www.w3.org/2000/svg"><text>&nbsp;</text></svg>',
    quoted: false,
    code: 'XML_UNKNOWN_ENTITY',
  },
  {
    tool: 'svg-viewer',
    input: '<svg viewBox="0 0 1 1"><path/></svg>',
    quoted: false,
    output: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path/></svg>',
    code: 'SVG_NAMESPACE_ADDED',
  },
  // yaml-validator
  ...(
    [
      ['no', 'YAML_11_BOOLEAN', 'false'],
      ['0644', 'YAML_11_NUMBER', '420'],
      ['22:22', 'YAML_11_NUMBER', '1342'],
      ['1_000', 'YAML_11_NUMBER', '1000'],
      ['3.10', 'YAML_DROPPED_ZERO', '3.1'],
    ] as const
  ).map(([input, code, message]) => ({ tool: 'yaml-validator', input, code, message })),
  { tool: 'yaml-validator', input: 'port:8080', code: 'YAML_ONLY_TEXT' },
  {
    tool: 'yaml-validator',
    input: 'a: 1\nport:8080\nb: 2',
    quoted: false,
    code: 'YAML_SYNTAX_ERROR',
    message: 'Expected a key with a colon and a space after it',
  },
  {
    tool: 'yaml-validator',
    input: 'schedule: "*/5 * * * *"',
    contains: ['The YAML syntax is valid.'],
  },
  { tool: 'yaml-validator', input: 'a: b\n  - item', quoted: false, code: 'YAML_BAD_INDENT' },
  { tool: 'yaml-validator', input: 'a: {b: 1\n}', quoted: false, contains: ['valid'] },
  // csv-to-excel
  {
    tool: 'csv-to-excel',
    input: 'a,b,c,d\n1250,-3.5,0.75,2025-11-03',
    quoted: false,
    contains: ['a: number', 'b: number', 'c: number', 'd: date'],
  },
  {
    tool: 'csv-to-excel',
    input: 'a,b,c,d\n02139,+49301234567,1E5,03/11/2025',
    quoted: false,
    contains: ['a: text', 'b: text', 'c: text', 'd: text'],
  },
  // excel-to-csv
  { tool: 'excel-to-csv', input: ' \t ', quoted: false, output: '" "," "\n' },
  // curl-converter
  {
    tool: 'curl-converter',
    input: 'curl -k https://localhost',
    quoted: false,
    code: 'CURL_OPTION_IGNORED',
  },
  {
    tool: 'curl-converter',
    input: 'curl -v https://example.com -d "a=$NAME"',
    quoted: false,
    contains: ['a=$NAME'],
  },
  // jsonpath-tester
  ...(
    [
      ['$.warehouse', ['Rotterdam']],
      ["$['street name']", ['Kade']],
      ['$.shipments[0:2]', ['S-311', 'S-312']],
      ['$.shipments[*].id', ['S-313']],
      ["$.shipments[?@.status == 'sent']", ['S-311']],
      ['$.shipments[?@.weight > 20 && @.weight < 40]', ['S-313']],
      ['$.shipments[?@.note]', ['S-312']],
      ["$.shipments[?search(@.id, '31[12]')]", ['S-311', 'S-312']],
      ['$.shipments[-1]', ['S-313']],
    ] as const
  ).map(([path, contains]) => ({
    tool: 'jsonpath-tester',
    input: `${path}\n${SHIPMENTS}`,
    quoted: false,
    contains,
  })),
  // chmod-calculator
  { tool: 'chmod-calculator', input: 'rwSr--r--', contains: ['Number: 4644'] },
  { tool: 'chmod-calculator', input: 'rwxrwxrwt', contains: ['Number: 1777'] },
  { tool: 'chmod-calculator', input: 'rw-rw-r--', contains: ['Number: 664'] },
  { tool: 'chmod-calculator', input: 'u=rwx,go=rx', contains: ['Number: 755'] },
  // json-to-csharp, json-to-java, json-to-go, json-to-python, json-to-dart, json-to-kotlin
  {
    tool: 'json-to-csharp',
    input: '{"n":123456789012345678901234567890}',
    quoted: false,
    contains: ['JsonElement N'],
  },
  {
    tool: 'json-to-java',
    input: '{"eMail":"a","n":3000000000}',
    quoted: false,
    contains: ['long n'],
  },
  {
    tool: 'json-to-go',
    input: '{"api_url":"x","n":123456789012345678901234567890}',
    quoted: false,
    contains: ['APIURL', '*big.Int'],
  },
  {
    tool: 'json-to-python',
    input: '{"due":"2025-09-01T00:00:00Z"}',
    quoted: false,
    contains: ['due: datetime'],
  },
  {
    tool: 'json-to-dart',
    input: '{"at":"2025-09-01T00:00:00Z"}',
    quoted: false,
    contains: ['DateTime.parse', 'toIso8601String'],
  },
  {
    tool: 'json-to-kotlin',
    input: '{"object":1,"at":"2025-09-01T00:00:00Z"}',
    quoted: false,
    contains: ['@SerialName("object")', 'at: String'],
  },
  // toml-to-json
  { tool: 'toml-to-json', input: 'name = tidewatch', code: 'TOML_VALUE' },
  { tool: 'toml-to-json', input: "a = 'C:\\Users\\kim'", quoted: false, contains: ['C:\\\\Users'] },
  { tool: 'toml-to-json', input: 'a = "C:\\Users"', quoted: false, code: 'TOML_STRING' },
  { tool: 'toml-to-json', input: 'a.b = 1\nc = 0xff', quoted: false, contains: ['"b": 1', '255'] },
  { tool: 'toml-to-json', input: 'a = inf', quoted: false, code: 'TOML_NOT_IN_JSON' },
  // json-to-toml
  {
    tool: 'json-to-toml',
    input: '{"a":[1,{"x":2}],"b":{}}',
    quoted: false,
    contains: ['a = [1, { x = 2 }]', '[b]'],
  },
  { tool: 'json-to-toml', input: '[{"a":1}]', quoted: false, code: 'TOML_NEEDS_OBJECT' },
  // jwt-encoder
  {
    tool: 'jwt-encoder',
    input: '{"exp":1767229200000}',
    quoted: false,
    code: 'JWT_TIME_NOT_SECONDS',
  },
  // bcrypt-generator
  { tool: 'bcrypt-generator', input: '$2b$10$', quoted: false, code: 'BCRYPT_NO_SALT' },
  // px-to-rem: the table of common sizes
  ...(
    [
      ['12px', '0.75rem'],
      ['14px', '0.875rem'],
      ['18px', '1.125rem'],
      ['20px', '1.25rem'],
      ['30px', '1.875rem'],
      ['36px', '2.25rem'],
    ] as const
  ).map(([input, rem]) => ({
    tool: 'px-to-rem',
    input,
    quoted: false,
    contains: [`Rem: ${rem}`],
  })),
  // invisible-character: the table of what forms cut off
  { tool: 'invisible-character', input: '\u3164', quoted: false, contains: ['Hangul filler'] },
  { tool: 'invisible-character', input: '\u00a0', quoted: false, code: 'BLANK_TRIMMED' },
  // invisible-character-detector
  { tool: 'invisible-character-detector', input: '\ufeffid', quoted: false, output: 'id' },
  { tool: 'invisible-character-detector', input: 'a\tb\n', quoted: false, code: 'HIDDEN_NONE' },
  {
    tool: 'discord-timestamp',
    input: '2026-01-16 20:00 Europe/Berlin',
    quoted: false,
    contains: ['<t:1768590000:F>'],
  },
  { tool: 'morse-code-translator', input: '... --- ...', quoted: false, contains: ['SOS'] },
  { tool: 'roman-numeral-converter', input: '1994', quoted: false, contains: ['MCMXCIV'] },
  { tool: 'roman-numeral-converter', input: '4000', quoted: false, code: 'ROMAN_OUT_OF_RANGE' },
  { tool: 'data-size-converter', input: '1 TB', quoted: false, contains: ['931.322574'] },
  {
    tool: 'color-contrast-checker',
    input: '#777777 on #ffffff',
    quoted: false,
    contains: ['4.47', '#767676'],
  },
  { tool: 'ascii-table', input: '0x41', quoted: false, contains: ['Capital letter A'] },
  { tool: 'http-status-codes', input: '502', quoted: false, contains: ['Bad Gateway'] },
  {
    tool: 'css-gradient-generator',
    input: 'linear 90 #0f766e #facc15',
    quoted: false,
    contains: ['linear-gradient(90deg, #0f766e 0%, #facc15 100%)'],
  },
  { tool: 'csv-to-sql', input: 'zip\n02139', quoted: false, contains: ["('02139')"] },
  { tool: 'csv-to-markdown', input: 'a|b\n1|2', quoted: false, contains: ['|   1 |   2 |'] },
  { tool: 'json-to-excel', input: '[{"id":"00712"}]', quoted: false, contains: ['id: text'] },
  {
    tool: 'html-to-markdown',
    input: '<h2>Hi</h2><script>x()</script>',
    quoted: false,
    contains: ['## Hi'],
  },
  {
    tool: 'chart-maker',
    input: 'a,b\nx,"$1,250.00"\ny,(300)\nz,45%',
    quoted: false,
    contains: ['x\t1,250', 'y\t−300', 'z\t45'],
  },
  {
    tool: 'chart-maker',
    input: 'a;b\nx;12,5\ny;1.250\nz;n/a',
    quoted: false,
    contains: ['x\t12.5', 'y\t1,250', 'z\t'],
  },
  {
    tool: 'word-cloud-generator',
    input: 'Berlin berlin BERLIN and rain',
    quoted: false,
    contains: ['3', 'rain\t1'],
  },
];
