import { useState } from 'react';
import { printedWidth } from '../../engines/signature';
import { buttonClass } from '../../components/ui/variants';
import { saveBlob } from '../../workspace/deliver';
import { Icon } from './Icon';
import { OpenFilesIn } from './OpenFilesIn';
import { Announcer, Message, WorkspaceFooter } from './parts';
import { type Signature, SignaturePad, SignaturePicture } from './SignaturePad';

const blobOf = ({ png }: Signature) =>
  new Blob([png as Uint8Array<ArrayBuffer>], { type: 'image/png' });
const size = ({ width, height }: Signature) =>
  `${width} × ${height} px, about ${printedWidth(width)} mm wide at 300 DPI`;

export function SignatureMaker({ name }: { name: string }) {
  const [signature, setSignature] = useState<Signature | null>(null);
  /** A new pad starts empty. */
  const [round, setRound] = useState(0);
  /** What has been drawn so far; a photo goes to `signature` instead. */
  const [drawn, setDrawn] = useState<Signature | null>(null);
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState('');

  function download(made: Signature) {
    saveBlob(blobOf(made), 'signature.png');
    setNote('Downloaded signature.png.');
  }

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={signature || drawn ? 'success' : problem ? 'invalid' : 'empty'}
    >
      {problem && <Message tone="error" role="alert" title={problem} />}
      {!signature ? (
        <div className="flex flex-col items-center gap-sm rounded-md border border-border-strong bg-surface-secondary p-md">
          <SignaturePad
            key={round}
            onDone={(done) => {
              setProblem('');
              setSignature(done);
            }}
            onCancel={() => {
              setDrawn(null);
              setNote('');
              setRound(round + 1);
            }}
            onProblem={(error) =>
              setProblem(error instanceof Error ? error.message : 'The photo could not be read.')
            }
            live={{
              onChange: (next) => {
                setDrawn(next);
                setNote('');
              },
              actions: (
                <button
                  type="button"
                  className={buttonClass('primary', 'md')}
                  disabled={!drawn}
                  onClick={() => drawn && download(drawn)}
                >
                  <Icon name="download" size={18} />
                  Download PNG
                </button>
              ),
            }}
          />
          {drawn && (
            <div className="flex flex-wrap items-center justify-center gap-sm">
              <p className="text-body-sm text-on-surface">{size(drawn)}</p>
              <OpenFilesIn
                toolName={name}
                files={[{ blob: blobOf(drawn), name: 'signature.png' }]}
              />
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-sm rounded-md border border-border bg-surface-secondary p-md">
          {/* The checkered ground shows that the picture has no background. */}
          <div
            className="max-w-full rounded-base border border-border-input bg-image-checker p-sm"
            data-signature-result
          >
            <div className="h-32 max-w-full [&_canvas]:object-contain">
              <SignaturePicture picture={signature.picture} />
            </div>
          </div>
          <p className="text-body-sm text-on-surface">{size(signature)}</p>
          <div className="flex flex-wrap gap-sm">
            <button
              type="button"
              className={buttonClass('primary', 'md')}
              onClick={() => download(signature)}
            >
              <Icon name="download" size={18} />
              Download PNG
            </button>
            <OpenFilesIn
              toolName={name}
              files={[{ blob: blobOf(signature), name: 'signature.png' }]}
            />
            <button
              type="button"
              className={buttonClass('secondary', 'md')}
              onClick={() => {
                setSignature(null);
                setDrawn(null);
                setNote('');
                setRound(round + 1);
              }}
            >
              Start again
            </button>
          </div>
        </div>
      )}
      <p className="text-label-sm text-primary">{note}</p>
      <Announcer message={note} />
      <WorkspaceFooter dataHandlingHref="#limits-and-resource-protection" />
    </section>
  );
}
