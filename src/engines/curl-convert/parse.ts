/** Reads a curl command as a shell would, and works out the request that curl would send. */

export class CurlError extends Error {
  constructor(
    readonly code: 'CURL_NOT_A_COMMAND' | 'CURL_UNCLOSED_QUOTE' | 'CURL_NO_URL' | 'CURL_NO_VALUE',
    message: string,
    readonly offset: number,
  ) {
    super(message);
  }
}

interface Word {
  text: string;
  offset: number;
}

const ANSI: Record<string, string> = { n: '\n', r: '\r', t: '\t', '0': '\0', a: '\x07', b: '\b' };

/** Bash and zsh quoting: '…', "…", $'…', backslashes and line continuations. */
function bashWords(input: string): Word[] {
  const words: Word[] = [];
  let word: Word | null = null;
  const add = (text: string, offset: number) => {
    word ??= { text: '', offset };
    word.text += text;
  };
  for (let i = 0; i < input.length;) {
    const start = i;
    const ch = input.charAt(i++);
    if (ch === "'" || (ch === '$' && input.charAt(i) === "'")) {
      const ansi = ch === '$';
      if (ansi) i++;
      let text = '';
      for (;;) {
        if (i >= input.length)
          throw new CurlError('CURL_UNCLOSED_QUOTE', 'This quote is never closed.', start);
        const c = input.charAt(i++);
        if (c === "'") break;
        if (!ansi || c !== '\\') {
          text += c;
          continue;
        }
        const code = /^(?:u([\da-fA-F]{1,4})|U([\da-fA-F]{1,8})|x([\da-fA-F]{1,2}))/.exec(
          input.slice(i, i + 9),
        );
        if (code) {
          text += String.fromCodePoint(Number.parseInt(code[1] ?? code[2] ?? code[3] ?? '0', 16));
          i += code[0].length;
        } else {
          const next = input.charAt(i++);
          text += ANSI[next] ?? next;
        }
      }
      add(text, start);
    } else if (ch === '"') {
      let text = '';
      for (;;) {
        if (i >= input.length)
          throw new CurlError('CURL_UNCLOSED_QUOTE', 'This quote is never closed.', start);
        const c = input.charAt(i++);
        if (c === '"') break;
        if (c === '\\' && /["\\$`\n]/.test(input.charAt(i))) {
          const next = input.charAt(i++);
          if (next !== '\n') text += next;
        } else text += c;
      }
      add(text, start);
    } else if ((ch === '\\' || ch === '`') && /^[ \t]*\r?\n/.test(input.slice(i, i + 80))) {
      // Also the backtick with which PowerShell continues a line.
      i = input.indexOf('\n', i) + 1;
    } else if (ch === '\\') add(input.charAt(i++), start);
    else if (/\s/.test(ch)) {
      if (word) words.push(word);
      word = null;
    } else if ((ch === '|' || ch === ';' || ch === '&') && word === null) {
      break; // Another command starts here.
    } else if (ch === ';' || ch === '|') break;
    else add(ch, start);
  }
  if (word) words.push(word);
  return words;
}

/** "Copy as cURL (cmd)" in Chrome and Edge: a caret escapes the next character. */
function cmdWords(input: string): Word[] {
  const text = input.replace(/\^\r?\n/g, ' ').replace(/\^([^])/g, '$1');
  const words: Word[] = [];
  for (const m of text.matchAll(/(?:"(?:\\.|""|[^"\\])*"|[^\s"])+/g))
    words.push({
      text: m[0].replace(/"((?:\\.|""|[^"\\])*)"/g, (_, inner: string) =>
        inner.replace(/\\(["\\])|"(")/g, (_all, a?: string, b?: string) => a ?? b ?? ''),
      ),
      offset: 0,
    });
  return words;
}

export interface FormPart {
  name: string;
  value: string;
  /** `value` is the path of a file to upload. */
  isFile: boolean;
  type?: string;
  filename?: string;
}

