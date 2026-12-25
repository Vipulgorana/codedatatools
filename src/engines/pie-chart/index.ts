import { chartEngine } from '../chart-shared';

export const engine = chartEngine({ type: 'pie', shape: 'standard' });

/** Every message this tool can give; its page explains them. */
export const PIE_CHART_CODES = [
  'CHART_EMPTY',
  'CHART_FILE_UNREADABLE',
  'CHART_SHEET_NOT_FOUND',
  'CHART_OTHER_SHEETS',
  'CHART_TEXT_BROKEN',
  'CHART_JSON_INVALID',
  'CHART_JSON_NO_ROWS',
  'CHART_CSV_INVALID',
  'CHART_TOO_LARGE',
  'CHART_ROW_LIMIT',
  'CHART_NO_NUMBERS',
  'CHART_NOTHING_SELECTED',
  'CHART_NOT_A_NUMBER',
  'CHART_COUNTED_ROWS',
  'CHART_ROWS_COMBINED',
  'CHART_NEGATIVE_SLICES',
  'CHART_SMALL_SLICES',
] as const;
