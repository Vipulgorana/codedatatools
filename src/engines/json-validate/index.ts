import type { Engine } from '../../workspace/contracts';
import { JSON_SYNTAX_ERROR_CODES, JSON_WARNING_CODES, scanJson } from '../json-shared/scan';

export const JSON_VALIDATOR_ERROR_CODES = [...JSON_SYNTAX_ERROR_CODES, 'INPUT_TOO_LARGE'] as const;
export const JSON_VALIDATOR_WARNING_CODES = JSON_WARNING_CODES;

export const VALIDATE_MAX_DEPTH = 100_000;

export const engine: Engine = (input, _options, ctx) =>
  scanJson(input, { mode: 'validate', maxDepth: VALIDATE_MAX_DEPTH }, ctx);
