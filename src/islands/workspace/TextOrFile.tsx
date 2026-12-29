import { formatBytes } from '../../workspace/format';
import { buttonClass } from '../../components/ui/variants';

/** A longer text makes a text box slow, so a file above this is named instead of shown. */
const TEXT_BOX_MAX = 1_000_000;

export interface OpenedFile {
  name: string;
  size: number;
}

/** The text of a viewer in a box to edit, or the name of the large file that it came from. */
export function TextOrFile(props: {
  label: string;
  text: string;
  file: OpenedFile | undefined;
  onText: (text: string) => void;
  onClose: () => void;
}) {
  const { file } = props;
  if (file && file.size > TEXT_BOX_MAX)
    return (
      <div className="flex flex-wrap items-center gap-md" data-opened-file>
        <p className="min-w-0 text-body-md wrap-anywhere text-on-surface">
          <strong>{file.name}</strong>, {formatBytes(file.size)}
        </p>
        <button type="button" className={buttonClass('secondary', 'sm')} onClick={props.onClose}>
          Close file
        </button>
      </div>
    );
  return (
    <label className="flex flex-col gap-xs text-label-md text-on-surface-secondary">
      {props.label}
      <textarea
        value={props.text}
        rows={6}
        spellCheck={false}
        className="resize-y rounded-base border border-border-input bg-surface px-md py-xs font-mono text-body-sm text-on-surface"
        onChange={(e) => props.onText(e.target.value)}
      />
    </label>
  );
}
