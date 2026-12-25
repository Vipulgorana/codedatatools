import { identifier, words, type FieldType, type Model } from './model';

/** Go writes these in capitals (golint, commonInitialisms). */
const INITIALISMS = new Set(
  'ACL API ASCII CPU CSS DNS EOF GUID HTML HTTP HTTPS ID IP JSON QPS RAM RPC SLA SMTP SQL SSH TCP TLS TTL UDP UI UID UUID URI URL UTF8 VM XML XMPP XSRF XSS'.split(
    ' ',
  ),
);
export const goName = (name: string) =>
  words(name)
    .map((word) => {
      const upper = word.toUpperCase();
      return INITIALISMS.has(upper) ? upper : upper.charAt(0) + word.slice(1).toLowerCase();
    })
    .join('');

export function writeGo(model: Model): string {
  const imports = new Set<string>();
  const names = new Map(
    model.shapes.map((shape, _i, all) => {
      const name = goName(shape.name);
      return [shape, all.some((s) => s !== shape && s.name === name) ? shape.name : name];
    }),
  );
  const typeOf = (type: FieldType, optional = false): string => {
    const star = type.nullable || optional ? '*' : '';
    switch (type.kind) {
      // A missing list or map is nil, so these need no pointer.
      case 'list':
        return `[]${typeOf(type.item)}`;
      case 'map':
        return `map[string]${typeOf(type.item)}`;
      case 'object':
        return star + (names.get(type.shape) ?? type.shape.name);
      case 'any':
        return 'any';
      case 'date':
        imports.add('time');
        return `${star}time.Time`;
      case 'big':
        imports.add('math/big');
        return '*big.Int';
      default:
        return (
          star +
          { string: 'string', int: 'int', long: 'int64', double: 'float64', boolean: 'bool' }[
            type.kind
          ]
        );
    }
  };
  const blocks = model.shapes.map((shape) => {
    const used = new Set<string>();
    const rows = shape.fields.map(({ key, type, optional }) => {
      const name = identifier(goName(key), used, {
        fallback: 'Field',
        reserved: new Set(),
        suffix: '',
      });
      // encoding/json ignores a tag with other characters (func isValidTag).
      const readable = /^[\p{L}\p{N}!#$%&()*+\-./:;<=>?@[\]^_{|}~ ]+$/u.test(key);
      const tag = `\`json:"${key === '-' ? '-,' : key}${optional ? ',omitempty' : ''}"\``;
      return [
        name,
        typeOf(type, optional),
        readable ? tag : `// encoding/json cannot read the name ${JSON.stringify(key)}`,
      ] as const;
    });
    // gofmt lines up the types and the tags.
    const [a, b] = [0, 1].map((i) => Math.max(0, ...rows.map((row) => (row[i] ?? '').length)));
    return rows.length === 0
      ? `type ${names.get(shape)} struct{}`
      : `type ${names.get(shape)} struct {\n${rows
          .map(([name, type, tag]) => `\t${name.padEnd(a ?? 0)} ${type.padEnd(b ?? 0)} ${tag}`)
          .join('\n')}\n}`;
  });
  const root =
    model.root.kind === 'object' ? [] : [`// The whole document is a ${typeOf(model.root)}.`, ''];
  const list = [...imports].sort();
  const header =
    list.length === 0
      ? []
      : list.length === 1
        ? [`import "${list[0]}"`, '']
        : [`import (\n${list.map((name) => `\t"${name}"`).join('\n')}\n)`, ''];
  return ['package main', '', ...header, ...root, blocks.join('\n\n')].join('\n') + '\n';
}
