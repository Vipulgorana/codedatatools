import { camelCase, identifier, type FieldType, type Model, type TypesOptions } from './model';

export interface KotlinOptions extends TypesOptions {
  library?: 'kotlinx' | 'gson' | 'moshi';
}

const RESERVED = new Set(
  'as break class continue do else false for fun if in interface is null object package return super this throw true try typealias typeof val var when while'.split(
    ' ',
  ),
);
const text = (value: string) => JSON.stringify(value).replaceAll('$', '\\$');

export function writeKotlin(model: Model, options: KotlinOptions): string {
  const library = options.library ?? 'kotlinx';
  const imports = new Set<string>();
  const typeOf = (type: FieldType, optional = false): string => {
    const mark = type.nullable || optional ? '?' : '';
    switch (type.kind) {
      case 'list':
        return `List<${typeOf(type.item)}>${mark}`;
      case 'map':
        return `Map<String, ${typeOf(type.item)}>${mark}`;
      case 'object':
        return type.shape.name + mark;
      case 'big':
      case 'any':
        if (library !== 'kotlinx') return type.kind === 'big' ? `Double${mark}` : 'Any?';
        imports.add('kotlinx.serialization.json.JsonElement');
        return `JsonElement${mark}`;
      default:
        return (
          {
            string: 'String',
            date: 'String',
            int: 'Int',
            long: 'Long',
            double: 'Double',
            boolean: 'Boolean',
          }[type.kind] + mark
        );
    }
  };
  const [annotation, source] = {
    kotlinx: ['@SerialName(', 'kotlinx.serialization.SerialName'],
    gson: ['@SerializedName(', 'com.google.gson.annotations.SerializedName'],
    moshi: ['@Json(name = ', 'com.squareup.moshi.Json'],
  }[library] as [string, string];
  const mark =
    library === 'kotlinx'
      ? '@Serializable\n'
      : library === 'moshi'
        ? '@JsonClass(generateAdapter = true)\n'
        : '';
  if (library === 'kotlinx') imports.add('kotlinx.serialization.Serializable');
  if (library === 'moshi') imports.add('com.squareup.moshi.JsonClass');
  const blocks = model.shapes.map((shape) => {
    const used = new Set<string>();
    const lines = shape.fields.map(({ key, type, optional }) => {
      const name = identifier(camelCase(key), used, {
        fallback: 'field',
        reserved: RESERVED,
        suffix: 'Value',
      });
      if (name !== key) imports.add(source);
      const rename = name === key ? '' : `${annotation}${text(key)}) `;
      return `    ${rename}val ${name}: ${typeOf(type, optional)}${optional ? ' = null' : ''},`;
    });
    return lines.length === 0
      ? `${mark}class ${shape.name}`
      : `${mark}data class ${shape.name}(\n${lines.join('\n')}\n)`;
  });
  const root =
    model.root.kind === 'object' ? [] : [`// The whole document is a ${typeOf(model.root)}.`, ''];
  const header = imports.size ? [...[...imports].sort().map((i) => `import ${i}`), ''] : [];
  return [...header, ...root, blocks.join('\n\n')].join('\n') + '\n';
}
