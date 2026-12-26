import { useLayoutEffect, useRef, useState, type RefObject } from 'react';

// Start in the Play gesture. Keep a single media element across retries so the
// player can hear the rest of the score even on a series of very short runs.
export function useGameMusic(stage: RefObject<HTMLButtonElement | null>, enabled: boolean, running: boolean) {
  const soundtrack = useRef<HTMLAudioElement>(null);
  const level = 0.65;
  const [failed, setFailed] = useState(false);
  useLayoutEffect(() => {
    const audio = soundtrack.current!;
    audio.volume = 0;
    return () => audio.pause();
  }, []);

  useLayoutEffect(() => {
    const audio = soundtrack.current!;
    const board = stage.current!;
    let frame = 0,
      active = true;
    const silence = () => {
      cancelAnimationFrame(frame);
      audio.pause();
      audio.volume = 0;
    };
    const fade = (target: number, ms: number) => {
      cancelAnimationFrame(frame);
      const start = performance.now(),
        from = audio.volume;
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / ms));
        audio.volume = from + (target - from) * t * t * (3 - 2 * t);
        if (t < 1) frame = requestAnimationFrame(step);
        else if (!target) audio.pause();
      };
      frame = requestAnimationFrame(step);
    };
    const play = () => {
      if (!active || !enabled || !running || document.hidden || !audio.paused) return;
      if (audio.error) audio.load();
      // Let the first piano attack through as soon as the stream opens.
      const initial = audio.currentTime === 0;
      if (initial) audio.volume = level * 0.72;
      void audio
        .play()
        .then(() => {
          if (active) {
            setFailed(false);
            fade(level, initial ? 95 : 245);
          }
        })
        .catch((error: DOMException) => {
          if (active && error.name !== 'AbortError') setFailed(true);
        });
    };
    const visibility = () => {
      if (document.hidden) silence();
      else play();
    };
    const unavailable = () => {
      if (enabled && running) setFailed(true);
    };
    audio.addEventListener('error', unavailable);
    if (!enabled || document.hidden) silence();
    else if (!running) {
      if (!audio.paused) fade(0, 280);
    } else if (audio.paused) play();
    else fade(level, 245);
    // Browsers can require a second gesture if the game was lazy-loaded.
    board.addEventListener('pointerdown', play);
    board.addEventListener('keydown', play);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      board.removeEventListener('pointerdown', play);
      board.removeEventListener('keydown', play);
      document.removeEventListener('visibilitychange', visibility);
      audio.removeEventListener('error', unavailable);
    };
  }, [stage, enabled, running]);
  return { soundtrack, musicError: failed && enabled && running };
}
