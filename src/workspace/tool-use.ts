/**
 * Whether a visitor got a result out of a tool (ADR-126). This module only knows where the input came
 * from (nowhere yet, our sample, or the visitor) and says that a result was taken. It never sees the
 * input or the result. src/client/tool-use.ts decides what counts, src/client/analytics.ts reports it.
 */
export type InputSource = 'none' | 'sample' | 'own';

/** Sent on `window` when a result was copied, downloaded or passed on to another tool. */
export const RESULT_TAKEN_EVENT = 'cdt-result-taken';

/** Sent on `window` when a use counts, with the ID of the tool as its detail. */
export const TOOL_USED_EVENT = 'cdt-tool-used';

let source: InputSource = 'none';
export const inputSource = (): InputSource => source;
export const setInputSource = (next: InputSource): void => {
  source = next;
};

export function resultTaken(): void {
  window.dispatchEvent(new Event(RESULT_TAKEN_EVENT));
}