export interface CurlRequest {
  url: string;
  method: string;
  headers: { name: string; value: string }[];
  body:
    | { kind: 'text'; text: string }
    | { kind: 'file'; path: string }
    | { kind: 'form'; parts: FormPart[] }
    | null;
  auth: { user: string; password: string } | null;
  /** -k: accept any certificate. */
  insecure: boolean;
  /** -L: follow redirects. */
  follow: boolean;
  /** -m, in seconds. */
  timeout: number | null;
  output: string | null;
}

/** Long names of short options. */
const SHORT: Record<string, string> = {
  X: 'request',
  H: 'header',
  d: 'data',
  F: 'form',
  u: 'user',
  b: 'cookie',
  A: 'user-agent',
  e: 'referer',
  G: 'get',
  I: 'head',
  L: 'location',
  k: 'insecure',
  m: 'max-time',
  o: 'output',
  O: 'remote-name',
  T: 'upload-file',
  s: 'silent',
  S: 'show-error',
  v: 'verbose',
  i: 'include',
  f: 'fail',
  N: 'no-buffer',
  x: 'proxy',
  c: 'cookie-jar',
  w: 'write-out',
  E: 'cert',
  K: 'config',
  D: 'dump-header',
  r: 'range',
  C: 'continue-at',
  U: 'proxy-user',
  y: 'speed-time',
  Y: 'speed-limit',
  z: 'time-cond',
  Q: 'quote',
  P: 'ftp-port',
  t: 'telnet-option',
  '#': 'progress-bar',
  '0': 'http1.0',
  '4': 'ipv4',
  '6': 'ipv6',
};

/** Options that say how curl shows or fetches things, and change nothing in the request. */
const HARMLESS = new Set([
  'silent',
  'show-error',
  'verbose',
  'include',
  'fail',
  'fail-with-body',
  'no-buffer',
  'progress-bar',
  'compressed',
  'globoff',
  'http1.0',
  'http1.1',
  'http2',
  'http3',
  'ipv4',
  'ipv6',
  'no-progress-meter',
  'write-out',
  'location-trusted',
  'path-as-is',
  'tlsv1.2',
  'tlsv1.3',
]);
const WITH_VALUE = new Set([
  'request',
  'url',
  'header',
  'data',
  'data-raw',
  'data-binary',
  'data-ascii',
  'data-urlencode',
  'url-query',
  'json',
  'form',
  'form-string',
  'user',
  'cookie',
  'user-agent',
  'referer',
  'max-time',
  'output',
  'upload-file',
  'proxy',
  'cookie-jar',
  'write-out',
  'cert',
  'key',
  'cacert',
  'capath',
  'config',
  'dump-header',
  'range',
  'continue-at',
  'proxy-user',
  'connect-timeout',
  'retry',
  'retry-delay',
  'retry-max-time',
  'resolve',
  'limit-rate',
  'max-redirs',
  'oauth2-bearer',
  'interface',
  'ciphers',
  'cert-type',
  'key-type',
  'pass',
  'aws-sigv4',
  'unix-socket',
  'dns-servers',
  'trace',
  'trace-ascii',
  'stderr',
  'noproxy',
  'connect-to',
  'speed-time',
  'speed-limit',
  'time-cond',
  'quote',
  'ftp-port',
  'telnet-option',
]);

/** curl encodes everything but letters, digits and - . _ ~ and writes a space as +. */
export const urlEncode = (text: string) =>
  encodeURIComponent(text)
    .replace(/%20/g, '+')
    .replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

