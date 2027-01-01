/** "Open in" for tools that make files: the next tool starts with the result (ADR-102). */
import { useState, type ReactNode } from 'react';
import { buttonClass } from '../../components/ui/variants';
import { getTargets, openInTool, type OpenTarget } from '../../workspace/handover';
import { saveBlob } from '../../workspace/deliver';
import { resultTaken } from '../../workspace/tool-use';
import { Icon } from './Icon';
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

/** The first of the next tools, where a tall column has room for them. The menu has them all. */
export const NextTools = (props: {
  title: string;
  targets: readonly OpenTarget[];
  disabled?: boolean | undefined;
  onOpen: (target: OpenTarget) => void;
}) => (
  <div className="cdt-next-list" role="group" aria-label={props.title}>
    <p className="text-label-lg text-on-surface">{props.title}</p>
    {props.targets.slice(0, 10).map((target) => (
      <button
        key={target.slug}
        type="button"
        disabled={props.disabled}
        className="cdt-next-tool"
        onClick={() => props.onOpen(target)}
      >
        {target.name}
        <Icon name="arrow_forward" size={16} />
      </button>
    ))}
  </div>
);

export function OpenFilesIn(props: Props) {
  const [targets] = useState(getTargets);
  const [problem, setProblem] = useState('');
  const several = 'files' in props && props.files.length > 1;
  const shown = targets.filter((t) => !several || !t.single);
  if (shown.length === 0) return null;

  function open(target: OpenTarget) {
    setProblem('');
    const send = (files: readonly File[]) => {
      resultTaken();
      openInTool(target.slug, { texts: [], files, from: props.toolName }).catch(() =>
        setProblem(`${target.name} could not be opened. Check your connection and try again.`),
      );
    };
    if ('files' in props) send(props.files.map(({ blob, name }) => asFile(blob, name)));
    else props.make((blob, name) => send([asFile(blob, name)]));
  }
  // Shown only where the column has room left (ADR-123). The menu below it has every tool.
  const column = (menu: ReactNode) =>
    props.isWide ? (
      <div className="cdt-next">
        <NextTools
          title="Continue with this file in"
          targets={shown}
          disabled={props.disabled}
          onOpen={open}
        />
        {menu}
      </div>
    ) : (
      menu
    );
  const label = props.isWide ? (
    <>
      <span className="cdt-next-alone">Open in another tool</span>
      <span className="cdt-next-more">More tools</span>
    </>
  ) : (
    <span className="max-[24.375rem]:sr-only">Open in</span>
  );
  if (props.disabled)
    return column(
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
      </span>,
    );
  return (
    <>
      {column(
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
        </Disclosure>,
      )}
      {problem && (
        <p role="alert" className="basis-full text-body-sm text-error-fg">
          {problem}
        </p>
      )}
    </>
  );
}
