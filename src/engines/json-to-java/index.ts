import type { Engine } from '../../workspace/contracts';
import { writeJava, type JavaOptions } from '../json-types/java';
import { generate, JSON_TYPES_CODES } from '../json-types/model';

export const JAVA_CODES = JSON_TYPES_CODES;

// Jackson and Gson read OffsetDateTime only with an extra module, so dates stay text by default.
export const engine: Engine<JavaOptions | undefined> = (input, options, ctx) =>
  generate(input, { ...options, dates: options?.dates === true }, ctx, (model) =>
    writeJava(model, options ?? {}),
  );
