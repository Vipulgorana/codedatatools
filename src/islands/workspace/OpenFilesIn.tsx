/** "Open in" for tools that make files: the next tool starts with the result (ADR-102). */
import { useState } from 'react';
import { buttonClass } from '../../components/ui/variants';
import { getTargets, openInTool, type OpenTarget } from '../../workspace/handover';
import { Icon } from './Icon';
import { saveBlob } from './imageCanvas';
import { Disclosure, ToolbarButton } from './parts';

/** Where a finished file goes: to the downloads, or to the next tool. */
export type Deliver = (blob: Blob, name: string) => void;
export const isDownload = (deliver: Deliver): boolean => deliver === saveBlob;

export const asFile = (blob: Blob, name: string): File =>
  new File([blob], name, { type: blob.type });

interface Common {
  toolName: string;
  disabled?: boolean;
  /** Why it cannot be used yet. */
  reason?: string;
  /** In a side column there is room for the whole name. */
  isWide?: boolean;
}
/** Either the files are there already, or `make` makes one and gives it to `deliver`. */
type Props = Common &
  ({ files: readonly { blob: Blob; name: string }[] } | { make: (deliver: Deliver) => void });

export function OpenFilesIn(props: Props) {
  const [targets] = useState(getTargets);
  const [problem, setProblem] = useState('');
  const several = 'files' in props && props.files.length > 1;
  const shown = targets.filter((t) => !several || !t.single);
  if (shown.length === 0) return null;

  function open(target: OpenTarget) {
    setProblem('');
    const send = (files: readonly File[]) => {
      openInTool(target.slug, { texts: [], files, from: props.toolName }).catch(() =>
        setProblem(`${target.name} could not be opened. Check your connection and try again.`),
      );
    };
    if ('files' in props) send(props.files.map(({ blob, name }) => asFile(blob, name)));
    else props.make((blob, name) => send([asFile(blob, name)]));
  }
  const label = props.isWide ? (
    'Open in another tool'
  ) : (
    <span className="max-[24.375rem]:sr-only">Open in</span>
  );
  if (props.disabled)
    return (
      <span data-open-in className="inline-flex">
        <ToolbarButton
          icon="arrow_forward"
          variant="tonal"
          onClick={() => undefined}
          disabled
          reason={props.reason ?? 'no result yet'}
        >
          {label}
        </ToolbarButton>
      </span>
    );
  return (
    <>
      <Disclosure
        variant="tonal"
        panelClassName={`left-0 flex max-h-80 flex-col overflow-y-auto p-xs w-60`}
        label={
          <>
            <Icon name="arrow_forward" size={16} />
            {label}
          </>
        }
      >
        {shown.map((target) => (
          <button
            key={target.slug}
            type="button"
            className={`${buttonClass('ghost', 'sm')} w-full justify-start`}
            onClick={() => open(target)}
          >
            {target.name}
          </button>
        ))}
      </Disclosure>
      {problem && (
        <p role="alert" className="basis-full text-body-sm text-error-fg">
          {problem}
        </p>
      )}
    </>
  );
}
