/**
 * Records a video again with the browser's own recorder, at its normal speed. The picture goes
 * through a canvas, so that it can be resized. Nothing leaves the page.
 */
import type { VideoPlan } from '../../engines/video-edit';
import { makeCanvas } from './imageCanvas';

const once = (target: EventTarget, type: string) =>
  new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(type)), 15_000);
    target.addEventListener(
      type,
      () => {
        window.clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });

/** Must be called from a press on a button, which lets the page play sound. */
export async function recordVideo(
  url: string,
  plan: VideoPlan,
  mime: string,
  signal: AbortSignal,
  progress: (share: number) => void,
): Promise<Blob> {
  const video = document.createElement('video');
  video.playsInline = true;
  video.preload = 'auto';
  video.muted = plan.audioBits === 0;
  video.src = url;
  // The sound goes to the recorder and not to the speakers.
  const audio = plan.audioBits ? new AudioContext() : null;
  // Safari on a phone starts sound only during the press itself, so this cannot wait for anything.
  void audio?.resume();
  const sound = audio?.createMediaStreamDestination();
  if (audio && sound) audio.createMediaElementSource(video).connect(sound);
  const { canvas, context } = makeCanvas(plan.width, plan.height);
  const stream = canvas.captureStream(30);
  const hidden = () => {
    if (document.hidden) {
      video.pause();
      if (recorder?.state === 'recording') recorder.pause();
    } else if (recorder?.state === 'paused') {
      recorder.resume();
      void video.play();
    }
  };
  let recorder: MediaRecorder | undefined;
  let frame = 0;
  try {
    // Playing at once keeps the permission of the press, which waiting would lose.
    await video.play();
    video.pause();
    if (Math.abs(video.currentTime - plan.from) > 0.01) {
      const there = once(video, 'seeked');
      video.currentTime = plan.from;
      await there;
    }
    for (const track of sound?.stream.getAudioTracks() ?? []) stream.addTrack(track);
    recorder = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: plan.videoBits,
      ...(plan.audioBits ? { audioBitsPerSecond: plan.audioBits } : {}),
    });
    const parts: Blob[] = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    const stopped = once(recorder, 'start').then(
      () =>
        new Promise<void>((resolve, reject) => {
          (recorder as MediaRecorder).onstop = () => resolve();
          (recorder as MediaRecorder).onerror = () => reject(new Error('record'));
        }),
    );
    const draw = () => {
      context.drawImage(video, 0, 0, plan.width, plan.height);
      progress((video.currentTime - plan.from) / (plan.to - plan.from));
      if (signal.aborted || video.ended || video.currentTime >= plan.to) {
        if (recorder && recorder.state !== 'inactive') recorder.stop();
        video.pause();
      } else frame = requestAnimationFrame(draw);
    };
    context.drawImage(video, 0, 0, plan.width, plan.height);
    recorder.start(500);
    document.addEventListener('visibilitychange', hidden);
    await video.play();
    draw();
    await stopped;
    if (signal.aborted) throw new Error('aborted');
    return new Blob(parts, { type: mime.split(';')[0] as string });
  } finally {
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', hidden);
    video.pause();
    video.removeAttribute('src');
    video.load();
    for (const track of stream.getTracks()) track.stop();
    void audio?.close();
    canvas.width = canvas.height = 0;
  }
}
