import { chartEngine } from '../chart-shared';

export const engine = chartEngine({ type: 'bar', showValues: true });

/** Every message this tool can give; its page explains them. */
export const BAR_CHART_CODES = [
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
  'CHART_TOO_MANY_COLUMNS',
  'CHART_NEGATIVE_SHARES',
  'CHART_VALUES_HIDDEN',
  'CHART_TOO_MANY_ROWS',
] as const;
