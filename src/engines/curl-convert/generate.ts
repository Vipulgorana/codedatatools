/** Writes one request as code. Every target sends what curl would send. */
import { parseJsonAst, type JsonAstNode } from '../json-shared/ast';
import type { CurlRequest } from './parse';

export const CURL_TARGETS = ['fetch', 'python', 'php', 'go', 'csharp'] as const;
export type CurlTarget = (typeof CURL_TARGETS)[number];

/** A literal in double quotes. The escapes of JSON mean the same in Go, C#, Python and JavaScript. */
const double = (text: string) => JSON.stringify(text);
/** The same in single quotes, for JavaScript and Python, unless that would need an escape. */
const single = (text: string) =>
  text.includes("'") && !text.includes('"')
    ? double(text)
    : `'${double(text).slice(1, -1).replaceAll('\\"', '"').replaceAll("'", "\\'")}'`;
/** Only \\ and \' are escapes in a PHP string with single quotes. */
const php = (text: string) => `'${text.replace(/[\\']/g, '\\$&')}'`;

const headerValue = (request: CurlRequest, name: string) =>
  request.headers.find((h) => h.name.toLowerCase() === name)?.value;

const isSafeNumber = (raw: string) =>
  raw.replace(/[^\d]/g, '').length <= 15 && !/[eE]/.test(raw) && Number.isFinite(Number(raw));

const hasOnlySafeNumbers = (node: JsonAstNode): boolean =>
  node.kind === 'number'
    ? isSafeNumber(node.raw) && String(Number(node.raw)) === node.raw
    : node.kind === 'array'
      ? node.items.every(hasOnlySafeNumbers)
      : node.kind === 'object'
        ? node.members.every((m) => hasOnlySafeNumbers(m.value))
        : true;

/** The JSON body as a tree, or null if it is not JSON or would change on the way through code. */
function jsonBody(request: CurlRequest): JsonAstNode | null {
  if (request.body?.kind !== 'text') return null;
  if (!/^application\/(?:[\w.+-]+\+)?json\b/i.test(headerValue(request, 'content-type') ?? ''))
    return null;
  const parsed = parseJsonAst(request.body.text, { maxDepth: 100, maxNodes: 20_000 });
  const usable =
    parsed.ok &&
    parsed.diagnostics.length === 0 &&
    (parsed.root.kind === 'object' || parsed.root.kind === 'array') &&
    hasOnlySafeNumbers(parsed.root);
  return usable ? parsed.root : null;
}

interface Notation {
  quote: (text: string) => string;
  key: (text: string) => string;
  words: { true: string; false: string; null: string };
}
const JS: Notation = {
  quote: single,
  key: (text) => (/^[A-Za-z_$][\w$]*$/.test(text) && text !== '__proto__' ? text : single(text)),
  words: { true: 'true', false: 'false', null: 'null' },
};
const PYTHON: Notation = {
  quote: single,
  key: single,
  words: { true: 'True', false: 'False', null: 'None' },
};

function literal(node: JsonAstNode, n: Notation, unit: string, depth: number): string {
  if (node.kind === 'string') return n.quote(node.value);
  if (node.kind === 'number') return node.raw;
  if (node.kind === 'null') return n.words.null;
  if (node.kind === 'boolean') return node.value ? n.words.true : n.words.false;
  const [open, close] = node.kind === 'array' ? '[]' : '{}';
  const items =
    node.kind === 'array'
      ? node.items.map((item) => literal(item, n, unit, depth + 1))
      : node.members.map((m) => `${n.key(m.key)}: ${literal(m.value, n, unit, depth + 1)}`);
  if (items.length === 0) return `${open}${close}`;
  const pad = unit.repeat(depth);
  return `${open}\n${items.map((item) => `${pad}${unit}${item},\n`).join('')}${pad}${close}`;
}

/** Headers without the ones that the code sets by itself. */
const headersFor = (request: CurlRequest, ...skip: string[]) =>
  request.headers.filter(
    ({ name, value }) =>
      !skip.includes(name.toLowerCase()) &&
      // The library adds the boundary, so a copied one would be wrong.
      !(
        request.body?.kind === 'form' &&
        /^content-type$/i.test(name) &&
        /^multipart\//i.test(value)
      ),
  );

const baseName = (path: string) => path.replace(/^.*[\\/]/, '');

