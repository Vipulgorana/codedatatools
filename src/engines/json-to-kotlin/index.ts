import type { Engine } from '../../workspace/contracts';
import { writeKotlin, type KotlinOptions } from '../json-types/kotlin';
import { generate, JSON_TYPES_CODES } from '../json-types/model';

export const KOTLIN_CODES = JSON_TYPES_CODES;

export const engine: Engine<KotlinOptions | undefined> = (input, options, ctx) =>
  generate(input, options ?? {}, ctx, (model) => writeKotlin(model, options ?? {}));
