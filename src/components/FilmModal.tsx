import React, { useEffect, useRef, useState, useCallback } from 'react';
import { FILM_CAPTIONS, FILM_CHAPTERS, FILM_DURATION } from '../data/quotes';
import {
  IconPlay,
  IconPause,
  IconSound,
  IconMuted,
  IconExpand,
  IconContract,
  IconSettings,
  IconClose,
  IconArrow,
} from './Icons';
import './Film.css';
import './FilmLaunch.css';

interface FilmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCredits: () => void;
}

export const FilmModal: React.FC<FilmModalProps> = ({ isOpen, ...props }) =>
  isOpen ? <FilmPlayer {...props} /> : null;

const FilmPlayer: React.FC<Omit<FilmModalProps, 'isOpen'>> = ({
  onClose,
  onOpenCredits,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const captionsRef = useRef<HTMLTrackElement>(null);
  const launchButtonRef = useRef<HTMLButtonElement>(null);
  const settingsButtonRef = useRef<HTMLButtonElement>(null);

  const [filmSource] = useState(() => import.meta.env.BASE_URL + 'assets/' +
    (matchMedia('(orientation: portrait)').matches ? 'latin-intro-mobile.mp4' : 'latin-intro.mp4'));
  const [mode, setMode] = useState<'launch' | 'playing' | 'paused' | 'ended'>('launch');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(FILM_DURATION);
  const [volume, setVolume] = useState(100);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'playback' | 'chapters'>('playback');
  const [controlsVisible, setControlsVisible] = useState(true);
  const [captionsVisible, setCaptionsVisible] = useState(false);
  const [playbackError, setPlaybackError] = useState('');
  const hideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.body.classList.add('film-open');
    launchButtonRef.current?.focus({ preventScroll: true });
    if (captionsRef.current) captionsRef.current.track.mode = 'disabled';
    return () => {
      document.body.classList.remove('film-open');
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  const formatTime = (secs: number) => {
    const s = Math.max(0, Math.floor(Number.isFinite(secs) ? secs : 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  const showControlsTemporarily = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (mode === 'playing' && !settingsOpen) {
      hideTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, 2600);
    }
  }, [mode, settingsOpen]);

  const handlePlay = useCallback(async (startTime?: number) => {
    const video = videoRef.current;
    if (!video) return;
    setPlaybackError('');
    if (video.error) video.load();
    if (startTime !== undefined || video.ended) video.currentTime = startTime ?? 0;
    try {
      await video.play();
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setMode('launch');
      setPlaybackError('La lecture a échoué. Réessaie de lancer le film.');
    }
  }, []);

  // The user already requested playback from the home page. Keep a second
  // launch action available if the browser requires another interaction.
  useEffect(() => { void handlePlay(); }, [handlePlay]);

  const handlePause = useCallback(() => {
    if (videoRef.current) videoRef.current.pause();
  }, []);

  const handleTogglePlay = useCallback(() => {
    if (mode === 'playing') handlePause();
    else handlePlay();
  }, [mode, handlePause, handlePlay]);

  const handleToggleSound = useCallback(() => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    if (videoRef.current) {
      if (!newMuted && volume === 0) { setVolume(50); videoRef.current.volume = .5; }
      videoRef.current.muted = newMuted;
    }
    showControlsTemporarily();
  }, [isMuted, volume, showControlsTemporarily]);

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setVolume(val);
    const muted = val === 0;
    setIsMuted(muted);
    if (videoRef.current) {
      videoRef.current.volume = val / 100;
      videoRef.current.muted = muted;
    }
    showControlsTemporarily();
  };

  const handleSeek = useCallback((newTime: number) => {
    const clamped = Math.max(0, Math.min(duration, newTime));
    setCurrentTime(clamped);
    if (videoRef.current) videoRef.current.currentTime = clamped;
    if (mode === 'ended') setMode('paused');
    showControlsTemporarily();
  }, [duration, mode, showControlsTemporarily]);

  const handleSpeedChange = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) videoRef.current.playbackRate = rate;
    showControlsTemporarily();
  };

  const handleToggleCaptions = () => {
    const track = captionsRef.current?.track;
    if (!track) return;
    track.mode = captionsVisible ? 'disabled' : 'showing';
    setCaptionsVisible(!captionsVisible);
    showControlsTemporarily();
  };

  const handleChapterClick = (startTime: number) => {
    setSettingsOpen(false);
    settingsButtonRef.current?.focus();
    void handlePlay(startTime);
  };

  const handleToggleFullscreen = useCallback(async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      const native = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?(): void }) | null;
      native?.webkitEnterFullscreen?.();
    }
    showControlsTemporarily();
  }, [showControlsTemporarily]);

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(document.fullscreenElement === containerRef.current);
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      showControlsTemporarily();
      if (e.key === 'Escape') {
        if (settingsOpen) {
          e.preventDefault();
          setSettingsOpen(false);
          settingsButtonRef.current?.focus();
          return;
        }
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
          return;
        }
        e.preventDefault();
        onClose();
        return;
      }
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (e.target instanceof HTMLInputElement || (e.key === ' ' && e.target instanceof HTMLButtonElement)) return;
      if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowLeft' && mode !== 'launch') {
        e.preventDefault();
        handleSeek(currentTime - 5);
      } else if (e.key === 'ArrowRight' && mode !== 'launch') {
        e.preventDefault();
        handleSeek(currentTime + 5);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        handleToggleSound();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        handleToggleFullscreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    currentTime,
    mode,
    settingsOpen,
    onClose,
    handleSeek,
    handleTogglePlay,
    handleToggleSound,
    handleToggleFullscreen,
    showControlsTemporarily,
  ]);

  useEffect(() => {
    if (mode !== 'playing') return;
    showControlsTemporarily();
  }, [mode, showControlsTemporarily]);

  // Open the list at the current scene, without moving it while the viewer browses.
  useEffect(() => {
    if (settingsOpen && settingsTab === 'chapters') {
      containerRef.current?.querySelector('.latin-film-chapter[aria-current="true"]')
        ?.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }, [settingsOpen, settingsTab]);

  const currentChapter = FILM_CHAPTERS.find(
    (c) => currentTime >= c.start && currentTime < c.end
  );

  return (
    <div
      ref={containerRef}
      className={`latin-film ${mode === 'launch' ? 'is-launch' : ''} ${
        mode === 'ended' ? 'has-ended' : ''
      } ${!controlsVisible && mode === 'playing' ? 'is-controls-hidden' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="LATIN — le film"
      tabIndex={-1}
      onPointerMove={showControlsTemporarily}
      onFocus={showControlsTemporarily}
      onKeyDown={(event) => {
        if (event.key !== 'Tab') return;
        const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('a[href], button, input'))
          .filter((control) => control.getClientRects().length > 0);
        const edge = event.shiftKey ? controls.at(0) : controls.at(-1);
        if (document.activeElement !== edge) return;
        event.preventDefault();
        (event.shiftKey ? controls.at(-1) : controls.at(0))?.focus();
      }}
      onClick={(e) => {
        if ((e.target as HTMLElement).tagName === 'VIDEO') {
          handleTogglePlay();
        }
      }}
    >
      <video
        ref={videoRef}
        className="latin-film-video"
        src={filmSource}
        playsInline
        preload="metadata"
        muted={isMuted}
        onError={event => {
          if (event.currentTarget.error) {
            setMode('launch');
            setPlaybackError('Le film est indisponible. Vérifiez la connexion et relancez la lecture.');
          }
        }}
        onLoadedMetadata={() => {
          if (videoRef.current && Number.isFinite(videoRef.current.duration)) {
            setDuration(videoRef.current.duration);
          }
        }}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onPlay={() => {
          if (mode === 'launch' && document.activeElement === launchButtonRef.current) {
            containerRef.current?.focus({ preventScroll: true });
          }
          setMode('playing');
        }}
        onPause={(event) => {
          if (!event.currentTarget.ended) setMode((previous) => previous === 'playing' ? 'paused' : previous);
        }}
        onEnded={(event) => {
          setMode('ended');
          setCurrentTime(event.currentTarget.currentTime);
        }}
      >
        {FILM_CAPTIONS && <track
          ref={captionsRef}
          kind="captions"
          src={`${import.meta.env.BASE_URL}${FILM_CAPTIONS}`}
          srcLang="fr"
          label="Français"
        />}
      </video>

      <div className="latin-film-shade" aria-hidden="true" />

      {/* Top Bar with Close Button */}
      <div className="latin-film-top">
        <button
          type="button"
          className="latin-film-close"
          onClick={onClose}
          aria-label="Fermer le film"
          title="Fermer le film"
        >
          <IconClose />
        </button>
      </div>

      {mode === 'launch' && (
        <div className="latin-film-launch">
          <picture aria-hidden="true">
            <source media="(orientation: portrait)" srcSet={`${import.meta.env.BASE_URL}assets/latin-intro-mobile-poster.webp`} />
            <img className="latin-film-launch-cover" src={`${import.meta.env.BASE_URL}assets/latin-intro-poster.webp`} alt="" />
          </picture>
          <div className="latin-film-launch-inner">
            <h2>Le latin.<br /><em>Pour la vie.</em></h2>
            <div className="latin-film-launch-actions">
              <button type="button" className="latin-film-launch-play" ref={launchButtonRef} onClick={() => void handlePlay()}>
                <IconPlay /> Lancer le film
              </button>
              <span className="latin-film-launch-duration" aria-label={`Durée ${formatTime(duration)}`}>{formatTime(duration)}</span>
            </div>
            {playbackError && <p className="latin-film-launch-error" role="alert">{playbackError}</p>}
          </div>
        </div>
      )}

      {mode === 'ended' && (
        <div className="latin-film-card">
          <div className="latin-film-card-actions">
            <button
              type="button"
              className="latin-film-primary"
              onClick={() => void handlePlay(0)}
            >
              <IconPlay />
              <span className="latin-film-primary-label">Revoir le film</span>
            </button>

            <a href="#citations" className="latin-film-explore" onClick={onClose}>
              <span>Explorer les citations</span>
              <IconArrow />
            </a>
          </div>
        </div>
      )}

      {/* Controls Bottom Panel */}
      <div className="latin-film-panel" hidden={mode === 'launch'}>
        <input
          type="range"
          className="latin-film-range latin-film-seek"
          min="0"
          max={duration}
          step="0.1"
          value={currentTime}
          onChange={(e) => handleSeek(Number(e.target.value))}
          aria-label="Progression du film"
          style={{
            ['--range-progress' as string]: `${(currentTime / duration) * 100}%`,
          }}
        />

        <div className="latin-film-controls-row">
          <div className="latin-film-left">
            <button
              type="button"
              className="latin-film-icon-button latin-film-play"
              onClick={handleTogglePlay}
              aria-label={mode === 'playing' ? 'Mettre le film en pause' : 'Lire le film'}
            >
              {mode === 'playing' ? <IconPause /> : <IconPlay />}
            </button>

            <div className="latin-film-audio">
              <button
                type="button"
                className="latin-film-icon-button"
                onClick={handleToggleSound}
                aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
              >
                {isMuted || volume === 0 ? <IconMuted /> : <IconSound />}
              </button>
              <input
                type="range"
                className="latin-film-range latin-film-volume"
                min="0"
                max="100"
                step="1"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                aria-label="Volume"
                style={{
                  ['--range-progress' as string]: `${isMuted ? 0 : volume}%`,
                }}
              />
              <span className="latin-film-volume-value" aria-hidden="true">
                {isMuted ? '0%' : `${volume}%`}
              </span>
            </div>

            <div className="latin-film-time" aria-hidden="true">
              <span>{formatTime(currentTime)}</span>
              <span> / </span>
              <span>{formatTime(duration)}</span>
              {currentChapter && (
                <span className="latin-film-current-chapter">
                  • {currentChapter.latin}
                </span>
              )}
            </div>
          </div>

          <div className="latin-film-right">
            <button
              type="button"
              className="latin-film-icon-button"
              onClick={() => {
                setSettingsOpen(!settingsOpen);
                showControlsTemporarily();
              }}
              ref={settingsButtonRef}
              aria-expanded={settingsOpen}
              aria-label="Réglages du film"
              title="Réglages et chapitres"
            >
              <IconSettings />
            </button>

            <button
              type="button"
              className="latin-film-icon-button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Quitter le plein écran' : 'Plein écran'}
              title={isFullscreen ? 'Quitter le plein écran' : 'Plein écran'}
            >
              {isFullscreen ? <IconContract /> : <IconExpand />}
            </button>
          </div>
        </div>

        {/* Settings Popup */}
        {settingsOpen && (
          <div
            id="latin-film-settings"
            className="latin-film-settings"
            role="group"
            aria-label="Réglages et chapitres du film"
          >
            <div className="latin-film-tabs">
              <button
                type="button"
                aria-pressed={settingsTab === 'playback'}
                onClick={() => setSettingsTab('playback')}
              >
                Lecture
              </button>
              <button
                type="button"
                aria-pressed={settingsTab === 'chapters'}
                onClick={() => setSettingsTab('chapters')}
              >
                Chapitres
              </button>
            </div>

            {settingsTab === 'playback' && (
              <div>
                <p className="latin-film-settings-title">Vitesse de lecture</p>
                <div className="latin-film-speeds">
                  {[0.75, 1, 1.25, 1.5].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      aria-pressed={playbackRate === rate}
                      onClick={() => handleSpeedChange(rate)}
                    >
                      {String(rate).replace('.', ',')}×
                    </button>
                  ))}
                </div>
                {FILM_CAPTIONS && <button
                  type="button"
                  className="latin-film-caption-toggle"
                  onClick={handleToggleCaptions}
                  aria-pressed={captionsVisible}
                >
                  <span>Sous-titres français</span>
                  <span className="latin-film-caption-status" aria-hidden="true">
                    {captionsVisible ? 'Activés' : 'Désactivés'}
                  </span>
                </button>}
                <button
                  type="button"
                  className="latin-film-credit"
                  onClick={() => {
                    setSettingsOpen(false);
                    onOpenCredits();
                  }}
                >
                  Sources et crédits ↗
                </button>
              </div>
            )}

            {settingsTab === 'chapters' && (
              <div className="latin-film-chapters">
                {FILM_CHAPTERS.map((chap, idx) => {
                  const isCurrent =
                    currentTime >= chap.start && currentTime < chap.end;
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={`latin-film-chapter ${
                        isCurrent ? 'is-current' : ''
                      }`}
                      onClick={() => handleChapterClick(chap.start)}
                      aria-current={isCurrent ? 'true' : undefined}
                    >
                      <span className="latin-film-chapter-time">
                        {formatTime(chap.start)}
                      </span>
                      <span>{chap.latin}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