function fetchCode(request: CurlRequest): string {
  const { body, auth } = request;
  const lines: string[] = [];
  const options: string[] = [];
  const json = jsonBody(request);
  if (request.method !== 'GET' || body) options.push(`method: ${single(request.method)},`);
  const headers = headersFor(request).map(
    ({ name, value }) => `${JS.key(name)}: ${single(value)},`,
  );
  if (auth)
    headers.push(`Authorization: 'Basic ' + btoa(${single(`${auth.user}:${auth.password}`)}),`);
  if (headers.length > 0) options.push('headers: {', ...headers.map((line) => `  ${line}`), '},');
  if (request.timeout)
    options.push(`signal: AbortSignal.timeout(${Math.round(request.timeout * 1000)}),`);
  if (body?.kind === 'form') {
    if (body.parts.some((p) => p.isFile)) lines.push("import { openAsBlob } from 'node:fs';", '');
    lines.push('const form = new FormData();');
    for (const p of body.parts)
      lines.push(
        p.isFile
          ? `form.append(${single(p.name)}, await openAsBlob(${single(p.value)}${p.type ? `, { type: ${single(p.type)} }` : ''}), ${single(p.filename ?? baseName(p.value))});`
          : `form.append(${single(p.name)}, ${single(p.value)});`,
      );
    lines.push('');
    options.push('body: form,');
  } else if (body?.kind === 'file') {
    lines.push("import { openAsBlob } from 'node:fs';", '');
    options.push(`body: await openAsBlob(${single(body.path)}),`);
  } else if (json)
    options.push(...`body: JSON.stringify(${literal(json, JS, '  ', 0)}),`.split('\n'));
  else if (body) options.push(`body: ${single(body.text)},`);

  lines.push(
    options.length === 0
      ? `const response = await fetch(${single(request.url)});`
      : [
          `const response = await fetch(${single(request.url)}, {`,
          ...options.map((o) => `  ${o}`),
          '});',
        ].join('\n'),
    '',
    ...(request.method === 'HEAD'
      ? ['console.log(response.status, Object.fromEntries(response.headers));']
      : ['console.log(response.status);', 'console.log(await response.text());']),
  );
  return lines.join('\n');
}

function pythonCode(request: CurlRequest): string {
  const { body, auth, method } = request;
  const lines = ['import requests', ''];
  const args = ['url'];
  const json = jsonBody(request);
  lines.push(`url = ${single(request.url)}`);
  const headers = headersFor(
    request,
    ...(json && headerValue(request, 'content-type') === 'application/json'
      ? ['content-type']
      : []),
  );
  if (headers.length > 0) {
    lines.push(
      'headers = {',
      ...headers.map((h) => `    ${single(h.name)}: ${single(h.value)},`),
      '}',
    );
    args.push('headers=headers');
  }
  if (body?.kind === 'form') {
    lines.push(
      'files = [',
      ...body.parts.map((p) => {
        const type = p.type ? `, ${single(p.type)}` : '';
        return p.isFile
          ? `    (${single(p.name)}, (${single(p.filename ?? baseName(p.value))}, open(${single(p.value)}, 'rb')${type})),`
          : `    (${single(p.name)}, (None, ${single(p.value)}${type})),`;
      }),
      ']',
    );
    args.push('files=files');
  } else if (body?.kind === 'file') {
    lines.push(`data = open(${single(body.path)}, 'rb')`);
    args.push('data=data');
  } else if (json) {
    lines.push(`payload = ${literal(json, PYTHON, '    ', 0)}`);
    args.push('json=payload');
  } else if (body) {
    // Text with other characters than Latin-1 has to be bytes.
    lines.push(
      `data = ${single(body.text)}${/[^\0-\x7f]/.test(body.text) ? ".encode('utf-8')" : ''}`,
    );
    args.push('data=data');
  }
  if (auth) args.push(`auth=(${single(auth.user)}, ${single(auth.password)})`);
  if (request.insecure) args.push('verify=False');
  if (request.timeout) args.push(`timeout=${request.timeout}`);
  const verb = method.toLowerCase();
  const known = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'].includes(verb);
  if (!known) args.unshift(single(method));
  const call = `response = requests.${known ? verb : 'request'}(`;
  const oneLine = `${call}${args.join(', ')})`;
  lines.push(
    '',
    oneLine.length <= 88 ? oneLine : `${call}\n${args.map((a) => `    ${a},\n`).join('')})`,
    '',
    'print(response.status_code)',
    method === 'HEAD' ? 'print(response.headers)' : 'print(response.text)',
  );
  return lines.join('\n');
}

