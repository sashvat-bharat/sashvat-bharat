'use client';

import {
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

export interface VideoSource {
  src: string;
  type?: string;
}

export interface CustomVideoPlayerProps {
  src?: string;
  sources?: VideoSource[];
  poster?: string;
  alt?: string;
  title?: string;
  autoplay?: boolean;
  loop?: boolean;
  muted?: boolean;
  width?: string;
}

const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
const IDLE_HIDE_MS = 2200;

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max);
}

export default function CustomVideoPlayer({
  src,
  sources = [],
  poster,
  alt,
  title,
  autoplay = false,
  loop = false,
  muted = false,
  width,
}: CustomVideoPlayerProps) {
  const containerRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const isDraggingSeekRef = useRef(false);
  const speedMenuOpenRef = useRef(false);
  const speedMenuId = useId();

  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(autoplay);
  const [isEnded, setIsEnded] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasError, setHasError] = useState(false);

  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);

  const [volume, setVolume] = useState(muted ? 0 : 1);
  const [isMuted, setIsMuted] = useState(muted || autoplay);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pipSupported, setPipSupported] = useState(false);
  const [isPip, setIsPip] = useState(false);

  const [controlsVisible, setControlsVisible] = useState(true);
  const [isDraggingSeek, setIsDraggingSeek] = useState(false);
  const [hoverSeek, setHoverSeek] = useState<{ ratio: number; time: number } | null>(null);

  const resolvedSources: VideoSource[] = sources.length > 0 ? sources : src ? [{ src }] : [];

  const label = alt || title || 'Video player';

  const clearHideTimer = () => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  const scheduleHideControls = () => {
    clearHideTimer();
    const video = videoRef.current;
    if (!video || video.paused || speedMenuOpenRef.current) return;
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, IDLE_HIDE_MS);
  };

  useEffect(() => {
    speedMenuOpenRef.current = speedMenuOpen;
  }, [speedMenuOpen]);

  const revealControls = () => {
    setControlsVisible(true);
    scheduleHideControls();
  };

  useEffect(() => {
    setPipSupported(typeof document !== 'undefined' && Boolean(document.pictureInPictureEnabled));
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      const fsElement = document.fullscreenElement;
      setIsFullscreen(fsElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const syncBuffered = () => {
      if (!video.buffered || video.buffered.length === 0 || !video.duration) {
        setBufferedEnd(0);
        return;
      }
      const end = video.buffered.end(video.buffered.length - 1);
      setBufferedEnd(end);
    };

    const onLoadedMetadata = () => {
      setDuration(Number.isFinite(video.duration) ? video.duration : 0);
      setHasError(false);
      syncBuffered();
    };
    const onDurationChange = () => {
      setDuration(Number.isFinite(video.duration) ? video.duration : 0);
    };
    const onTimeUpdate = () => {
      if (!isDraggingSeekRef.current) {
        setCurrentTime(video.currentTime);
      }
      syncBuffered();
    };
    const clearTimer = () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };

    const onPlay = () => {
      setIsPlaying(true);
      setHasStarted(true);
      setIsEnded(false);
      setIsBuffering(false);
      clearTimer();
      if (!speedMenuOpenRef.current) {
        hideTimerRef.current = window.setTimeout(() => {
          setControlsVisible(false);
        }, IDLE_HIDE_MS);
      }
    };
    const onPause = () => {
      setIsPlaying(false);
      setIsBuffering(false);
      clearTimer();
      setControlsVisible(true);
    };
    const onEnded = () => {
      setIsPlaying(false);
      setIsEnded(true);
      setIsBuffering(false);
      clearTimer();
      setControlsVisible(true);
    };
    const onWaiting = () => setIsBuffering(true);
    const onPlaying = () => {
      setIsBuffering(false);
      setHasError(false);
    };
    const onVolumeChange = () => {
      setIsMuted(video.muted || video.volume === 0);
      if (!video.muted && video.volume > 0) {
        setVolume(video.volume);
      }
    };
    const onError = () => {
      setIsBuffering(false);
      setIsPlaying(false);
      setHasError(true);
    };
    const onEnterPip = () => setIsPip(true);
    const onLeavePip = () => setIsPip(false);

    video.addEventListener('loadedmetadata', onLoadedMetadata);
    video.addEventListener('durationchange', onDurationChange);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('progress', syncBuffered);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('ended', onEnded);
    video.addEventListener('waiting', onWaiting);
    video.addEventListener('playing', onPlaying);
    video.addEventListener('canplay', onPlaying);
    video.addEventListener('volumechange', onVolumeChange);
    video.addEventListener('error', onError);
    video.addEventListener('enterpictureinpicture', onEnterPip);
    video.addEventListener('leavepictureinpicture', onLeavePip);

    if (video.readyState >= 1) {
      onLoadedMetadata();
    }

    return () => {
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('durationchange', onDurationChange);
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('progress', syncBuffered);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('canplay', onPlaying);
      video.removeEventListener('volumechange', onVolumeChange);
      video.removeEventListener('error', onError);
      video.removeEventListener('enterpictureinpicture', onEnterPip);
      video.removeEventListener('leavepictureinpicture', onLeavePip);
    };
  }, []);

  // Close playback speed menu on outside click
  useEffect(() => {
    if (!speedMenuOpen) return;
    const onDocClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setSpeedMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [speedMenuOpen]);

  const togglePlay = async () => {
    const video = videoRef.current;
    if (!video || hasError) return;
    revealControls();
    if (video.paused || video.ended) {
      try {
        await video.play();
      } catch {
        // Autoplay or playback may be blocked by browser policy
      }
    } else {
      video.pause();
    }
  };

  const retryLoad = async () => {
    const video = videoRef.current;
    if (!video) return;
    setHasError(false);
    setIsBuffering(true);
    video.load();
    try {
      await video.play();
    } catch {
      setIsBuffering(false);
    }
  };

  const seekToTime = (nextTime: number) => {
    const video = videoRef.current;
    if (!video || !duration) return;
    const clamped = clamp(nextTime, 0, duration);
    video.currentTime = clamped;
    setCurrentTime(clamped);
  };

  const getSeekRatioFromClientX = (clientX: number): number => {
    const track = progressRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return clamp((clientX - rect.left) / rect.width, 0, 1);
  };

  const onSeekPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!duration) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    isDraggingSeekRef.current = true;
    setIsDraggingSeek(true);
    const ratio = getSeekRatioFromClientX(event.clientX);
    seekToTime(ratio * duration);
    revealControls();
  };

  const onSeekPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!duration) return;
    const ratio = getSeekRatioFromClientX(event.clientX);
    setHoverSeek({ ratio, time: ratio * duration });
    if (isDraggingSeekRef.current) {
      seekToTime(ratio * duration);
    }
  };

  const onSeekPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSeekRef.current) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    isDraggingSeekRef.current = false;
    setIsDraggingSeek(false);
    scheduleHideControls();
  };

  const onSeekKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!duration) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      seekToTime(currentTime - 5);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      seekToTime(currentTime + 5);
    } else if (event.key === 'Home') {
      event.preventDefault();
      seekToTime(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      seekToTime(duration);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    revealControls();
    if (video.muted || video.volume === 0) {
      const restored = volume > 0 ? volume : 0.8;
      video.muted = false;
      video.volume = restored;
      setVolume(restored);
      setIsMuted(false);
    } else {
      video.muted = true;
      setIsMuted(true);
    }
  };

  const onVolumeSliderChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const nextVol = parseFloat(event.target.value);
    video.volume = nextVol;
    video.muted = nextVol === 0;
    setVolume(nextVol);
    setIsMuted(nextVol === 0);
    revealControls();
  };

  const selectPlaybackRate = (rate: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = rate;
    setPlaybackRate(rate);
    setSpeedMenuOpen(false);
    revealControls();
  };

  const togglePip = async () => {
    const video = videoRef.current;
    if (!video || !pipSupported) return;
    try {
      if (document.pictureInPictureElement === video) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // Ignore PiP failures when not ready
    }
  };

  const toggleFullscreen = async () => {
    const container = containerRef.current;
    const video = videoRef.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    if (!container) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (container.requestFullscreen) {
        await container.requestFullscreen();
      } else if (video?.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  const onPlayerKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.tagName === 'INPUT') return;

    switch (event.key.toLowerCase()) {
      case ' ':
      case 'k':
        if (target.tagName === 'BUTTON' && event.key === ' ') return;
        event.preventDefault();
        togglePlay();
        break;
      case 'arrowleft':
        if (target.getAttribute('role') === 'slider') return;
        event.preventDefault();
        seekToTime(currentTime - 5);
        revealControls();
        break;
      case 'arrowright':
        if (target.getAttribute('role') === 'slider') return;
        event.preventDefault();
        seekToTime(currentTime + 5);
        revealControls();
        break;
      case 'j':
        event.preventDefault();
        seekToTime(currentTime - 10);
        revealControls();
        break;
      case 'l':
        event.preventDefault();
        seekToTime(currentTime + 10);
        revealControls();
        break;
      case 'arrowup': {
        event.preventDefault();
        const video = videoRef.current;
        if (video) {
          const next = clamp((video.muted ? 0 : video.volume) + 0.1, 0, 1);
          video.volume = next;
          video.muted = next === 0;
          setVolume(next);
          setIsMuted(next === 0);
          revealControls();
        }
        break;
      }
      case 'arrowdown': {
        event.preventDefault();
        const video = videoRef.current;
        if (video) {
          const next = clamp(video.volume - 0.1, 0, 1);
          video.volume = next;
          video.muted = next === 0;
          setVolume(next);
          setIsMuted(next === 0);
          revealControls();
        }
        break;
      }
      case 'm':
        event.preventDefault();
        toggleMute();
        break;
      case 'f':
        event.preventDefault();
        toggleFullscreen();
        break;
      case 'escape':
        if (speedMenuOpen) {
          event.preventDefault();
          setSpeedMenuOpen(false);
        }
        break;
    }
  };

  const progressPercent = duration > 0 ? clamp((currentTime / duration) * 100, 0, 100) : 0;
  const bufferedPercent = duration > 0 ? clamp((bufferedEnd / duration) * 100, 0, 100) : 0;
  const activeVolume = isMuted ? 0 : volume;
  const showControls = controlsVisible || !isPlaying || speedMenuOpen || isDraggingSeek;

  return (
    <section
      ref={containerRef}
      aria-label={label}
      className={`sb-video-player${isPlaying ? ' is-playing' : ''}${showControls ? ' controls-visible' : ''}${isFullscreen ? ' is-fullscreen' : ''}`}
      style={width ? { width } : undefined}
      onMouseMove={revealControls}
      onMouseLeave={() => {
        if (isPlaying && !speedMenuOpen && !isDraggingSeek) {
          setControlsVisible(false);
        }
      }}
      onFocusCapture={revealControls}
      onKeyDown={onPlayerKeyDown}
    >
      <video
        ref={videoRef}
        className='sb-video-element'
        poster={poster}
        playsInline
        preload='metadata'
        autoPlay={autoplay}
        loop={loop}
        muted={isMuted}
        aria-label={label}
      >
        {resolvedSources.map((source) => (
          <source key={`${source.src}-${source.type ?? ''}`} src={source.src} type={source.type} />
        ))}
        <track kind='captions' />
      </video>

      {/* Surface hit target for click-to-play / double-click fullscreen */}
      <button
        type='button'
        className='sb-video-hitarea'
        aria-label={isPlaying ? 'Pause video' : 'Play video'}
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
      />

      {/* Error state */}
      {hasError && (
        <div className='sb-video-error' role='status'>
          <p className='sb-video-error-title'>Unable to load video</p>
          <button type='button' className='sb-video-retry-btn' onClick={retryLoad}>
            <RotateCcw size={14} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Buffering indicator */}
      {isBuffering && !hasError && (
        <div className='sb-video-spinner' role='status' aria-label='Buffering video'>
          <span className='sb-video-spinner-ring' />
        </div>
      )}

      {/* Center Play / Replay button when paused */}
      {!isPlaying && !isBuffering && !hasError && (
        <button
          type='button'
          className={`sb-video-center-play${!hasStarted ? ' is-initial' : ''}`}
          aria-label={isEnded ? 'Replay video' : 'Play video'}
          onClick={togglePlay}
        >
          {isEnded ? (
            <RotateCcw size={22} />
          ) : (
            <Play size={22} className='sb-video-play-glyph' fill='currentColor' />
          )}
        </button>
      )}

      {/* Custom Control Bar */}
      <div className='sb-video-controls'>
        {/* Interactive Timeline Scrubber */}
        <div
          ref={progressRef}
          className='sb-video-scrubber'
          role='slider'
          tabIndex={0}
          aria-label='Seek video timeline'
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(currentTime)}
          aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
          onPointerDown={onSeekPointerDown}
          onPointerMove={onSeekPointerMove}
          onPointerUp={onSeekPointerUp}
          onPointerLeave={() => setHoverSeek(null)}
          onKeyDown={onSeekKeyDown}
        >
          {hoverSeek && duration > 0 && (
            <div
              className='sb-video-seek-tooltip'
              style={{ left: `${hoverSeek.ratio * 100}%` }}
              aria-hidden='true'
            >
              {formatTime(hoverSeek.time)}
            </div>
          )}
          <div className='sb-video-track'>
            <div className='sb-video-buffered' style={{ width: `${bufferedPercent}%` }} />
            <div className='sb-video-progress' style={{ width: `${progressPercent}%` }} />
          </div>
          <div className='sb-video-thumb' style={{ left: `${progressPercent}%` }} />
        </div>

        {/* Control Actions Row */}
        <div className='sb-video-controls-row'>
          <div className='sb-video-controls-left'>
            <button
              type='button'
              className='sb-video-btn'
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : isEnded ? 'Replay' : 'Play'}
              title={isPlaying ? 'Pause (k)' : 'Play (k)'}
            >
              {isPlaying ? (
                <Pause size={16} fill='currentColor' />
              ) : isEnded ? (
                <RotateCcw size={16} />
              ) : (
                <Play size={16} fill='currentColor' />
              )}
            </button>

            <div className='sb-video-volume-group'>
              <button
                type='button'
                className='sb-video-btn'
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                title={isMuted ? 'Unmute (m)' : 'Mute (m)'}
              >
                {activeVolume === 0 ? (
                  <VolumeX size={16} />
                ) : activeVolume < 0.5 ? (
                  <Volume1 size={16} />
                ) : (
                  <Volume2 size={16} />
                )}
              </button>
              <div className='sb-video-volume-slider-wrap'>
                <input
                  type='range'
                  className='sb-video-volume-slider'
                  min={0}
                  max={1}
                  step={0.05}
                  value={activeVolume}
                  onChange={onVolumeSliderChange}
                  aria-label='Volume'
                  style={
                    {
                      '--volume-pct': `${Math.round(activeVolume * 100)}%`,
                    } as React.CSSProperties
                  }
                />
              </div>
            </div>

            <div className='sb-video-time' aria-live='off'>
              <span>{formatTime(currentTime)}</span>
              <span className='sb-video-time-sep'>/</span>
              <span className='sb-video-time-total'>{formatTime(duration)}</span>
            </div>
          </div>

          <div className='sb-video-controls-right'>
            <div className='sb-video-speed-wrap'>
              <button
                type='button'
                className='sb-video-btn sb-video-speed-btn'
                aria-label='Playback speed'
                aria-expanded={speedMenuOpen}
                aria-controls={speedMenuId}
                onClick={() => {
                  setSpeedMenuOpen((prev) => !prev);
                  revealControls();
                }}
              >
                <span>{playbackRate}×</span>
              </button>
              {speedMenuOpen && (
                <div
                  id={speedMenuId}
                  className='sb-video-speed-menu'
                  role='menu'
                  aria-label='Playback speed options'
                >
                  {PLAYBACK_RATES.map((rate) => (
                    <button
                      key={rate}
                      type='button'
                      role='menuitemradio'
                      aria-checked={playbackRate === rate}
                      className={`sb-video-speed-option${playbackRate === rate ? ' is-active' : ''}`}
                      onClick={() => selectPlaybackRate(rate)}
                    >
                      {rate}×
                    </button>
                  ))}
                </div>
              )}
            </div>

            {pipSupported && (
              <button
                type='button'
                className={`sb-video-btn${isPip ? ' is-active' : ''}`}
                onClick={togglePip}
                aria-label={isPip ? 'Exit Picture in Picture' : 'Picture in Picture'}
                title='Picture in Picture'
              >
                <PictureInPicture2 size={15} />
              </button>
            )}

            <button
              type='button'
              className='sb-video-btn'
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              title={isFullscreen ? 'Exit fullscreen (f)' : 'Fullscreen (f)'}
            >
              {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
