/** Offers the player when the JSON in a JSON tool turns out to be an animation (ADR-106). */
import { useEffect, useEffectEvent, useState } from 'react';
import { isLottieText } from '../../lib/lottie';
import lottieViewer from '../../registry/tools/lottie-viewer';
import { openInTool } from '../../workspace/handover';
import { buttonClass } from '../../components/ui/variants';
import { Icon } from './Icon';
import { Message, StatusRegion } from './parts';

export function AnimationHint({
  toolName,
  revision,
  getText,
}: {
  toolName: string;
  /** Which input the result belongs to; null while there is none. */
  revision: number | null;
  getText: () => string;
}) {
  const [found, setFound] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const look = useEffectEvent((at: number) => {
    setFailed(false);
    setFound(isLottieText(getText()) ? at : null);
  });
  useEffect(() => {
    if (revision === null) return;
    // After the result is on screen, because a large file takes a moment.
    const timer = window.setTimeout(() => look(revision), 0);
    return () => window.clearTimeout(timer);
  }, [revision]);

  const open = () => {
    openInTool(lottieViewer.slug, { texts: [getText()], from: toolName }).catch(() =>
      setFailed(true),
    );
  };
  return (
    <StatusRegion>
      {revision !== null && found === revision && (
        <Message
          tone="info"
          title="This JSON is an animation"
          actions={
            <button
              type="button"
              className={buttonClass('secondary', 'sm')}
              onClick={open}
              data-action="play-animation"
            >
              <Icon name="play_arrow" size={16} />
              Play it
            </button>
          }
        >
          {failed
            ? `${lottieViewer.name} could not be opened. Check your connection and try again.`
            : `Play it in ${lottieViewer.name}. The file stays on your device.`}
        </Message>
      )}
    </StatusRegion>
  );
}