function phpCode(request: CurlRequest): string {
  const { body, auth } = request;
  const options = ['CURLOPT_RETURNTRANSFER => true,'];
  if (request.method === 'HEAD') options.push('CURLOPT_NOBODY => true,', 'CURLOPT_HEADER => true,');
  else if (request.method !== 'GET' || body)
    options.push(`CURLOPT_CUSTOMREQUEST => ${php(request.method)},`);
  if (request.follow) options.push('CURLOPT_FOLLOWLOCATION => true,');
  const headers = headersFor(request).map((h) => `${h.name}: ${h.value}`);
  // Without this line PHP would call an uploaded file a web form.
  if (body?.kind === 'file' && !headerValue(request, 'content-type')) headers.push('Content-Type:');
  if (headers.length > 0)
    options.push('CURLOPT_HTTPHEADER => [', ...headers.map((h) => `    ${php(h)},`), '],');
  if (auth) options.push(`CURLOPT_USERPWD => ${php(`${auth.user}:${auth.password}`)},`);
  if (body?.kind === 'form')
    options.push(
      'CURLOPT_POSTFIELDS => [',
      ...body.parts.map((p) => {
        const extra =
          p.type || p.filename
            ? `, ${php(p.type ?? '')}, ${php(p.filename ?? baseName(p.value))}`
            : '';
        return `    ${php(p.name)} => ${p.isFile ? `new CURLFile(${php(p.value)}${extra})` : php(p.value)},`;
      }),
      '],',
    );
  else if (body)
    options.push(
      `CURLOPT_POSTFIELDS => ${body.kind === 'file' ? `file_get_contents(${php(body.path)})` : php(body.text)},`,
    );
  if (request.insecure)
    options.push('CURLOPT_SSL_VERIFYPEER => false,', 'CURLOPT_SSL_VERIFYHOST => 0,');
  if (request.timeout) options.push(`CURLOPT_TIMEOUT_MS => ${Math.round(request.timeout * 1000)},`);
  return [
    '<?php',
    '',
    `$curl = curl_init(${php(request.url)});`,
    'curl_setopt_array($curl, [',
    ...options.map((o) => `    ${o}`),
    ']);',
    '',
    '$response = curl_exec($curl);',
    'if ($response === false) {',
    '    throw new RuntimeException(curl_error($curl));',
    '}',
    'echo curl_getinfo($curl, CURLINFO_HTTP_CODE), PHP_EOL, $response;',
  ].join('\n');
}

