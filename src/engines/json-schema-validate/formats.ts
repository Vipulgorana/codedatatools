/** Checks for the `format` keyword. Pure string checks: nothing is looked up or requested. */

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

function isDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const last = month === 2 && leap ? 29 : (MONTH_DAYS[month - 1] ?? 0);
  return day >= 1 && day <= last;
}

function isTime(s: string): boolean {
  const m = /^(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:z|([+-])(\d{2}):(\d{2}))$/i.exec(s);
  if (!m) return false;
  const [hour, minute, second] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const [offsetHour, offsetMinute] = [Number(m[5] ?? 0), Number(m[6] ?? 0)];
  if (hour > 23 || minute > 59 || second > 60 || offsetHour > 23 || offsetMinute > 59) return false;
  if (second < 60) return true;
  // A leap second exists only at 23:59:60 UTC.
  const offset = (offsetHour * 60 + offsetMinute) * (m[4] === '-' ? -1 : 1);
  return (hour * 60 + minute - offset + 2880) % 1440 === 1439;
}

function isDateTime(s: string): boolean {
  return /^.{10}t/i.test(s) && isDate(s.slice(0, 10)) && isTime(s.slice(11));
}

const TIME_PART = '(?:\\d+H(?:\\d+M(?:\\d+S)?)?|\\d+M(?:\\d+S)?|\\d+S)';
const DATE_PART = '(?:\\d+Y(?:\\d+M(?:\\d+D)?)?|\\d+M(?:\\d+D)?|\\d+D)';
const DURATION = new RegExp(`^P(?:\\d+W|${DATE_PART}(?:T${TIME_PART})?|T${TIME_PART})$`);

function isHostname(s: string): boolean {
  return (
    s.length <= 253 &&
    s.split('.').every((label) => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(label)) &&
    // "--" in this position is reserved for encoded international names (RFC 5891 §4.2.3.1).
    s.split('.').every((label) => label.slice(2, 4) !== '--' || /^xn--./i.test(label))
  );
}

function isIpv4(s: string): boolean {
  const parts = s.split('.');
  return parts.length === 4 && parts.every((p) => /^(?:0|[1-9]\d{0,2})$/.test(p) && +p <= 255);
}

function isIpv6(s: string): boolean {
  let text = s;
  let groupsLeft = 8;
  const lastColon = text.lastIndexOf(':');
  if (lastColon >= 0 && text.includes('.')) {
    if (!isIpv4(text.slice(lastColon + 1))) return false;
    text = text.slice(0, lastColon);
    // "::1.2.3.4" must keep its double colon after the address is cut off.
    if (text.endsWith(':')) text += ':';
    groupsLeft = 6;
  }
  const halves = text.split('::');
  if (halves.length > 2) return false;
  const groups = halves.flatMap((h) => (h === '' ? [] : h.split(':')));
  if (!groups.every((g) => /^[\da-f]{1,4}$/i.test(g))) return false;
  return halves.length === 2 ? groups.length < groupsLeft : groups.length === groupsLeft;
}

const NON_ASCII = '\\u{A0}-\\u{D7FF}\\u{E000}-\\u{FDCF}\\u{FDF0}-\\u{FFEF}\\u{10000}-\\u{EFFFD}';

function uriPattern(extra: string): RegExp {
  const char = `(?:[\\w.~!$&'()*+,;=:@${extra}\\-]|%[\\da-fA-F]{2})`;
  const path = `(?:${char}|/)`;
  const userinfo = `(?:(?:[\\w.~!$&'()*+,;=:${extra}\\-]|%[\\da-fA-F]{2})*@)?`;
  const host = `(?:\\[([^\\]]*)\\]|(?:[\\w.~!$&'()*+,;=${extra}\\-]|%[\\da-fA-F]{2})*)`;
  return new RegExp(
    `^(?:([a-zA-Z][\\w+.\\-]*):)?(?://${userinfo}${host}(?::\\d*)?(?:/${path}*)?|(?!//)${path}*)` +
      `(?:\\?(?:${path}|\\?)*)?(?:#(?:${path}|\\?)*)?$`,
    'u',
  );
}
const URI = uriPattern('');
const IRI = uriPattern(NON_ASCII);

