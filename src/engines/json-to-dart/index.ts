import type { Engine } from '../../workspace/contracts';
import { writeDart } from '../json-types/dart';
import { generate, JSON_TYPES_CODES, type TypesOptions } from '../json-types/model';

export const DART_CODES = JSON_TYPES_CODES;

export const engine: Engine<TypesOptions | undefined> = (input, options, ctx) =>
  generate(input, options ?? {}, ctx, writeDart);