function formPart(value: string, isPlain: boolean): FormPart {
  const at = value.indexOf('=');
  const name = value.slice(0, Math.max(0, at));
  const content = value.slice(at + 1);
  if (isPlain || !/^[@<]/.test(content)) {
    const typed = isPlain ? null : /^([^]*);type=([^;]+)$/.exec(content);
    return typed
      ? { name, value: typed[1] ?? '', isFile: false, type: typed[2] ?? '' }
      : { name, value: content, isFile: false };
  }
  const [path = '', ...settings] = content.slice(1).split(';');
  const setting = (key: string) =>
    settings
      .find((s) => s.trim().startsWith(`${key}=`))
      ?.trim()
      .slice(key.length + 1)
      .replace(/^"|"$/g, '');
  const type = setting('type');
  const filename = setting('filename');
  return {
    name,
    value: path.replace(/^"|"$/g, ''),
    isFile: true,
    ...(type !== undefined && { type }),
    ...(filename !== undefined && { filename }),
  };
}

export interface ParsedCurl {
  request: CurlRequest;
  /** Options with an effect that the generated code does not have. */
  ignored: { option: string; offset: number }[];
  otherUrls: number;
}

export function parseCurl(input: string): ParsedCurl {
  const isCmd = /\^\r?\n|\s\^"/.test(input);
  const words = isCmd ? cmdWords(input) : bashWords(input);
  // A prompt or variables in front of the command do no harm.
  const first = words.findIndex((w) => /(?:^|[\\/])curl(?:\.exe)?$/i.test(w.text));
  if (first < 0 || first > 5)
    throw new CurlError(
      'CURL_NOT_A_COMMAND',
      'This does not start with curl. Paste the whole command, for example curl https://example.com.',
      0,
    );

  const urls: string[] = [];
  const headers: { name: string; value: string }[] = [];
  const data: ({ text: string } | { path: string })[] = [];
  const query: string[] = [];
  const parts: FormPart[] = [];
  const ignored: ParsedCurl['ignored'] = [];
  const flags = new Set<string>();
  const values = new Map<string, string>();

  const apply = (name: string, value: string, shown: Word) => {
    switch (name) {
      case 'url':
        urls.push(value);
        break;
      case 'header': {
        const at = value.search(/[:;]/);
        if (at > 0)
          headers.push({ name: value.slice(0, at).trim(), value: value.slice(at + 1).trim() });
        break;
      }
      case 'data':
      case 'data-ascii':
      case 'data-binary':
      case 'json':
        if (name === 'json') flags.add('json');
        data.push(value.startsWith('@') ? { path: value.slice(1) } : { text: value });
        break;
      case 'data-raw':
        data.push({ text: value });
        break;
      case 'data-urlencode':
      case 'url-query': {
        const at = value.indexOf('=');
        const text =
          at < 0
            ? urlEncode(value)
            : `${at > 0 ? `${value.slice(0, at)}=` : ''}${urlEncode(value.slice(at + 1))}`;
        if (name === 'url-query') query.push(text);
        else data.push({ text });
        break;
      }
      case 'form':
      case 'form-string':
        parts.push(formPart(value, name === 'form-string'));
        break;
      case 'request':
      case 'user':
      case 'cookie':
      case 'user-agent':
      case 'referer':
      case 'max-time':
      case 'output':
      case 'upload-file':
      case 'oauth2-bearer':
        values.set(name, value);
        break;
      default:
        if (!HARMLESS.has(name)) ignored.push({ option: shown.text, offset: shown.offset });
    }
  };
  const flag = (name: string, shown: Word) => {
    if (['get', 'head', 'location', 'insecure'].includes(name)) flags.add(name);
    else if (name === 'location-trusted') flags.add('location');
    else if (!HARMLESS.has(name) && name !== 'remote-name')
      ignored.push({ option: shown.text, offset: shown.offset });
  };

  for (let i = first + 1; i < words.length; i++) {
    const word = words[i];
    if (!word) break;
    const { text } = word;
    const next = (): string => {
      const value = words[++i];
      if (!value)
        throw new CurlError('CURL_NO_VALUE', `The option ${text} needs a value.`, word.offset);
      return value.text;
    };
    if (text.startsWith('--') && text.length > 2) {
      const name = text.slice(2);
      if (WITH_VALUE.has(name)) apply(name, next(), word);
      else flag(name, word);
    } else if (text.startsWith('-') && text.length > 1) {
      // Short options can share a dash, and a value can follow without a space: -sXPOST.
      for (let j = 1; j < text.length; j++) {
        const name = SHORT[text.charAt(j)] ?? text.charAt(j);
        if (!WITH_VALUE.has(name)) {
          flag(name, { text: `-${text.charAt(j)}`, offset: word.offset });
          continue;
        }
        const rest = text.slice(j + 1);
        apply(name, rest || next(), { text: `-${text.charAt(j)}`, offset: word.offset });
        break;
      }
    } else urls.push(text);
  }

  let url = urls[0];
  if (!url)
    throw new CurlError(
      'CURL_NO_URL',
      'The command has no address to call.',
      words[first]?.offset ?? 0,
    );
  if (!/^[a-z][a-z\d+.-]*:\/\//i.test(url)) url = `http://${url}`;

  const has = (name: string) => headers.some((h) => h.name.toLowerCase() === name);
  const set = (name: string, value: string | undefined) => {
    if (value !== undefined && !has(name.toLowerCase())) headers.push({ name, value });
  };

  const file = data.find((d) => 'path' in d);
  const separator = flags.has('json') ? '' : '&';
  const text = data.map((d) => ('text' in d ? d.text : '')).join(separator);
  let body: CurlRequest['body'] = null;
  if (values.has('upload-file')) body = { kind: 'file', path: values.get('upload-file') ?? '' };
  else if (parts.length > 0) body = { kind: 'form', parts };
  else if (data.length > 0 && !flags.has('get') && !flags.has('head'))
    body =
      file && 'path' in file && data.length === 1
        ? { kind: 'file', path: file.path }
        : { kind: 'text', text };
  if (file && 'path' in file && body?.kind !== 'file')
    ignored.push({ option: `@${file.path}`, offset: 0 });
  if (data.length > 0 && body === null && text) query.push(text);
  if (query.length > 0) {
    const [base = '', hash] = url.split('#');
    url = `${base}${base.includes('?') ? '&' : '?'}${query.join('&')}${hash === undefined ? '' : `#${hash}`}`;
  }

  if (flags.has('json')) {
    set('Content-Type', 'application/json');
    set('Accept', 'application/json');
  } else if (body?.kind === 'text' || (body?.kind === 'file' && !values.has('upload-file')))
    set('Content-Type', 'application/x-www-form-urlencoded');
  const cookie = values.get('cookie');
  if (cookie !== undefined && !cookie.includes('='))
    ignored.push({ option: `-b ${cookie}`, offset: 0 });
  else set('Cookie', cookie);
  set('User-Agent', values.get('user-agent'));
  set('Referer', values.get('referer'));
  const token = values.get('oauth2-bearer');
  if (token) set('Authorization', `Bearer ${token}`);
  const user = values.get('user');
  const colon = user?.indexOf(':') ?? -1;
  const seconds = Number(values.get('max-time'));

  return {
    request: {
      url,
      method: (
        values.get('request') ??
        (values.has('upload-file') ? 'PUT' : flags.has('head') ? 'HEAD' : body ? 'POST' : 'GET')
      ).toUpperCase(),
      // "Name:" without a value removes one of curl's own headers.
      headers: headers.filter((h) => h.value !== ''),
      body,
      auth:
        user === undefined || has('authorization')
          ? null
          : {
              user: colon < 0 ? user : user.slice(0, colon),
              password: colon < 0 ? '' : user.slice(colon + 1),
            },
      insecure: flags.has('insecure'),
      follow: flags.has('location'),
      timeout: Number.isFinite(seconds) && seconds > 0 ? seconds : null,
      output: values.get('output') ?? null,
    },
    ignored,
    otherUrls: urls.length - 1,
  };
}
