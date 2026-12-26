import { identifier, snakeCase, type FieldType, type Model } from './model';

const KEYWORDS = new Set(
  'abstract as async await become box break const continue crate do dyn else enum extern false final fn for gen if impl in let loop macro match mod move mut override priv pub ref return self static struct super trait true try type typeof unsafe unsized use virtual where while yield'.split(
    ' ',
  ),
);

/** Structs for serde, in the order a reader meets them. */
export function writeRust(model: Model): string {
  const uses = new Set<string>(['serde::{Deserialize, Serialize}']);
  const typeOf = (type: FieldType): string => {
    switch (type.kind) {
      case 'list':
        return `Vec<${optional(type.item)}>`;
      case 'map':
        uses.add('std::collections::HashMap');
        return `HashMap<String, ${optional(type.item)}>`;
      case 'object':
        return type.shape.name;
      case 'any':
      case 'big':
        return 'serde_json::Value';
      default:
        return {
          string: 'String',
          date: 'String',
          int: 'i32',
          long: 'i64',
          double: 'f64',
          boolean: 'bool',
        }[type.kind];
    }
  };
  const optional = (type: FieldType, missing = false) =>
    (type.nullable || missing) && type.kind !== 'any' ? `Option<${typeOf(type)}>` : typeOf(type);

  const structs = model.shapes.map((shape) => {
    const used = new Set<string>();
    const fields = shape.fields.map((field) => {
      const name = identifier(snakeCase(field.key), used, {
        fallback: 'field',
        reserved: KEYWORDS,
        suffix: '_field',
      });
      const attributes: string[] = [];
      if (name !== field.key) attributes.push(`rename = ${rustString(field.key)}`);
      if (field.optional)
        attributes.push(
          'default',
          ...(field.type.kind === 'any' ? [] : ['skip_serializing_if = "Option::is_none"']),
        );
      return (
        (attributes.length ? `    #[serde(${attributes.join(', ')})]\n` : '') +
        `    pub ${name}: ${optional(field.type, field.optional)},`
      );
    });
    return `#[derive(Debug, Clone, Serialize, Deserialize)]\npub struct ${shape.name} {\n${fields.join('\n')}\n}`;
  });
  if (model.root.kind !== 'object') {
    const first = model.shapes[0]?.name ?? 'Item';
    structs.unshift(`pub type ${first}List = ${typeOf(model.root)};`);
  }
  return `${[...uses].map((u) => `use ${u};`).join('\n')}\n\n${structs.join('\n\n')}\n`;
}

const rustString = (text: string) =>
  `"${text.replace(/[\\"]/g, '\\$&').replace(/\p{Cc}/gu, (c) => `\\u{${c.charCodeAt(0).toString(16)}}`)}"`;