function isUri(s: string, pattern: RegExp, absolute: boolean): boolean {
  const m = pattern.exec(s);
  if (!m) return false;
  const [, scheme, ipLiteral] = m;
  if (absolute && !scheme) return false;
  // Without a scheme, a colon in the first segment would be read as one (RFC 3986 §4.2).
  if (!scheme && /^[^/?#]*:/.test(s)) return false;
  return (
    ipLiteral === undefined ||
    isIpv6(ipLiteral) ||
    /^v[\da-f]+\.[\w.~!$&'()*+,;=:-]+$/i.test(ipLiteral)
  );
}

function isEmail(s: string, international: boolean): boolean {
  const at = s.lastIndexOf('@');
  if (at < 1) return false;
  const local = s.slice(0, at);
  const domain = s.slice(at + 1);
  const ascii = /^[\w!#$%&'*+/=?^`{|}~-]+(?:\.[\w!#$%&'*+/=?^`{|}~-]+)*$/;
  const wide = /^[^\s@"(),:;<>[\\\].\p{Cc}]+(?:\.[^\s@"(),:;<>[\\\].\p{Cc}]+)*$/u;
  const quoted = /^"(?:[ !#-[\]-~]|\\[ -~])*"$/;
  if (!quoted.test(local) && !(international ? wide : ascii).test(local)) return false;
  const literal = /^\[(?:IPv6:(.+)|(.+))\]$/i.exec(domain);
  if (literal) return literal[1] ? isIpv6(literal[1]) : isIpv4(literal[2] ?? '');
  return international ? wide.test(domain) : isHostname(domain);
}

const POINTER = /^(?:\/(?:[^~/]|~[01])*)*$/;
const RELATIVE_POINTER = /^(?:0|[1-9]\d*)(?:[+-](?:0|[1-9]\d*))?(?:#|(?:\/(?:[^~/]|~[01])*)*)$/;
const URI_TEMPLATE =
  /^(?:[^\p{Cc} "'%<>\\^`{|}]|%[\da-f]{2}|\{[+#./;?&=,!@|]?(?:\w|%[\da-f]{2})(?:\.?(?:\w|%[\da-f]{2}))*(?::[1-9]\d{0,3}|\*)?(?:,(?:\w|%[\da-f]{2})(?:\.?(?:\w|%[\da-f]{2}))*(?::[1-9]\d{0,3}|\*)?)*\})*$/iu;

function isRegex(s: string): boolean {
  try {
    new RegExp(s, 'u');
    return true;
  } catch {
    return false;
  }
}

export const formatChecks: ReadonlyMap<string, (s: string) => boolean> = new Map([
  ['date', isDate],
  ['time', isTime],
  ['date-time', isDateTime],
  ['duration', (s: string) => DURATION.test(s)],
  ['email', (s: string) => isEmail(s, false)],
  ['idn-email', (s: string) => isEmail(s, true)],
  ['hostname', isHostname],
  ['ipv4', isIpv4],
  ['ipv6', isIpv6],
  ['uri', (s: string) => isUri(s, URI, true)],
  ['uri-reference', (s: string) => isUri(s, URI, false)],
  ['iri', (s: string) => isUri(s, IRI, true)],
  ['iri-reference', (s: string) => isUri(s, IRI, false)],
  ['uri-template', (s: string) => URI_TEMPLATE.test(s)],
  ['uuid', (s: string) => /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(s)],
  ['json-pointer', (s: string) => POINTER.test(s)],
  ['relative-json-pointer', (s: string) => RELATIVE_POINTER.test(s)],
  ['regex', isRegex],
]);
