import { useState } from 'react';
import { printedWidth } from '../../engines/signature';
import { buttonClass } from '../../components/ui/variants';
import { saveBlob } from '../../workspace/deliver';
import { Icon } from './Icon';
import { OpenFilesIn } from './OpenFilesIn';
import { Announcer, Message, WorkspaceFooter } from './parts';
import { type Signature, SignaturePad, SignaturePicture } from './SignaturePad';

export function SignatureMaker({ name }: { name: string }) {
  const [signature, setSignature] = useState<Signature | null>(null);
  /** A new pad starts empty. */
  const [round, setRound] = useState(0);
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState('');

  return (
    <section
      aria-label={`${name} workspace`}
      className="flex flex-col gap-md"
      data-workspace
      data-status={signature ? 'success' : problem ? 'invalid' : 'empty'}
    >
      {problem && <Message tone="error" role="alert" title={problem} />}
      {!signature ? (
        <div className="flex justify-center rounded-md border border-border bg-surface-secondary p-md">
          <SignaturePad
            key={round}
            onDone={(done) => {
              setProblem('');
              setSignature(done);
            }}
            onCancel={() => setRound(round + 1)}
            onProblem={(error) =>
              setProblem(error instanceof Error ? error.message : 'The photo could not be read.')
            }
          />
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
          <p className="text-body-sm text-on-surface">
            {signature.width} × {signature.height} px, about {printedWidth(signature.width)} mm wide
            at 300 DPI
          </p>
          <div className="flex flex-wrap gap-sm">
            <button
              type="button"
              className={buttonClass('primary', 'md')}
              onClick={() => {
                saveBlob(
                  new Blob([signature.png as Uint8Array<ArrayBuffer>], { type: 'image/png' }),
                  'signature.png',
                );
                setNote('Downloaded signature.png.');
              }}
            >
              <Icon name="download" size={18} />
              Download PNG
            </button>
            <OpenFilesIn
              toolName={name}
              files={[
                {
                  blob: new Blob([signature.png as Uint8Array<ArrayBuffer>], { type: 'image/png' }),
                  name: 'signature.png',
                },
              ]}
            />
            <button
              type="button"
              className={buttonClass('secondary', 'md')}
              onClick={() => {
                setSignature(null);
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
