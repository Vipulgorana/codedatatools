const ACRONYMS =
  /\b(json|xml|html|css|sql|yaml|csv|svg|png|jpeg|pdf|url|uri|utf|bom|jwt|uuid|hmac|id|ip|crc|cdata|dtd|rgb|hsl|hex|dst)\b/g;

/** A readable name for an engine's message code: TRAILING_COMMA becomes "Trailing comma". */
export function messageName(code: string): string {
  const words = code
    .replaceAll(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .replaceAll(/[_-]+/g, ' ')
    .replaceAll(ACRONYMS, (word) => (word === 'id' ? 'ID' : word.toUpperCase()));
  return words.charAt(0).toUpperCase() + words.slice(1);
}
