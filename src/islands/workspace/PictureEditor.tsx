/** One image with boxes on it, for cropping and for hiding parts (ADR-086). */
import { useRef, useState, type ReactNode } from 'react';
import { defaultOutput, outputName, type OutputFormat } from '../../engines/image-output';
import { saveBlob } from '../../workspace/deliver';
import { useProvidedFiles } from './hooks';
import { ChooseButton, DropArea, DropHint, NoUpload } from './ImageInput';
import {
  canWriteWebp,
  drawImage,
  encodeCanvas,
  freeCanvas,
  ImageProblem,
  readImage,
  sampleImage,
  type ReadImage,
} from './imageCanvas';
import { loadRasterImage } from './ImagePreview';
import { asFile, type Deliver, isDownload, OpenFilesIn } from './OpenFilesIn';
import { Announcer, Message, ToolbarButton, WorkspaceFooter } from './parts';

export interface Picture {
  id: number;
  name: string;
  read: ReadImage;
  image: HTMLImageElement;
  width: number;
  height: number;
}

const MAX_BYTES = 50_000_000;
const messageOf = (error: unknown) =>
  error instanceof ImageProblem
    ? error.message
    : 'Your browser could not read this image. The file may be damaged.';

export function usePictureEditor(onOpen: (picture: Picture | null) => void) {
  const [picture, setPicture] = useState<Picture | null>(null);
  const [problem, setProblem] = useState('');
  const [said, setSaid] = useState('');
  const [isBusy, setBusy] = useState(false);
  const count = useRef(0);
  useProvidedFiles(() => (picture ? [asFile(picture.read.file, picture.name)] : []));

  async function open([file]: readonly File[]) {
    if (!file) return;
    setProblem('');
    setSaid('');
    try {
      const read = await readImage(file, MAX_BYTES);
      const image = await loadRasterImage(read.file);
      const next = {
        id: ++count.current,
        name: file.name || 'pasted-image',
        read,
        image,
        width: image.naturalWidth,
        height: image.naturalHeight,
      };
      setPicture(next);
      onOpen(next);
    } catch (error) {
      setProblem(messageOf(error));
    }
  }
  function clear() {
    setPicture(null);
    setProblem('');
    setSaid('');
    onOpen(null);
  }
  /** Draws with `draw` and delivers the result in the format of the original. */
  async function save(
    draw: (source: Picture) => HTMLCanvasElement,
    suffix: string,
    deliver: Deliver = saveBlob,
  ) {
    if (!picture || isBusy) return;
    setBusy(true);
    setProblem('');
    setSaid('');
    try {
      const { format } = picture.read.info;
      const output: OutputFormat = defaultOutput(format, canWriteWebp());
      const canvas = draw(picture);
      const file = await encodeCanvas(canvas, output, 0.93).finally(() => freeCanvas(canvas));
      const name = outputName(picture.name, output, suffix);
      deliver(file, name);
      if (isDownload(deliver)) setSaid(`Downloaded ${name}.`);
    } catch (error) {
      setProblem(messageOf(error));
    } finally {
      setBusy(false);
    }
  }
  return { picture, problem, said, setSaid, isBusy, open, clear, save };
}

/** The whole picture on a new canvas. */
export const drawWhole = ({ image, width, height, read }: Picture) =>
  drawImage(image, { width, height, fill: read.info.format === 'jpeg' ? '#ffffff' : null });

export function PictureEditorShell(props: {
  name: string;
  editor: ReturnType<typeof usePictureEditor>;
  onSave: (deliver?: Deliver) => void;
  /** Why nothing can be saved yet. */
  waitsFor?: string | null;
  controls: ReactNode;
  children: (picture: Picture) => ReactNode;
}) {
  const { editor, waitsFor } = props;
  const { picture, problem, said } = editor;
  const choose = useRef<HTMLButtonElement>(null);
  return (
    <section
      aria-label={`${props.name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={editor.isBusy ? 'running' : picture ? 'success' : problem ? 'invalid' : 'empty'}
    >
      <div className="cdt-card" data-empty={!picture || undefined}>
        <div
          role="group"
          aria-label="Image actions"
          className="cdt-card-actions flex flex-wrap items-center gap-sm bg-surface-secondary p-sm"
        >
          <ChooseButton
            label={picture ? 'Choose another image' : 'Choose image'}
            shortLabel={picture ? 'Choose another' : undefined}
            isAgain={picture !== null}
            multiple={false}
            onFiles={(files) => void editor.open(files)}
            buttonRef={choose}
          />
          <ToolbarButton
            variant={picture && !waitsFor ? 'primary' : 'secondary'}
            icon="download"
            disabled={!picture || !!waitsFor || editor.isBusy}
            reason={waitsFor ?? 'no image yet'}
            onClick={() => props.onSave()}
          >
            Download
          </ToolbarButton>
          {picture && (
            <OpenFilesIn
              toolName={props.name}
              make={props.onSave}
              disabled={!!waitsFor || editor.isBusy}
              reason={waitsFor ?? 'the image is being made'}
            />
          )}
          {picture ? (
            <ToolbarButton
              variant="danger"
              iconOnPhone
              icon="delete"
              onClick={() => {
                editor.clear();
                choose.current?.focus();
              }}
            >
              Clear
            </ToolbarButton>
          ) : (
            <ToolbarButton
              variant="neutral"
              icon="image"
              onClick={() => void sampleImage().then((file) => editor.open([file]))}
            >
              Try a sample
            </ToolbarButton>
          )}
        </div>
        {picture && (
          <div className="flex flex-wrap items-center gap-md bg-surface-secondary px-md py-xs">
            {props.controls}
          </div>
        )}
        <div className="cdt-stack">
          {problem && <Message tone="error" role="alert" title={problem} />}
          {said && <Message tone="success" title={said} />}
          <Announcer message={said} />
          <DropArea onFiles={(files) => void editor.open(files)}>
            {picture ? (
              <div className="flex flex-col gap-sm p-md">{props.children(picture)}</div>
            ) : (
              <DropHint several={false} />
            )}
          </DropArea>
        </div>
        {!picture && <NoUpload />}
      </div>
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
