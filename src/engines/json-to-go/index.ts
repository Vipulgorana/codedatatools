import type { Engine } from '../../workspace/contracts';
import { writeGo } from '../json-types/go';
import { generate, JSON_TYPES_CODES, type TypesOptions } from '../json-types/model';

export const GO_CODES = JSON_TYPES_CODES;

export const engine: Engine<TypesOptions | undefined> = (input, options, ctx) =>
  generate(input, options ?? {}, ctx, writeGo);
