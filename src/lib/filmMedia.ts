interface ConnectionHints {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
}

interface MediaNavigator extends Navigator {
  connection?: ConnectionHints;
  deviceMemory?: number;
}

export interface FilmSource {
  src: string;
  poster: string;
  bufferSeconds: number;
}

export function filmConnection() {
  return (navigator as MediaNavigator).connection;
}

export function selectFilmSource(): FilmSource {
  const device = navigator as MediaNavigator;
  const connection = filmConnection();
  const portrait = matchMedia('(orientation: portrait)').matches;
  const lite = Math.min(innerWidth, innerHeight) <= 760
    || (device.deviceMemory !== undefined && device.deviceMemory <= 4)
    || (device.hardwareConcurrency > 0 && device.hardwareConcurrency <= 4)
    || connection?.saveData
    || (connection?.effectiveType !== undefined && connection.effectiveType !== '4g')
    || (connection?.downlink !== undefined && connection.downlink < 3);
  const stem = 'latin-intro' + (portrait ? '-mobile' : '');
  const assets = import.meta.env.BASE_URL + 'assets/';
  return {
    src: assets + stem + (lite ? '-lite' : '-web') + '.mp4',
    poster: assets + stem + '-poster.webp',
    bufferSeconds: lite ? 4 : 3,
  };
}

export function filmBufferAhead(video: HTMLVideoElement) {
  for (let index = 0; index < video.buffered.length; index++) {
    if (video.buffered.start(index) <= video.currentTime + .05 && video.buffered.end(index) > video.currentTime) {
      return video.buffered.end(index) - video.currentTime;
    }
  }
  return 0;
}

export function waitForFilmBuffer(video: HTMLVideoElement, seconds: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const events = ['progress', 'canplay', 'loadeddata', 'loadedmetadata', 'seeked'];
    const started = performance.now();
    let timer: number | undefined;
    const cleanup = () => {
      clearTimeout(timer);
      events.forEach(event => video.removeEventListener(event, check));
      video.removeEventListener('error', failed);
      signal.removeEventListener('abort', aborted);
    };
    const aborted = () => { cleanup(); reject(new DOMException('Playback cancelled', 'AbortError')); };
    const failed = () => { cleanup(); reject(video.error ?? new Error('Film unavailable')); };
    const check = () => {
      clearTimeout(timer);
      if (signal.aborted) { aborted(); return; }
      if (video.error) { failed(); return; }
      const remaining = Number.isFinite(video.duration) ? Math.max(0, video.duration - video.currentTime) : seconds;
      const prepared = video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA && filmBufferAhead(video) >= Math.min(seconds, remaining) - .05;
      // Some browsers wait for play() before fetching beyond metadata.
      if (prepared || performance.now() - started >= 5000) {
        cleanup(); resolve(); return;
      }
      timer = window.setTimeout(check, 200);
    };
    events.forEach(event => video.addEventListener(event, check));
    video.addEventListener('error', failed);
    signal.addEventListener('abort', aborted, { once: true });
    check();
  });
}
