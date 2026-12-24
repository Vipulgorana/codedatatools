import { describe, expect, it } from 'vitest';
import { engine, type CurlConvertOptions } from './index';
import { parseCurl } from './parse';

const ctx = { progress: () => undefined };
const run = (input: string, target: CurlConvertOptions['target'] = 'fetch') =>
  engine(input, { target }, ctx);
const request = (input: string) => parseCurl(input).request;
const header = (input: string, name: string) =>
  request(input).headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value;

describe('reading the command', () => {
  it('understands the quoting of bash, cmd and PowerShell', () => {
    const urls = [
      `curl 'https://a.example/x?q=1&r=2'`,
      `curl "https://a.example/x?q=1&r=2"`,
      `$ curl \\\n  https://a.example/x\\?q=1\\&r=2`,
      `curl $'https://a.example/x\\u003fq=1&r=2'`,
      `curl ^"https://a.example/x?q=1^&r=2^"`,
      'curl.exe `\n  "https://a.example/x?q=1&r=2"',
    ];
    for (const command of urls)
      expect(request(command).url, command).toBe('https://a.example/x?q=1&r=2');
  });

  it('works out the method as curl does', () => {
    expect(request('curl a.example').method).toBe('GET');
    expect(request('curl a.example -d x').method).toBe('POST');
    expect(request('curl -F a=b a.example').method).toBe('POST');
    expect(request('curl -I a.example').method).toBe('HEAD');
    expect(request('curl -XDELETE a.example').method).toBe('DELETE');
    expect(request('curl -G a.example -d x=1').url).toMatch(/\?x=1$/);
  });

  it('adds what curl adds by itself', () => {
    expect(request('curl a.example').url).toMatch(/^http:\/\/a\.example/);
    expect(header('curl a.example --json {}', 'content-type')).toBe('application/json');
    expect(header('curl a.example -b s=1', 'cookie')).toBe('s=1');
    expect(header('curl a.example -A me -e http://r.example', 'user-agent')).toBe('me');
  });

  it('explains what is wrong, with the place', () => {
    for (const [input, code] of [
      ['wget https://a.example', 'CURL_NOT_A_COMMAND'],
      [`curl 'https://a.example`, 'CURL_UNCLOSED_QUOTE'],
      ['curl -v', 'CURL_NO_URL'],
      ['curl https://a.example -H', 'CURL_NO_VALUE'],
    ])
      expect(run(input ?? '').diagnostics[0]?.code, input).toBe(code);
  });
});

const POST = `curl https://api.example.com/orders -H 'Content-Type: application/json' -H 'X-Note: it'"'"'s' -d '{"id": 12345678901234567890, "ok": true}'`;

describe('writing code', () => {
  // Each target was run once against a local server and compared with curl itself (docs/TESTING.md).
  it.each([
    ['fetch', "await fetch('https://api.example.com/orders'"],
    ['python', 'requests.post(url'],
    ['php', "curl_init('https://api.example.com/orders')"],
    ['go', 'http.NewRequest("POST", "https://api.example.com/orders"'],
    ['csharp', 'HttpMethod.Post'],
  ] as const)('%s', (target, part) => {
    const { output } = run(POST, target);
    expect(output).toContain(part);
    // The digits must not pass through a JavaScript number.
    expect(output).toContain('12345678901234567890');
  });

  it('is JavaScript that sends the same request', async () => {
    const calls: [string, RequestInit][] = [];
    const code = run(POST).output ?? '';
    // eslint-disable-next-line no-new-func -- the generated code has to be run to test it
    await new Function('fetch', 'console', `return (async () => {${code}})()`)(
      (url: string, init: RequestInit) => {
        calls.push([url, init]);
        return Promise.resolve({ status: 200, text: () => Promise.resolve('') });
      },
      { log: () => undefined },
    );
    expect(calls[0]?.[0]).toBe('https://api.example.com/orders');
    expect(calls[0]?.[1].method).toBe('POST');
    expect(calls[0]?.[1].headers).toMatchObject({ 'X-Note': "it's" });
    expect(calls[0]?.[1].body).toContain('12345678901234567890');
  });

  it('keeps quotes, line breaks and template marks inside their strings', () => {
    const nasty = `'"\\\`\${x}\n</script>`;
    const quoted = `'${nasty.replaceAll("'", `'"'"'`)}'`;
    const code = run(`curl https://a.example --data-raw ${quoted}`).output ?? '';
    const body = /body: (.*),\n/.exec(code)?.[1] ?? '';
    // eslint-disable-next-line no-new-func -- the generated code has to be run to test it
    expect(new Function(`return ${body}`)()).toBe(nasty);
  });

  it('names what is missing from the code', () => {
    expect(run('curl https://a.example --proxy p:1').diagnostics[0]?.code).toBe(
      'CURL_OPTION_IGNORED',
    );
    expect(run('curl -k https://a.example', 'python').diagnostics).toEqual([]);
    expect(run('curl https://a.example https://b.example').diagnostics[0]?.code).toBe(
      'CURL_SEVERAL_URLS',
    );
    expect(run('curl https://a.example -b a=1').diagnostics[0]?.code).toBe('CURL_BROWSER_HEADER');
    expect(run('curl -IL https://a.example', 'python').diagnostics[0]?.code).toBe('CURL_REDIRECTS');
  });
});