/** Long or quoted text is easier to read between backticks, which hold everything but a backtick. */
const goText = (text: string) =>
  !/[`\r\0]/.test(text) && /["\\\n]/.test(text) ? `\`${text}\`` : double(text);

function goCode(request: CurlRequest): string {
  const { body, auth } = request;
  const imports = new Set(['fmt', 'io', 'log', 'net/http']);
  const main: string[] = [];
  const check = ['if err != nil {', '\tlog.Fatal(err)', '}'];
  let reader = 'nil';
  if (body?.kind === 'text') {
    imports.add('strings');
    main.push(`body := strings.NewReader(${goText(body.text)})`);
    reader = 'body';
  } else if (body?.kind === 'file') {
    imports.add('os');
    main.push(`body, err := os.Open(${double(body.path)})`, ...check, 'defer body.Close()');
    reader = 'body';
  } else if (body?.kind === 'form') {
    imports.add('bytes').add('mime/multipart');
    main.push('var body bytes.Buffer', 'form := multipart.NewWriter(&body)');
    for (const p of body.parts) {
      if (!p.isFile) {
        main.push(`form.WriteField(${double(p.name)}, ${goText(p.value)})`);
        continue;
      }
      imports.add('os');
      main.push(
        '{',
        `\tfile, err := os.Open(${double(p.value)})`,
        ...check.map((l) => `\t${l}`),
        `\tpart, err := form.CreateFormFile(${double(p.name)}, ${double(p.filename ?? baseName(p.value))})`,
        ...check.map((l) => `\t${l}`),
        '\tio.Copy(part, file)',
        '\tfile.Close()',
        '}',
      );
    }
    main.push('form.Close()');
    reader = '&body';
  }
  if (main.length > 0) main.push('');
  main.push(
    `req, err := http.NewRequest(${double(request.method)}, ${double(request.url)}, ${reader})`,
    ...check,
  );
  for (const h of headersFor(request))
    main.push(
      /^host$/i.test(h.name)
        ? `req.Host = ${double(h.value)}`
        : `req.Header.Set(${double(h.name)}, ${double(h.value)})`,
    );
  if (body?.kind === 'form')
    main.push('req.Header.Set("Content-Type", form.FormDataContentType())');
  if (auth) main.push(`req.SetBasicAuth(${double(auth.user)}, ${double(auth.password)})`);

  const settings: string[] = [];
  if (request.timeout) {
    imports.add('time');
    settings.push(`Timeout: ${Math.round(request.timeout * 1000)} * time.Millisecond,`);
  }
  if (request.insecure) {
    imports.add('crypto/tls');
    settings.push(
      'Transport: &http.Transport{',
      '\tTLSClientConfig: &tls.Config{InsecureSkipVerify: true},',
      '},',
    );
  }
  main.push('');
  if (settings.length > 0)
    main.push(
      'client := &http.Client{',
      ...settings.map((s) => `\t${s}`),
      '}',
      'resp, err := client.Do(req)',
    );
  else main.push('resp, err := http.DefaultClient.Do(req)');
  main.push(
    ...check,
    'defer resp.Body.Close()',
    '',
    'content, err := io.ReadAll(resp.Body)',
    ...check,
    'fmt.Println(resp.StatusCode)',
    'fmt.Println(string(content))',
  );
  // A line inside a backtick string must stay where it is, so only the first line of each is indented.
  return [
    'package main',
    '',
    'import (',
    ...[...imports].sort().map((name) => `\t"${name}"`),
    ')',
    '',
    'func main() {',
    ...main.map((line) => (line ? `\t${line}` : '')),
    '}',
  ].join('\n');
}

const HTTP_METHODS: Record<string, string> = {
  GET: 'Get',
  POST: 'Post',
  PUT: 'Put',
  PATCH: 'Patch',
  DELETE: 'Delete',
  HEAD: 'Head',
  OPTIONS: 'Options',
};
/** .NET keeps these on the content and refuses them on the request. */
const CONTENT_HEADERS = /^content-(?!security)|^(?:allow|expires|last-modified)$/i;

function csharpCode(request: CurlRequest): string {
  const { body, auth } = request;
  const uses = new Set<string>();
  const lines: string[] = [];
  if (request.insecure) {
    lines.push(
      'var handler = new HttpClientHandler',
      '{',
      '    ServerCertificateCustomValidationCallback = HttpClientHandler.DangerousAcceptAnyServerCertificateValidator,',
      '};',
    );
  }
  lines.push(`using var client = new HttpClient(${request.insecure ? 'handler' : ''});`);
  if (request.timeout) lines.push(`client.Timeout = TimeSpan.FromSeconds(${request.timeout});`);
  const method = HTTP_METHODS[request.method];
  lines.push(
    '',
    `using var request = new HttpRequestMessage(${method ? `HttpMethod.${method}` : `new HttpMethod(${double(request.method)})`}, ${double(request.url)});`,
  );
  const headers = headersFor(request);
  for (const h of headers.filter((h) => !CONTENT_HEADERS.test(h.name)))
    lines.push(`request.Headers.TryAddWithoutValidation(${double(h.name)}, ${double(h.value)});`);
  if (auth) {
    uses.add('System.Net.Http.Headers').add('System.Text');
    lines.push(
      `var login = Convert.ToBase64String(Encoding.UTF8.GetBytes(${double(`${auth.user}:${auth.password}`)}));`,
      'request.Headers.Authorization = new AuthenticationHeaderValue("Basic", login);',
    );
  }
  if (body?.kind === 'form') {
    lines.push('', 'var form = new MultipartFormDataContent();');
    for (const p of body.parts)
      lines.push(
        p.isFile
          ? `form.Add(new ByteArrayContent(await File.ReadAllBytesAsync(${double(p.value)})), ${double(p.name)}, ${double(p.filename ?? baseName(p.value))});`
          : `form.Add(new StringContent(${double(p.value)}), ${double(p.name)});`,
      );
    lines.push('request.Content = form;');
  } else if (body) {
    lines.push(
      '',
      body.kind === 'file'
        ? `request.Content = new ByteArrayContent(await File.ReadAllBytesAsync(${double(body.path)}));`
        : `request.Content = new StringContent(${double(body.text)});`,
    );
    const content = headers.filter(
      (h) => CONTENT_HEADERS.test(h.name) && !/^content-length$/i.test(h.name),
    );
    if (content.some((h) => /^content-type$/i.test(h.name)))
      lines.push('request.Content.Headers.Remove("Content-Type");');
    for (const h of content)
      lines.push(
        `request.Content.Headers.TryAddWithoutValidation(${double(h.name)}, ${double(h.value)});`,
      );
  }
  lines.push(
    '',
    'using var response = await client.SendAsync(request);',
    'Console.WriteLine((int)response.StatusCode);',
    'Console.WriteLine(await response.Content.ReadAsStringAsync());',
  );
  return [
    ...[...uses].sort().map((name) => `using ${name};`),
    ...(uses.size ? [''] : []),
    ...lines,
  ].join('\n');
}

export const generators: Record<CurlTarget, (request: CurlRequest) => string> = {
  fetch: fetchCode,
  python: pythonCode,
  php: phpCode,
  go: goCode,
  csharp: csharpCode,
};
