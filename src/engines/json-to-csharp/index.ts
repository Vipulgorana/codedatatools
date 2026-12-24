import type { Engine } from '../../workspace/contracts';
import { writeCSharp, type CSharpOptions } from '../json-types/csharp';
import { generate, JSON_TYPES_CODES } from '../json-types/model';

export const CSHARP_CODES = JSON_TYPES_CODES;

export const engine: Engine<CSharpOptions | undefined> = (input, options, ctx) =>
  generate(input, options ?? {}, ctx, (model) => writeCSharp(model, options ?? {}));
