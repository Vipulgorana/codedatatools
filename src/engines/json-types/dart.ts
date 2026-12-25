import { camelCase, identifier, type FieldType, type Model } from './model';

const RESERVED = new Set(
  'abstract as assert async await base break case catch class const continue covariant default deferred do dynamic else enum export extends extension external factory false final finally for get hashCode hide if implements import in int double num bool interface is json late library mixin new noSuchMethod null on operator part required rethrow return runtimeType sealed set show static super switch sync this throw toJson toString true try typedef var void when while with yield'.split(
    ' ',
  ),
);
const text = (value: string) =>
  `'${JSON.stringify(value).slice(1, -1).replace(/\\"/g, '"').replace(/['$]/g, '\\$&')}'`;

export function writeDart(model: Model): string {
  const isNull = (type: FieldType, optional: boolean) => type.nullable || optional;
  const typeOf = (type: FieldType, optional = false): string => {
    const mark = isNull(type, optional) ? '?' : '';
    switch (type.kind) {
      case 'list':
        return `List<${typeOf(type.item)}>${mark}`;
      case 'map':
        return `Map<String, ${typeOf(type.item)}>${mark}`;
      case 'object':
        return type.shape.name + mark;
      case 'any':
        return 'dynamic';
      default:
        return (
          {
            string: 'String',
            date: 'DateTime',
            int: 'int',
            long: 'int',
            // jsonDecode gives a double for whole numbers beyond 64 bits.
            big: 'double',
            double: 'double',
            boolean: 'bool',
          }[type.kind] + mark
        );
    }
  };
  /** Turns what jsonDecode returned into the type of the field. */
  const read = (type: FieldType, value: string, optional = false, depth = 0): string => {
    if (isNull(type, optional)) {
      if (['string', 'int', 'long', 'boolean'].includes(type.kind))
        return `${value} as ${typeOf(type, optional)}`;
      if (type.kind === 'double' || type.kind === 'big') return `(${value} as num?)?.toDouble()`;
      if (type.kind === 'any') return value;
      return `${value} == null ? null : ${read({ ...type, nullable: false }, value, false, depth)}`;
    }
    const item = depth === 0 ? 'e' : `e${depth + 1}`;
    switch (type.kind) {
      case 'list':
        return `(${value} as List<dynamic>).map((${item}) => ${read(type.item, item, false, depth + 1)}).toList()`;
      case 'map':
        return `(${value} as Map<String, dynamic>).map((k, ${item}) => MapEntry(k, ${read(type.item, item, false, depth + 1)}))`;
      case 'object':
        return `${type.shape.name}.fromJson(${value} as Map<String, dynamic>)`;
      case 'any':
        return value;
      case 'date':
        return `DateTime.parse(${value} as String)`;
      case 'double':
      case 'big':
        return `(${value} as num).toDouble()`;
      default:
        return `${value} as ${typeOf(type)}`;
    }
  };
  /** Whether toJson can write the value as it is. */
  const isPlain = (type: FieldType): boolean =>
    type.kind === 'list' || type.kind === 'map'
      ? isPlain(type.item)
      : type.kind !== 'object' && type.kind !== 'date';
  const write = (type: FieldType, value: string, optional = false, depth = 0): string => {
    if (isPlain(type)) return value;
    const dot = isNull(type, optional) ? '?.' : '.';
    const item = depth === 0 ? 'e' : `e${depth + 1}`;
    if (type.kind === 'list')
      return `${value}${dot}map((${item}) => ${write(type.item, item, false, depth + 1)}).toList()`;
    if (type.kind === 'map')
      return `${value}${dot}map((k, ${item}) => MapEntry(k, ${write(type.item, item, false, depth + 1)}))`;
    return `${value}${dot}${type.kind === 'date' ? 'toIso8601String' : 'toJson'}()`;
  };
  const blocks = model.shapes.map(({ name, fields }) => {
    const used = new Set<string>();
    const members = fields.map((field) => ({
      ...field,
      name: identifier(camelCase(field.key), used, {
        fallback: 'field',
        reserved: RESERVED,
        suffix: 'Value',
      }),
    }));
    if (members.length === 0)
      return `class ${name} {\n  ${name}();\n\n  factory ${name}.fromJson(Map<String, dynamic> json) => ${name}();\n\n  Map<String, dynamic> toJson() => {};\n}`;
    const needed = (m: (typeof members)[number]) => !m.optional && m.type.kind !== 'any';
    return [
      `class ${name} {`,
      ...members.map((m) => `  final ${typeOf(m.type, m.optional)} ${m.name};`),
      '',
      `  ${name}({`,
      ...members.map((m) => `    ${needed(m) ? 'required ' : ''}this.${m.name},`),
      '  });',
      '',
      `  factory ${name}.fromJson(Map<String, dynamic> json) => ${name}(`,
      ...members.map(
        (m) => `        ${m.name}: ${read(m.type, `json[${text(m.key)}]`, m.optional)},`,
      ),
      '      );',
      '',
      '  Map<String, dynamic> toJson() => {',
      ...members.map(
        (m) =>
          `        ${m.optional ? `if (${m.name} != null) ` : ''}${text(m.key)}: ${write(m.type, m.name, m.optional)},`,
      ),
      '      };',
      '}',
    ].join('\n');
  });
  const root =
    model.root.kind === 'object' ? '' : `// The whole document is a ${typeOf(model.root)}.\n\n`;
  return `${root}${blocks.join('\n\n')}\n`;
}
