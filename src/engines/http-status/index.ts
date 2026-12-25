import type { Engine, EngineResult } from '../../workspace/contracts';

export interface StatusRow {
  code: number;
  name: string;
  /** What it says, in one sentence. */
  meaning: string;
  /** What to do about it, where that helps. */
  fix?: string;
  /** The standard, or who uses it. */
  source: string;
  unofficial?: true;
}

const s = (
  code: number,
  name: string,
  source: string,
  meaning: string,
  fix?: string,
): StatusRow => ({
  code,
  name,
  meaning,
  source,
  ...(fix && { fix }),
});
const u = (...args: Parameters<typeof s>): StatusRow => ({ ...s(...args), unofficial: true });

/** The IANA registry, and the codes of well-known servers that are not in it. */
export const STATUSES: readonly StatusRow[] = [
  s(
    100,
    'Continue',
    'RFC 9110',
    'The server has the headers and waits for the body.',
    'curl sends large uploads this way. No action is needed.',
  ),
  s(
    101,
    'Switching Protocols',
    'RFC 9110',
    'The connection changes to another protocol, usually WebSocket.',
  ),
  s(
    102,
    'Processing',
    'RFC 2518',
    'The server is still working on a WebDAV request. Hardly used today.',
  ),
  s(
    103,
    'Early Hints',
    'RFC 8297',
    'Tells the browser which files to load while the page is still being built.',
  ),
  s(
    200,
    'OK',
    'RFC 9110',
    'The request worked.',
    'Some APIs answer 200 even for an error, so look at the body too.',
  ),
  s(
    201,
    'Created',
    'RFC 9110',
    'Something new was made, such as an order or a user.',
    'The Location header usually has its address.',
  ),
  s(
    202,
    'Accepted',
    'RFC 9110',
    'The job was taken but is not done yet.',
    'Ask again later, or wait for a webhook.',
  ),
  s(203, 'Non-Authoritative Information', 'RFC 9110', 'A proxy changed the answer on its way.'),
  s(
    204,
    'No Content',
    'RFC 9110',
    'It worked, and there is nothing to send back. Common after a delete.',
    'Reading the body as JSON fails, because there is none.',
  ),
  s(205, 'Reset Content', 'RFC 9110', 'It worked, and the form should be emptied.'),
  s(
    206,
    'Partial Content',
    'RFC 9110',
    'Only the part of the file that was asked for. Videos and paused downloads use it.',
  ),
  s(207, 'Multi-Status', 'RFC 4918', 'Several results in one answer, for WebDAV.'),
  s(208, 'Already Reported', 'RFC 5842', 'This part of a WebDAV answer was listed before.'),
  s(226, 'IM Used', 'RFC 3229', 'The answer holds only the changes since the last version. Rare.'),
  s(
    300,
    'Multiple Choices',
    'RFC 9110',
    'There are several versions, and the client should pick one. Rare.',
  ),
  s(
    301,
    'Moved Permanently',
    'RFC 9110',
    'The page has a new address for good. Browsers remember it.',
    'Browsers may turn a POST into a GET. Use 308 if the method has to stay.',
  ),
  s(
    302,
    'Found',
    'RFC 9110',
    'The page is somewhere else for now.',
    'For a permanent move use 301, so search engines take the new address.',
  ),
  s(
    303,
    'See Other',
    'RFC 9110',
    'Look at another address with GET. Used after sending a form, so that a reload does not send it twice.',
  ),
  s(
    304,
    'Not Modified',
    'RFC 9110',
    'The copy in the browser cache is still current, so no body is sent.',
    'If you see old content, empty the cache or change the file name.',
  ),
  s(305, 'Use Proxy', 'RFC 9110', 'Outdated. It asked to use a proxy.'),
  s(306, '(Unused)', 'RFC 9110', 'Reserved and no longer used.'),
  s(
    307,
    'Temporary Redirect',
    'RFC 9110',
    'Like 302, but the method stays: a POST remains a POST.',
  ),
  s(308, 'Permanent Redirect', 'RFC 9110', 'Like 301, but the method stays.'),
  s(
    400,
    'Bad Request',
    'RFC 9110',
    'The server cannot read the request.',
    'Check the JSON for mistakes, and look for a missing field or a cookie that is too large.',
  ),
  s(
    401,
    'Unauthorized',
    'RFC 9110',
    'You are not signed in, or the token is wrong or expired.',
    'Send the Authorization header, or get a new token.',
  ),
  s(
    402,
    'Payment Required',
    'RFC 9110',
    'Reserved, but some services use it for an unpaid bill or an empty balance.',
  ),
  s(
    403,
    'Forbidden',
    'RFC 9110',
    'The server knows who you are and says no.',
    'Check the rights of the user, the file permissions, and whether a firewall blocks the address.',
  ),
  s(
    404,
    'Not Found',
    'RFC 9110',
    'There is nothing at this address.',
    'Look for a typing mistake. Capital letters count in most paths.',
  ),
  s(
    405,
    'Method Not Allowed',
    'RFC 9110',
    'The address exists, but not for this method.',
    'The Allow header lists the methods that work.',
  ),
  s(
    406,
    'Not Acceptable',
    'RFC 9110',
    'The server cannot answer in a format from the Accept header.',
    'Send Accept: */* to find out what it offers.',
  ),
  s(
    407,
    'Proxy Authentication Required',
    'RFC 9110',
    'The proxy between you and the server wants a login.',
  ),
  s(408, 'Request Timeout', 'RFC 9110', 'The client took too long to send the request.'),
  s(
    409,
    'Conflict',
    'RFC 9110',
    'The request does not fit the current state, for example a user name that is taken.',
    'Load the current version and try again.',
  ),
  s(
    410,
    'Gone',
    'RFC 9110',
    'The page was removed for good.',
    'Search engines drop it a little faster than after a 404.',
  ),
  s(411, 'Length Required', 'RFC 9110', 'The Content-Length header is missing.'),
  s(
    412,
    'Precondition Failed',
    'RFC 9110',
    'A condition in the headers, such as If-Match, is not met. Somebody else changed the data first.',
  ),
  s(
    413,
    'Content Too Large',
    'RFC 9110',
    'The upload is larger than the server takes.',
    'In nginx, raise client_max_body_size. In PHP, raise upload_max_filesize and post_max_size.',
  ),
  s(
    414,
    'URI Too Long',
    'RFC 9110',
    'The address is too long.',
    'Send the data in the body with POST. A redirect loop that adds to the address can cause this too.',
  ),
  s(
    415,
    'Unsupported Media Type',
    'RFC 9110',
    'The server does not take this format.',
    'Most often the header Content-Type: application/json is missing.',
  ),
  s(
    416,
    'Range Not Satisfiable',
    'RFC 9110',
    'The part of the file that was asked for does not exist.',
    'Delete the half-finished download and start again.',
  ),
  s(417, 'Expectation Failed', 'RFC 9110', 'The server cannot do what the Expect header asks.'),
  s(
    418,
    "I'm a teapot",
    'RFC 2324',
    'An April Fools joke from 1998. A teapot cannot make coffee. Some sites use it to turn bots away.',
  ),
  s(
    421,
    'Misdirected Request',
    'RFC 9110',
    'The request reached a server that is not responsible for this host name.',
  ),
  s(
    422,
    'Unprocessable Content',
    'RFC 9110',
    'The request is readable, but a value in it is wrong.',
    'The body usually names the field. Rails, Laravel and FastAPI use this code for form errors.',
  ),
  s(423, 'Locked', 'RFC 4918', 'The file is locked, in WebDAV.'),
  s(424, 'Failed Dependency', 'RFC 4918', 'It failed because an earlier WebDAV step failed.'),
  s(
    425,
    'Too Early',
    'RFC 8470',
    'The request came in the first packet of a connection and could be a copy, so it has to be sent again.',
  ),
  s(426, 'Upgrade Required', 'RFC 9110', 'The server wants another protocol version.'),
  s(
    428,
    'Precondition Required',
    'RFC 6585',
    'The server wants a condition such as If-Match, so that nobody overwrites a change by accident.',
  ),
  s(
    429,
    'Too Many Requests',
    'RFC 6585',
    'You sent more requests than allowed.',
    'Wait as long as the Retry-After header says, then slow down.',
  ),
  s(
    431,
    'Request Header Fields Too Large',
    'RFC 6585',
    'The headers are too large, mostly because of cookies.',
    'Delete the cookies of the site.',
  ),
  s(
    451,
    'Unavailable For Legal Reasons',
    'RFC 7725',
    'Blocked because of a law or a court order. The number comes from the novel Fahrenheit 451.',
  ),
  s(
    500,
    'Internal Server Error',
    'RFC 9110',
    'The program on the server crashed.',
    'The reason is in the log of the server, not in the answer.',
  ),
  s(501, 'Not Implemented', 'RFC 9110', 'The server does not know this method at all.'),
  s(
    502,
    'Bad Gateway',
    'RFC 9110',
    'The proxy in front got no usable answer from the program behind it.',
    'Check that the program runs, and that the port in the proxy settings is right.',
  ),
  s(
    503,
    'Service Unavailable',
    'RFC 9110',
    'The server is overloaded or down for maintenance.',
    'Try again later. Retry-After may say when.',
  ),
  s(
    504,
    'Gateway Timeout',
    'RFC 9110',
    'The proxy waited, and the program behind it did not answer in time.',
    'Look for a slow database query before you raise the time limit.',
  ),
  s(
    505,
    'HTTP Version Not Supported',
    'RFC 9110',
    'The server does not support this version of HTTP.',
  ),
  s(
    506,
    'Variant Also Negotiates',
    'RFC 2295',
    'A mistake in the settings for choosing between versions of a page. Rare.',
  ),
  s(507, 'Insufficient Storage', 'RFC 4918', 'The server has no space left, in WebDAV.'),
  s(508, 'Loop Detected', 'RFC 5842', 'The server found an endless loop, in WebDAV.'),
  s(510, 'Not Extended', 'RFC 2774', 'Outdated. The request needed an extension.'),
  s(
    511,
    'Network Authentication Required',
    'RFC 6585',
    'You have to sign in to the network first, as in a hotel Wi-Fi.',
  ),
  u(
    419,
    'Page Expired',
    'Laravel',
    'The CSRF token of the form is missing or too old.',
    'Reload the page and send the form again. In your own form, add @csrf.',
  ),
  u(
    444,
    'No Response',
    'nginx',
    'nginx closed the connection without an answer. Seen only in its log.',
  ),
  u(495, 'SSL Certificate Error', 'nginx', 'The certificate that the client sent is not valid.'),
  u(
    499,
    'Client Closed Request',
    'nginx',
    'The visitor gave up before the answer was ready. Seen only in the log.',
    'Often a sign that the page is too slow.',
  ),
  u(
    520,
    'Web Server Returned an Unknown Error',
    'Cloudflare',
    'The server behind Cloudflare sent something empty or unexpected.',
    'Look into the log of your server. Very large headers are a common cause.',
  ),
  u(
    521,
    'Web Server Is Down',
    'Cloudflare',
    'The server behind Cloudflare refused the connection.',
    'Check that it runs, and that its firewall lets the addresses of Cloudflare in.',
  ),
  u(
    522,
    'Connection Timed Out',
    'Cloudflare',
    'The server behind Cloudflare did not accept the connection in time.',
    'Check the IP address in the DNS settings and the firewall.',
  ),
  u(
    523,
    'Origin Is Unreachable',
    'Cloudflare',
    'Cloudflare found no way to the server.',
    'The IP address in the DNS settings is probably old.',
  ),
  u(
    524,
    'A Timeout Occurred',
    'Cloudflare',
    'The connection worked, but the answer took too long.',
    'Do long jobs in the background and let the page ask for the result.',
  ),
  u(
    525,
    'SSL Handshake Failed',
    'Cloudflare',
    'Cloudflare and the server could not agree on encryption.',
    'Check that port 443 is open and has a certificate.',
  ),
  u(
    526,
    'Invalid SSL Certificate',
    'Cloudflare',
    'The certificate on the server is expired or for another name.',
    'Renew it, or install an origin certificate from Cloudflare.',
  ),
  u(
    530,
    'Error 1XXX',
    'Cloudflare',
    'Shown together with a Cloudflare error number that starts with 1, which has the real reason.',
  ),
];

