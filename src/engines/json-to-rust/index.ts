import type { Engine } from '../../workspace/contracts';
import { generate, JSON_TYPES_CODES, type TypesOptions } from '../json-types/model';
import { writeRust } from '../json-types/rust';

export const RUST_CODES = JSON_TYPES_CODES;

export const engine: Engine<TypesOptions | undefined> = (input, options, ctx) =>
  generate(input, { ...options, dates: false }, ctx, writeRust);
