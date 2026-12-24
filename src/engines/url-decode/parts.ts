/** The parts of an address, split before anything is decoded, so an encoded & or / stays in its value. */
import { decodeUrlText } from '../url-shared';

export interface UrlParts {
  address: { label: string; value: string }[];
  params: { name: string; value: string }[];
}

/** Longer texts are data and not an address. */
const MAX_LENGTH = 64 * 1024;
/** RFC 3986, appendix B, with a scheme and // required. */
const ADDRESS_RE = /^([a-z][a-z0-9+.-]*):\/\/([^/?#\s]*)([^?#\s]*)(?:\?([^#\s]*))?(?:#(\S*))?$/i;
const QUERY_RE = /^\??([^\s?#&=/:]+=[^\s#]*)$/;

export function readUrlParts(input: string, plusForSpace: boolean): UrlParts | undefined {
  const text = input.trim();
  if (text.length > MAX_LENGTH) return undefined;
  const decode = (part: string, plus = false): string => {
    const result = decodeUrlText(part, { plusForSpace: plus });
    return result.ok ? (result.output ?? '') : part;
  };
  const readQuery = (query: string) =>
    query
      .split('&')
      .filter((pair) => pair !== '')
      .map((pair) => {
        const at = pair.indexOf('=');
        const [name, value] = at < 0 ? [pair, ''] : [pair.slice(0, at), pair.slice(at + 1)];
        return { name: decode(name, plusForSpace), value: decode(value, plusForSpace) };
      });

  const match = ADDRESS_RE.exec(text);
  if (!match) {
    const query = QUERY_RE.exec(text)?.[1];
    return query === undefined ? undefined : { address: [], params: readQuery(query) };
  }
  const [, scheme = '', authority = '', path = '', query, fragment] = match;
  const at = authority.lastIndexOf('@');
  const user = at < 0 ? undefined : authority.slice(0, at);
  const [, host = '', port] = /^(.*?)(?::(\d*))?$/.exec(authority.slice(at + 1)) ?? [];
  const address = [
    ['Scheme', scheme],
    ['User', user && decode(user)],
    ['Host', decode(host)],
    ['Port', port],
    ['Path', path && decode(path)],
    ['Fragment', fragment && decode(fragment)],
  ] as const;
  return {
    address: address.flatMap(([label, value]) => (value ? [{ label, value }] : [])),
    params: query ? readQuery(query) : [],
  };
}
