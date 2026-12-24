import { useState } from 'react';
import type { WordCountMetrics } from '../../engines/word-count';

/** The words used most, as a table with bars. */
export function TopWords({ metrics }: { metrics: WordCountMetrics }) {
  const [skipCommon, setSkipCommon] = useState(true);
  const list = skipCommon ? metrics.topWordsWithoutCommon : metrics.topWords;
  const most = list[0]?.count ?? 1;
  return (
    <div className="flex flex-col gap-xs" data-top-words>
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <h3 className="text-label-md text-on-surface">Most used words</h3>
        <label className="inline-flex min-h-control cursor-pointer items-center gap-sm text-label-md text-on-surface select-none">
          <input
            type="checkbox"
            className="cdt-switch"
            checked={skipCommon}
            onChange={(e) => setSkipCommon(e.target.checked)}
          />
          Leave out common English words
        </label>
      </div>
      {list.length === 0 ? (
        <p className="text-body-sm text-on-surface-secondary">No words left to list.</p>
      ) : (
        <table className="w-full text-body-sm text-on-surface">
          <thead className="sr-only">
            <tr>
              <th scope="col">Word</th>
              <th scope="col">Times used</th>
            </tr>
          </thead>
          <tbody>
            {list.map(({ word, count }) => (
              <tr key={word} className="border-t border-border">
                <th scope="row" className="py-xs pr-sm text-left font-normal wrap-anywhere">
                  {word}
                </th>
                <td className="w-1/2 py-xs">
                  <span className="flex items-center gap-sm">
                    <progress
                      aria-hidden="true"
                      className="cdt-bar h-2 flex-1"
                      max={most}
                      value={count}
                    />
                    <span className="w-14 text-right font-mono text-mono-sm tabular-nums">
                      {count.toLocaleString('en-US')}
                    </span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
