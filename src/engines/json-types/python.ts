import {
  identifier,
  innerFirst,
  snakeCase,
  type FieldType,
  type Model,
  type TypesOptions,
} from './model';

export interface PythonOptions extends TypesOptions {
  style?: 'pydantic' | 'dataclass' | 'typeddict';
}

const KEYWORDS =
  'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(
    ' ',
  );
/** Names that a field must not hide: types used in the same class, and members of BaseModel. */
const RESERVED = new Set([
  ...KEYWORDS,
  ...'str int float bool list dict datetime field dataclass copy json schema dict construct validate model_config model_fields model_dump model_validate'.split(
    ' ',
  ),
]);
/** A text in double quotes. JSON escapes mean the same in Python, except for a pair of surrogates. */
const text = (value: string) => JSON.stringify(value).replace(/[\ud800-\udfff]/g, (c) => c);

export function writePython(model: Model, options: PythonOptions): string {
  const style = options.style ?? 'pydantic';
  const typing = new Set<string>();
  let usesDate = false;
  let usesField = false;
  const typeOf = (type: FieldType, optional = false): string => {
    const none = type.nullable || optional ? ' | None' : '';
    switch (type.kind) {
      case 'list':
        return `list[${typeOf(type.item)}]${none}`;
      case 'map':
        return `dict[str, ${typeOf(type.item)}]${none}`;
      case 'object':
        return type.shape.name + none;
      case 'any':
        typing.add('Any');
        return 'Any';
      case 'date':
        // Only pydantic turns the text into a date.
        if (style !== 'pydantic') return `str${none}`;
        usesDate = true;
        return `datetime${none}`;
      default:
        return (
          { string: 'str', int: 'int', long: 'int', big: 'int', double: 'float', boolean: 'bool' }[
            type.kind
          ] + none
        );
    }
  };
  const isName = (key: string) => /^[A-Za-z]\w*$/.test(key) && !KEYWORDS.includes(key);
  const blocks = innerFirst(model).map((shape) => {
    if (style === 'typeddict') {
      typing.add('TypedDict');
      const typed = shape.fields.map(({ key, type, optional }) => {
        if (optional) typing.add('NotRequired');
        return [key, optional ? `NotRequired[${typeOf(type)}]` : typeOf(type)] as const;
      });
      if (typed.every(([key]) => isName(key)))
        return `class ${shape.name}(TypedDict):\n${typed.map(([key, type]) => `    ${key}: ${type}`).join('\n') || '    pass'}`;
      return `${shape.name} = TypedDict(\n    "${shape.name}",\n    {\n${typed
        .map(([key, type]) => `        ${text(key)}: ${type},`)
        .join('\n')}\n    },\n)`;
    }
    const used = new Set<string>();
    const lines = shape.fields.map(({ key, type, optional }) => {
      const name = identifier(snakeCase(key), used, {
        fallback: 'field_',
        reserved: RESERVED,
        suffix: '_',
      });
      const missing = optional ? 'None' : '';
      if (style === 'dataclass')
        return `    ${name}: ${typeOf(type, optional)}${missing && ' = None'}${name === key ? '' : `  # ${text(key)}`}`;
      if (name === key) return `    ${name}: ${typeOf(type, optional)}${missing && ' = None'}`;
      usesField = true;
      return `    ${name}: ${typeOf(type, optional)} = Field(${missing && 'default=None, '}alias=${text(key)})`;
    });
    const body = lines.join('\n') || '    pass';
    return style === 'dataclass'
      ? `@dataclass(kw_only=True)\nclass ${shape.name}:\n${body}`
      : `class ${shape.name}(BaseModel):\n${body}`;
  });
  const root =
    model.root.kind === 'object' ? '' : `# The whole document is a ${typeOf(model.root)}.\n\n`;
  const own = [
    ...(style === 'dataclass' ? ['from dataclasses import dataclass'] : []),
    ...(usesDate ? ['from datetime import datetime'] : []),
    ...(typing.size ? [`from typing import ${[...typing].sort().join(', ')}`] : []),
  ].join('\n');
  const other =
    style === 'pydantic' ? `from pydantic import BaseModel${usesField ? ', Field' : ''}` : '';
  return `${[own, other].filter(Boolean).join('\n\n')}\n\n\n${root}${blocks.join('\n\n\n')}\n`;
}
