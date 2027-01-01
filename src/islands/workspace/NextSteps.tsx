/** The next tools for a result, in sight under it; the menu "More" has them too (ADR-127). */
import { buttonClass } from '../../components/ui/variants';
import type { OpenTarget } from '../../workspace/handover';
import { Disclosure } from './parts';

/** What the next tool does with the result, in a few words. Other tools show their name. */
const VERBS: Readonly<Record<string, string>> = {
  'json-diff': 'Compare',
  'text-diff': 'Compare text',
  'json-minifier': 'Minify',
  'json-to-excel': 'Turn into Excel',
  'json-viewer': 'View as a tree',
  'chart-maker': 'Make a chart',
};
/** For JSON results, unless the tool has its own choice. */
const AFTER_JSON = ['json-diff', 'json-minifier', 'json-to-excel'];
const AFTER: Readonly<Record<string, readonly string[]>> = {
  'csv-to-json': ['json-viewer', 'json-diff', 'chart-maker'],
};

/** Three at most: the chosen ones first, then the first of the list. */
export function nextSteps(toolId: string, targets: readonly OpenTarget[]): OpenTarget[] {
  const chosen = AFTER[toolId] ?? AFTER_JSON;
  const first = chosen.flatMap((slug) => targets.filter((t) => t.slug === slug));
  return [...first, ...targets.filter((t) => !first.includes(t))].slice(0, 3);
}

export function NextSteps({
  toolId,
  targets,
  onOpen,
}: {
  toolId: string;
  targets: readonly OpenTarget[];
  onOpen: (target: OpenTarget) => void;
}) {
  const shown = nextSteps(toolId, targets);
  return (
    <div
      role="group"
      aria-label="Use this result"
      className="flex flex-wrap items-center gap-sm max-lg:w-full lg:ml-auto"
      data-next-steps
    >
      <span className="text-label-lg text-on-surface max-sm:w-full">Use this result:</span>
      {shown.map((target) => (
        <button
          key={target.slug}
          type="button"
          className={buttonClass('neutral', 'sm')}
          data-accent
          title={`Open in ${target.name}`}
          onClick={() => onOpen(target)}
        >
          {VERBS[target.slug] ?? target.name}
        </button>
      ))}
      {targets.length > shown.length && (
        <Disclosure
          variant="ghost"
          className="text-primary [&>summary]:text-primary"
          panelClassName="right-0 bottom-full flex max-h-80 w-56 flex-col items-stretch overflow-y-auto p-xs max-lg:right-auto max-lg:left-0"
          label="More tools"
        >
          {targets.map((target) => (
            <button
              key={target.slug}
              type="button"
              className={`${buttonClass('ghost', 'sm')} w-full justify-start`}
              onClick={() => onOpen(target)}
            >
              {target.name}
            </button>
          ))}
        </Disclosure>
      )}
    </div>
  );
}
