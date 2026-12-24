import type { Engine } from '../../workspace/contracts';
import { writePython, type PythonOptions } from '../json-types/python';
import { generate, JSON_TYPES_CODES } from '../json-types/model';

export const PYTHON_CODES = JSON_TYPES_CODES;

export const engine: Engine<PythonOptions | undefined> = (input, options, ctx) =>
  generate(input, options ?? {}, ctx, (model) => writePython(model, options ?? {}));
