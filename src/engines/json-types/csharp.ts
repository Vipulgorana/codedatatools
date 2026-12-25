import { identifier, pascalCase, type FieldType, type Model, type TypesOptions } from './model';

export interface CSharpOptions extends TypesOptions {
  style?: 'class' | 'record';
  library?: 'system' | 'newtonsoft';
  /** decimal instead of double for numbers with a fraction. */
  decimals?: boolean;
}

/** Members that every type inherits. */
const RESERVED = new Set([
  'Equals',
  'GetHashCode',
  'GetType',
  'ToString',
  'MemberwiseClone',
  'Finalize',
  'EqualityContract',
  'PrintMembers',
  'ReferenceEquals',
]);

export function writeCSharp(model: Model, options: CSharpOptions): string {
  const newtonsoft = options.library === 'newtonsoft';
  let hasElement = false;
  let hasBigInteger = false;
  const typeOf = (type: FieldType, optional = false): string => {
    const mark = type.nullable || optional ? '?' : '';
    switch (type.kind) {
      case 'list':
        return `List<${typeOf(type.item)}>${mark}`;
      case 'map':
        return `Dictionary<string, ${typeOf(type.item)}>${mark}`;
      case 'object':
        return type.shape.name + mark;
      case 'any':
        return 'object?';
      case 'big':
        // decimal stops at 28 digits, and System.Text.Json cannot read a BigInteger.
        if (newtonsoft) hasBigInteger = true;
        else hasElement = true;
        return (newtonsoft ? 'BigInteger' : 'JsonElement') + mark;
      default: {
        const names = {
          string: 'string',
          date: 'DateTimeOffset',
          int: 'int',
          long: 'long',
          double: options.decimals ? 'decimal' : 'double',
          boolean: 'bool',
        };
        return names[type.kind] + mark;
      }
    }
  };
  /** Without a start value the compiler warns that the property may be null. */
  const start = (type: FieldType, optional: boolean): string => {
    if (type.nullable || optional) return '';
    if (type.kind === 'string') return ' = "";';
    if (type.kind === 'list' || type.kind === 'map' || type.kind === 'object') return ' = new();';
    return '';
  };
  const attribute = (key: string, name: string) =>
    key === name
      ? ''
      : `[${newtonsoft ? 'JsonProperty' : 'JsonPropertyName'}(${JSON.stringify(key)})]`;

  let hasAttribute = false;
  const blocks = model.shapes.map((shape) => {
    // A member cannot have the name of its class.
    const used = new Set<string>();
    const reserved = new Set([...RESERVED, shape.name]);
    const members = shape.fields.map(({ key, type, optional }) => {
      const name = identifier(pascalCase(key), used, {
        fallback: 'Property',
        reserved,
        suffix: 'Value',
      });
      const mark = attribute(key, name);
      if (mark) hasAttribute = true;
      return { name, mark, type: typeOf(type, optional), start: start(type, optional) };
    });
    if (options.style === 'record')
      return members.length === 0
        ? `public record ${shape.name};`
        : `public record ${shape.name}(\n${members
            .map((m) => `    ${m.mark ? `[property: ${m.mark.slice(1)} ` : ''}${m.type} ${m.name}`)
            .join(',\n')}\n);`;
    if (members.length === 0) return `public class ${shape.name}\n{\n}`;
    return `public class ${shape.name}\n{\n${members
      .map(
        (m) =>
          `${m.mark ? `    ${m.mark}\n` : ''}    public ${m.type} ${m.name} { get; set; }${m.start}`,
      )
      .join('\n\n')}\n}`;
  });
  const usings = [
    ...(hasBigInteger ? ['System.Numerics'] : []),
    ...(hasElement ? ['System.Text.Json'] : []),
    ...(hasAttribute ? [newtonsoft ? 'Newtonsoft.Json' : 'System.Text.Json.Serialization'] : []),
  ].map((name) => `using ${name};`);
  if (usings.length > 0) usings.push('');
  const root =
    model.root.kind === 'object' ? [] : [`// The whole document is a ${typeOf(model.root)}.`, ''];
  return [...usings, ...root, blocks.join('\n\n')].join('\n') + '\n';
}
