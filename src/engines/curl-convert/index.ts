/** Turns a curl command into code. The command is only read: nothing is sent. */
import type { Diagnostic, Engine } from '../../workspace/contracts';
import { textLocation } from '../json-shared/location';
import { CURL_TARGETS, generators, type CurlTarget } from './generate';
import { CurlError, parseCurl } from './parse';

export interface CurlConvertOptions {
  target?: CurlTarget;
}

export const CURL_CONVERT_CODES = [
  'CURL_NOT_A_COMMAND',
  'CURL_UNCLOSED_QUOTE',
  'CURL_NO_URL',
  'CURL_NO_VALUE',
  'CURL_OPTION_IGNORED',
  'CURL_SEVERAL_URLS',
  'CURL_BROWSER_HEADER',
  'CURL_REDIRECTS',
  'INPUT_TOO_LARGE',
] as const;

const MAX_CHARS = 1024 * 1024;
/** Headers that a page cannot set (Fetch standard, "forbidden request-header"). */
const FORBIDDEN =
  /^(?:cookie|host|origin|referer|content-length|connection|accept-encoding|sec-.*|proxy-.*)$/i;

export const engine: Engine<CurlConvertOptions | undefined> = (input, options) => {
  const target = CURL_TARGETS.find((t) => t === options?.target) ?? 'fetch';
  const at = (
    severity: Diagnostic['severity'],
    code: (typeof CURL_CONVERT_CODES)[number],
    message: string,
    offset = 0,
  ): Diagnostic => ({ severity, code, message, ...textLocation(input, offset) });
  if (input.length > MAX_CHARS)
    return {
      ok: false,
      diagnostics: [at('error', 'INPUT_TOO_LARGE', 'The command is longer than 1 MiB.')],
    };
  try {
    const { request, ignored, otherUrls } = parseCurl(input);
    const diagnostics: Diagnostic[] = [];
    if (target === 'fetch' && request.insecure) ignored.push({ option: '-k', offset: 0 });
    for (const { option, offset } of ignored)
      diagnostics.push(
        at(
          'warning',
          'CURL_OPTION_IGNORED',
          `${option} is not in the code below. Add it yourself if you need it.`,
          offset,
        ),
      );
    if (otherUrls > 0)
      diagnostics.push(
        at(
          'warning',
          'CURL_SEVERAL_URLS',
          'The command calls several addresses. The code calls the first one.',
        ),
      );
    if (target === 'fetch') {
      const blocked = request.headers.filter((h) => FORBIDDEN.test(h.name)).map((h) => h.name);
      if (blocked.length > 0)
        diagnostics.push(
          at(
            'info',
            'CURL_BROWSER_HEADER',
            `A web page is not allowed to set ${blocked.join(', ')}. The browser drops ${blocked.length === 1 ? 'it' : 'them'}, but Node.js sends ${blocked.length === 1 ? 'it' : 'them'}.`,
          ),
        );
    }
    if (request.follow && target === 'python' && request.method === 'HEAD')
      diagnostics.push(
        at(
          'info',
          'CURL_REDIRECTS',
          'requests.head does not follow redirects. Add allow_redirects=True for -L.',
        ),
      );
    return { ok: true, output: generators[target](request) + '\n', diagnostics };
  } catch (error) {
    if (!(error instanceof CurlError)) throw error;
    return { ok: false, diagnostics: [at('error', error.code, error.message, error.offset)] };
  }
};