export const HTTP_STATUS_CODES = ['STATUS_NOT_FOUND'] as const;

/** By code ("404", "4xx") or by words in the name, the meaning and the advice. */
export function searchStatuses(query: string): StatusRow[] {
  const sorted = [...STATUSES].sort((a, b) => a.code - b.code);
  const text = query.trim().toLowerCase();
  if (text === '') return sorted;
  const digits = /^([1-5])(\d{0,2})x{0,2}$/.exec(text);
  if (digits) {
    const start = `${digits[1]}${digits[2]}`;
    return sorted.filter((row) => String(row.code).startsWith(start));
  }
  const words = text.split(/\s+/);
  const has = (row: StatusRow, all: string) =>
    words.every((word) => all.replaceAll('timed out', 'timed out timeout').includes(word)) && row;
  const byName = sorted.filter((row) => has(row, `${row.code} ${row.name}`.toLowerCase()));
  const byText = sorted.filter(
    (row) =>
      !byName.includes(row) &&
      has(row, `${row.meaning} ${row.fix ?? ''} ${row.source}`.toLowerCase()),
  );
  return [...byName, ...byText];
}

export const engine: Engine<unknown> = (input): EngineResult => {
  const rows = searchStatuses(input);
  if (rows.length === 0)
    return {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'STATUS_NOT_FOUND',
          message: `No status code fits "${input.trim().slice(0, 40)}".`,
          line: 1,
          column: 1,
          offset: 0,
        },
      ],
    };
  return {
    ok: true,
    output: rows
      .map((r) => `${r.code} ${r.name}: ${r.meaning}${r.fix ? ` ${r.fix}` : ''}`)
      .join('\n'),
    data: rows,
    diagnostics: [],
  };
};
