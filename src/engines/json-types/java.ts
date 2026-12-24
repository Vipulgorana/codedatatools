import { camelCase, identifier, type FieldType, type Model, type TypesOptions } from './model';

export interface JavaOptions extends TypesOptions {
  style?: 'record' | 'class';
  library?: 'jackson' | 'gson';
}

const RESERVED = new Set(
  (
    'abstract assert boolean break byte case catch char class const continue default do double else enum extends false final ' +
    'finally float for goto if implements import instanceof int interface long native new null package private protected ' +
    'public return short static strictfp super switch synchronized this throw throws transient true try void volatile while ' +
    'clone finalize getClass hashCode notify notifyAll toString wait _'
  ).split(' '),
);

export function writeJava(model: Model, options: JavaOptions): string {
  const imports = new Set<string>();
  const typeOf = (type: FieldType, boxed: boolean): string => {
    const box = boxed || type.nullable;
    switch (type.kind) {
      case 'list':
        imports.add('java.util.List');
        return `List<${typeOf(type.item, true)}>`;
      case 'map':
        imports.add('java.util.Map');
        return `Map<String, ${typeOf(type.item, true)}>`;
      case 'object':
        return type.shape.name;
      case 'any':
        return 'Object';
      case 'big':
        imports.add('java.math.BigInteger');
        return 'BigInteger';
      case 'date':
        imports.add('java.time.OffsetDateTime');
        return 'OffsetDateTime';
      case 'string':
        return 'String';
      default: {
        const names = { int: 'Integer', long: 'Long', double: 'Double', boolean: 'Boolean' };
        return box ? names[type.kind] : type.kind;
      }
    }
  };
  const gson = options.library === 'gson';
  const blocks = model.shapes.map((shape) => {
    const used = new Set<string>();
    return {
      shape,
      members: shape.fields.map(({ key, type, optional }) => {
        const name = identifier(camelCase(key), used, {
          fallback: 'field',
          reserved: RESERVED,
          suffix: 'Value',
        });
        let mark = '';
        if (key !== name) {
          imports.add(
            gson
              ? 'com.google.gson.annotations.SerializedName'
              : 'com.fasterxml.jackson.annotation.JsonProperty',
          );
          mark = `@${gson ? 'SerializedName' : 'JsonProperty'}(${JSON.stringify(key)}) `;
        }
        return { name, mark, type: typeOf(type, optional) };
      }),
    };
  });
  const write = ({ shape, members }: (typeof blocks)[number], inner: string[]): string => {
    const nested = inner.map((text) => text.replace(/^(?=.)/gm, '    ')).join('\n\n');
    if (options.style === 'class') {
      const fields = members.map((m) => `    ${m.mark}private ${m.type} ${m.name};`).join('\n');
      const methods = members
        .map(({ name, type }) => {
          // "eMail" gives geteMail, as the JavaBeans rules say. Jackson reads getEMail as "email".
          const upper = /^.[A-Z]/.test(name) ? name : name.charAt(0).toUpperCase() + name.slice(1);
          return (
            `    public ${type} get${upper}() { return ${name}; }\n` +
            `    public void set${upper}(${type} ${name}) { this.${name} = ${name}; }`
          );
        })
        .join('\n');
      const scope = shape === model.shapes[0] ? '' : 'static ';
      return `public ${scope}class ${shape.name} {\n${[fields, methods, nested].filter(Boolean).join('\n\n')}\n}`;
    }
    const head = members.length
      ? `public record ${shape.name}(\n${members.map((m) => `    ${m.mark}${m.type} ${m.name}`).join(',\n')}\n)`
      : `public record ${shape.name}()`;
    return `${head} {${nested ? `\n${nested}\n` : ''}}`;
  };
  // A Java file has one public class, so the other types go inside it.
  const [outer, ...others] = blocks;
  if (!outer) return '';
  const body = write(
    outer,
    others.map((block) => write(block, [])),
  );
  const root =
    model.root.kind === 'object' ? [] : [`// The whole document is a ${typeOf(model.root, true)}.`];
  return [
    ...(imports.size
      ? [
          [...imports]
            .sort()
            .map((name) => `import ${name};`)
            .join('\n'),
          '',
        ]
      : []),
    ...root,
    body,
    '',
  ].join('\n');
}
