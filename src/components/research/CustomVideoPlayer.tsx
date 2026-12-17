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
/** A surface click waits this long to see whether it turns into a double-click (fullscreen). */
const SINGLE_CLICK_DELAY_MS = 200;
const SEEK_STEP_S = 5;
const SEEK_STEP_LONG_S = 10;
const VOLUME_STEP = 0.1;

/** Pointer interactions that must keep the control bar on screen. */
interface Interaction {
  seeking: boolean;
  adjustingVolume: boolean;
  overControls: boolean;
  menuOpen: boolean;
}

interface TimerRef {
  current: number | null;
}

/** The player that was started last; starting another one pauses it. */
let activeVideo: HTMLVideoElement | null = null;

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

function clearTimer(timer: TimerRef) {
  if (timer.current !== null) {
    window.clearTimeout(timer.current);
    timer.current = null;
  }
}

/** Starts the idle countdown that hides the controls, unless something is holding them open. */
function armHideTimer(
  timer: TimerRef,
  interaction: Interaction,
  video: HTMLVideoElement | null,
  hide: () => void,
) {
  clearTimer(timer);
  const busy =
    interaction.seeking ||
    interaction.adjustingVolume ||
    interaction.overControls ||
    interaction.menuOpen;
  if (!video || video.paused || busy) return;
  timer.current = window.setTimeout(hide, IDLE_HIDE_MS);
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
  const scrubberRef = useRef<HTMLDivElement>(null);
  const speedButtonRef = useRef<HTMLButtonElement>(null);
  const speedMenuRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const clickTimerRef = useRef<number | null>(null);
  const interactionRef = useRef<Interaction>({
    seeking: false,
    adjustingVolume: false,
    overControls: false,
    menuOpen: false,
  });
  const lastVolumeRef = useRef(1);
  const resumeTimeRef = useRef(0);
  const swallowSurfaceClickRef = useRef(false);
  const revealOnlyRef = useRef(false);
  const speedMenuId = useId();

  const [isPlaying, setIsPlaying] = useState(false);
  const [isEnded, setIsEnded] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [hasFrame, setHasFrame] = useState(false);

  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);

  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(muted || autoplay);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pipSupported, setPipSupported] = useState(false);
  const [isPip, setIsPip] = useState(false);

  const [controlsVisible, setControlsVisible] = useState(true);
  const [isDraggingSeek, setIsDraggingSeek] = useState(false);
  const [isDraggingVolume, setIsDraggingVolume] = useState(false);
  const [hoverSeek, setHoverSeek] = useState<{ ratio: number; time: number } | null>(null);

  const resolvedSources: VideoSource[] = sources.length > 0 ? sources : src ? [{ src }] : [];
  const label = alt || title || 'Video player';

  const scheduleHideControls = () => {
    armHideTimer(hideTimerRef, interactionRef.current, videoRef.current, () =>
      setControlsVisible(false),
    );
  };

  const revealControls = () => {
    setControlsVisible(true);
    scheduleHideControls();
  };

  const setMenuOpen = (open: boolean) => {
    interactionRef.current.menuOpen = open;
    setSpeedMenuOpen(open);
  };

  const closeSpeedMenu = (returnFocus: boolean) => {
    setMenuOpen(false);
    if (returnFocus) speedButtonRef.current?.focus({ preventScroll: true });
    scheduleHideControls();
  };

  useEffect(() => {
    setPipSupported(typeof document !== 'undefined' && Boolean(document.pictureInPictureEnabled));
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      clearTimer(hideTimerRef);
      clearTimer(clickTimerRef);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const hide = () => setControlsVisible(false);

    // Buffered bar follows the range that contains the playhead, not the last range.
    const syncBuffered = () => {
      let end = 0;
      for (let i = 0; i < video.buffered.length; i++) {
        if (
          video.currentTime >= video.buffered.start(i) - 0.1 &&
          video.currentTime <= video.buffered.end(i) + 0.1
        ) {
          end = video.buffered.end(i);
          break;
        }
      }
      setBufferedEnd(end);
    };

    const onLoadedMetadata = () => {
      setDuration(Number.isFinite(video.duration) ? video.duration : 0);
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        setAspectRatio(video.videoWidth / video.videoHeight);
      }
      setHasError(false);
      // A retry reloads the media element; put the viewer back where they were.
      if (resumeTimeRef.current > 0) {
        video.currentTime = Math.min(
          resumeTimeRef.current,
          video.duration || resumeTimeRef.current,
        );
        resumeTimeRef.current = 0;
      }
      syncBuffered();
    };
    const onLoadedData = () => setHasFrame(true);
    const onEmptied = () => setHasFrame(false);
    const onDurationChange = () => {
      setDuration(Number.isFinite(video.duration) ? video.duration : 0);
    };
    const onTimeUpdate = () => {
      if (!interactionRef.current.seeking) {
        setCurrentTime(video.currentTime);
      }
      // Seeking away from the end turns "Replay" back into "Play".
      setIsEnded(video.ended);
      syncBuffered();
    };
    const onPlay = () => {
      // Autoplaying clips behave like GIFs and stay out of the one-at-a-time rule.
      if (!autoplay) {
        if (activeVideo && activeVideo !== video) activeVideo.pause();
        activeVideo = video;
      }
      setIsPlaying(true);
      setIsEnded(false);
      setIsBuffering(false);
      armHideTimer(hideTimerRef, interactionRef.current, video, hide);
    };
    const onPause = () => {
      setIsPlaying(false);
      setIsBuffering(false);
      clearTimer(hideTimerRef);
      setControlsVisible(true);
    };
    const onEnded = () => {
      setIsPlaying(false);
      setIsEnded(true);
      setIsBuffering(false);
      clearTimer(hideTimerRef);
      setControlsVisible(true);
    };
    const onWaiting = () => setIsBuffering(true);
    const onPlaying = () => {
      setIsBuffering(false);
      setHasError(false);
    };
    const onVolumeChange = () => {
      if (video.volume > 0) lastVolumeRef.current = video.volume;
      setVolume(video.volume);
      setIsMuted(video.muted || video.volume === 0);
    };
    const onRateChange = () => setPlaybackRate(video.playbackRate);
    const onError = () => {
      setIsBuffering(false);
      setIsPlaying(false);
      setHasError(true);
    };
    const onEnterPip = () => setIsPip(true);
    const onLeavePip = () => setIsPip(false);

    const listeners: Array<[string, () => void]> = [
      ['loadedmetadata', onLoadedMetadata],
      ['loadeddata', onLoadedData],
      ['emptied', onEmptied],
      ['durationchange', onDurationChange],
      ['timeupdate', onTimeUpdate],
      ['progress', syncBuffered],
      ['play', onPlay],
      ['pause', onPause],
      ['ended', onEnded],
      ['waiting', onWaiting],
      ['playing', onPlaying],
      ['canplay', onPlaying],
      ['volumechange', onVolumeChange],
      ['ratechange', onRateChange],
      ['error', onError],
      ['enterpictureinpicture', onEnterPip],
      ['leavepictureinpicture', onLeavePip],
    ];
    for (const [name, handler] of listeners) video.addEventListener(name, handler);

    // Autoplay and cached media can fire their events before these listeners exist.
    if (video.readyState >= 1) onLoadedMetadata();
    if (video.readyState >= 2) onLoadedData();
    if (video.error) onError();
    if (!video.paused) onPlay();
    else if (video.ended) onEnded();

    return () => {
      for (const [name, handler] of listeners) video.removeEventListener(name, handler);
      if (activeVideo === video) activeVideo = null;
    };
  }, [autoplay]);

  // Move focus into the speed menu when it opens so it can be driven from the keyboard.
  useEffect(() => {
    if (!speedMenuOpen) return;
    const menu = speedMenuRef.current;
    const target =
      menu?.querySelector<HTMLElement>('[aria-checked="true"]') ??
      menu?.querySelector<HTMLElement>('[role="menuitemradio"]');
    target?.focus({ preventScroll: true });
  }, [speedMenuOpen]);

  // Close the speed menu on any press outside of it.
  useEffect(() => {
    if (!speedMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (speedButtonRef.current?.contains(target) || speedMenuRef.current?.contains(target)) {
        return;
      }
      interactionRef.current.menuOpen = false;
      setSpeedMenuOpen(false);
      // A press on the picture only dismisses the menu; it must not also toggle playback.
      if (target.closest('.sb-video-hitarea') && containerRef.current?.contains(target)) {
        swallowSurfaceClickRef.current = true;
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [speedMenuOpen]);

  const togglePlay = async () => {
    const video = videoRef.current;
    if (!video || hasError) return;
    revealControls();
    if (video.paused || video.ended) {
      try {
        await video.play();
      } catch {
        // Playback may be blocked by browser policy or interrupted by a pause
      }
    } else {
      video.pause();
    }
  };

  const retryLoad = async () => {
    const video = videoRef.current;
    if (!video) return;
    resumeTimeRef.current = video.currentTime;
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

  const seekBy = (delta: number) => {
    const video = videoRef.current;
    if (video) seekToTime(video.currentTime + delta);
    revealControls();
  };

  const getSeekRatioFromClientX = (clientX: number): number => {
    const track = scrubberRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return clamp((clientX - rect.left) / rect.width, 0, 1);
  };

  const previewSeek = (clientX: number): number => {
    const ratio = getSeekRatioFromClientX(clientX);
    setHoverSeek({ ratio, time: ratio * duration });
    return ratio;
  };

  const onSeekPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!duration || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    interactionRef.current.seeking = true;
    setIsDraggingSeek(true);
    seekToTime(previewSeek(event.clientX) * duration);
    revealControls();
  };

  const onSeekPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!duration) return;
    const ratio = previewSeek(event.clientX);
    if (interactionRef.current.seeking) {
      seekToTime(ratio * duration);
    }
  };

  // Shared by pointerup, pointercancel and lostpointercapture so a drag can never get stuck.
  const endSeekDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!interactionRef.current.seeking) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    interactionRef.current.seeking = false;
    setIsDraggingSeek(false);
    scheduleHideControls();
  };

  const onSeekKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!duration) return;
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        seekBy(-SEEK_STEP_S);
        break;
      case 'ArrowRight':
        event.preventDefault();
        seekBy(SEEK_STEP_S);
        break;
      case 'PageDown':
        event.preventDefault();
        seekBy(-SEEK_STEP_LONG_S);
        break;
      case 'PageUp':
        event.preventDefault();
        seekBy(SEEK_STEP_LONG_S);
        break;
      case 'Home':
        event.preventDefault();
        seekToTime(0);
        break;
      case 'End':
        event.preventDefault();
        seekToTime(duration);
        break;
    }
  };

  const applyVolume = (next: number) => {
    const video = videoRef.current;
    if (!video) return;
    const level = clamp(Math.round(next * 100) / 100, 0, 1);
    video.volume = level;
    video.muted = level === 0;
    if (level > 0) lastVolumeRef.current = level;
    // Set state directly too: the slider is controlled and must not snap back
    // while it waits for the asynchronous volumechange event.
    setVolume(level);
    setIsMuted(level === 0);
  };

  const adjustVolume = (delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    if (video.muted || video.volume === 0) {
      // Raising the volume while muted unmutes; lowering it keeps it muted.
      if (delta > 0) applyVolume(lastVolumeRef.current);
    } else {
      applyVolume(video.volume + delta);
    }
    revealControls();
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    revealControls();
    if (video.muted || video.volume === 0) {
      applyVolume(lastVolumeRef.current);
    } else {
      video.muted = true;
      setIsMuted(true);
    }
  };

  const onVolumeSliderChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    applyVolume(Number.parseFloat(event.target.value));
    revealControls();
  };

  // Keeps the volume slider open for the whole drag, even if the pointer wanders off it.
  const onVolumePointerDown = () => {
    interactionRef.current.adjustingVolume = true;
    setIsDraggingVolume(true);
    const end = () => {
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      interactionRef.current.adjustingVolume = false;
      setIsDraggingVolume(false);
      scheduleHideControls();
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  const selectPlaybackRate = (rate: number) => {
    const video = videoRef.current;
    if (!video) return;
    // defaultPlaybackRate survives video.load(), so a retry keeps the chosen speed.
    video.defaultPlaybackRate = rate;
    video.playbackRate = rate;
    setPlaybackRate(rate);
    closeSpeedMenu(true);
    revealControls();
  };

  const onSpeedMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitemradio"]'),
    );
    const index = items.indexOf(event.target as HTMLElement);
    let next: number | null = null;

    switch (event.key) {
      case 'ArrowDown':
        next = (index + 1) % items.length;
        break;
      case 'ArrowUp':
        next = (index - 1 + items.length) % items.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = items.length - 1;
        break;
      case 'Escape':
        event.preventDefault();
        closeSpeedMenu(true);
        break;
      case 'Tab':
        // Focus returns to the speed button first, so Tab continues from there.
        closeSpeedMenu(true);
        break;
      default:
        return;
    }

    if (next !== null) {
      event.preventDefault();
      items[next]?.focus();
    }
    // Menu keys must not leak into the player shortcuts (arrows change volume there).
    event.stopPropagation();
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
      if (document.fullscreenElement === container) {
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

  const onSurfaceClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (swallowSurfaceClickRef.current) {
      swallowSurfaceClickRef.current = false;
      return;
    }
    // First touch on a playing video only brings the controls back.
    if (revealOnlyRef.current) {
      revealOnlyRef.current = false;
      revealControls();
      return;
    }
    clearTimer(clickTimerRef);
    // detail === 0: keyboard activation, act right away.
    if (event.detail === 0) {
      togglePlay();
      return;
    }
    // Second click of a double-click: the dblclick handler takes over.
    if (event.detail > 1) return;
    clickTimerRef.current = window.setTimeout(() => {
      clickTimerRef.current = null;
      togglePlay();
    }, SINGLE_CLICK_DELAY_MS);
  };

  const onSurfaceDoubleClick = () => {
    clearTimer(clickTimerRef);
    toggleFullscreen();
  };

  const onPlayerKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    // Leave browser shortcuts alone (Cmd/Ctrl+F, Alt+Left, Cmd+K ...).
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const target = event.target as HTMLElement;
    const key = event.key.toLowerCase();
    // The volume slider and the seek bar own their arrow keys.
    const onVolumeSlider = target instanceof HTMLInputElement;
    const onSeekBar = target.getAttribute('role') === 'slider';

    switch (key) {
      case ' ':
      case 'k':
        // A focused button turns Space into a click on its own.
        if (key === ' ' && target.tagName === 'BUTTON') return;
        event.preventDefault();
        if (!event.repeat) togglePlay();
        break;
      case 'arrowleft':
        if (onVolumeSlider || onSeekBar) return;
        event.preventDefault();
        seekBy(-SEEK_STEP_S);
        break;
      case 'arrowright':
        if (onVolumeSlider || onSeekBar) return;
        event.preventDefault();
        seekBy(SEEK_STEP_S);
        break;
      case 'j':
        event.preventDefault();
        seekBy(-SEEK_STEP_LONG_S);
        break;
      case 'l':
        event.preventDefault();
        seekBy(SEEK_STEP_LONG_S);
        break;
      case 'arrowup':
        if (onVolumeSlider) return;
        event.preventDefault();
        adjustVolume(VOLUME_STEP);
        break;
      case 'arrowdown':
        if (onVolumeSlider) return;
        event.preventDefault();
        adjustVolume(-VOLUME_STEP);
        break;
      case 'm':
        event.preventDefault();
        if (!event.repeat) toggleMute();
        break;
      case 'f':
        event.preventDefault();
        if (!event.repeat) toggleFullscreen();
        break;
      case 'escape':
        if (speedMenuOpen) {
          event.preventDefault();
          closeSpeedMenu(true);
        }
        break;
    }
  };

  const onPlayerPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    // Only a mouse "hovers" the bar; a finger that tapped it must not pin it open.
    interactionRef.current.overControls =
      event.pointerType === 'mouse' &&
      event.target instanceof Element &&
      event.target.closest('.sb-video-controls') !== null;
    revealControls();
  };

  const onPlayerPointerLeave = (event: React.PointerEvent<HTMLElement>) => {
    interactionRef.current.overControls = false;
    if (event.pointerType !== 'mouse') return;
    const { seeking, adjustingVolume, menuOpen } = interactionRef.current;
    if (isPlaying && !seeking && !adjustingVolume && !menuOpen) {
      setControlsVisible(false);
    }
  };

  const progressPercent = duration > 0 ? clamp((currentTime / duration) * 100, 0, 100) : 0;
  const bufferedPercent = duration > 0 ? clamp((bufferedEnd / duration) * 100, 0, 100) : 0;
  const activeVolume = isMuted ? 0 : volume;
  const showControls =
    controlsVisible || !isPlaying || speedMenuOpen || isDraggingSeek || isDraggingVolume;
  const showError = hasError || resolvedSources.length === 0;
  const showCenterPlay = !isPlaying && !isBuffering && !showError;

  const className = [
    'sb-video-player',
    isPlaying && 'is-playing',
    showControls && 'controls-visible',
    isFullscreen && 'is-fullscreen',
    isDraggingSeek && 'is-scrubbing',
    hasFrame && 'has-frame',
    showError && 'has-error',
  ]
    .filter(Boolean)
    .join(' ');

  const playerStyle = {
    ...(width ? { width } : null),
    ...(aspectRatio ? { '--sb-video-ar': aspectRatio.toFixed(5) } : null),
  } as React.CSSProperties;

  const lastSourceIndex = resolvedSources.length - 1;
  const hoverLabel = hoverSeek ? formatTime(hoverSeek.time) : '';

  return (
    <section
      ref={containerRef}
      aria-label={label}
      className={className}
      style={playerStyle}
      onPointerMove={onPlayerPointerMove}
      onPointerLeave={onPlayerPointerLeave}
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
        {resolvedSources.map((source, index) => (
          <source
            key={`${source.src}-${source.type ?? ''}`}
            src={source.src}
            type={source.type}
            // <source> failures never reach the <video> error handler; only the last
            // one counts, because earlier ones just fall through to the next source.
            onError={index === lastSourceIndex ? () => setHasError(true) : undefined}
          />
        ))}
        <track kind='captions' />
      </video>

      {/* Click surface: click to play/pause, double-click for fullscreen. The control bar
          has the real, focusable Play button, so this stays out of the tab order. */}
      <button
        type='button'
        className='sb-video-hitarea'
        tabIndex={-1}
        aria-hidden='true'
        onPointerDown={(event) => {
          swallowSurfaceClickRef.current = false;
          revealOnlyRef.current = event.pointerType === 'touch' && isPlaying && !showControls;
        }}
        onClick={onSurfaceClick}
        onDoubleClick={onSurfaceDoubleClick}
      />

      {/* Purely visual: clicks fall through to the surface underneath */}
      <div
        className={`sb-video-center-play${showCenterPlay ? ' is-visible' : ''}`}
        aria-hidden='true'
      >
        {isEnded ? (
          <RotateCcw size={22} />
        ) : (
          <Play size={22} className='sb-video-play-glyph' fill='currentColor' />
        )}
      </div>

      {isBuffering && !showError && (
        <div className='sb-video-spinner' role='status' aria-label='Buffering video'>
          <span className='sb-video-spinner-ring' />
        </div>
      )}

      {showError && (
        <div className='sb-video-error' role='status'>
          <p className='sb-video-error-title'>Unable to load video</p>
          {resolvedSources.length > 0 && (
            <button type='button' className='sb-video-retry-btn' onClick={retryLoad}>
              <RotateCcw size={14} />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      <div className='sb-video-controls'>
        <div
          ref={scrubberRef}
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
          onPointerUp={endSeekDrag}
          onPointerCancel={endSeekDrag}
          onLostPointerCapture={endSeekDrag}
          onPointerLeave={() => setHoverSeek(null)}
          onKeyDown={onSeekKeyDown}
        >
          {hoverSeek && duration > 0 && (
            <div
              className='sb-video-seek-tooltip'
              style={
                {
                  '--tip-x': `${hoverSeek.ratio * 100}%`,
                  '--tip-chars': hoverLabel.length,
                } as React.CSSProperties
              }
              aria-hidden='true'
            >
              {hoverLabel}
            </div>
          )}
          <div className='sb-video-track'>
            <div className='sb-video-buffered' style={{ width: `${bufferedPercent}%` }} />
            <div className='sb-video-progress' style={{ width: `${progressPercent}%` }} />
          </div>
          <div className='sb-video-thumb' style={{ left: `${progressPercent}%` }} />
        </div>

        <div className='sb-video-controls-row'>
          <div className='sb-video-controls-left'>
            <button
              type='button'
              className='sb-video-btn'
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : isEnded ? 'Replay' : 'Play'}
              title={isPlaying ? 'Pause (k)' : isEnded ? 'Replay (k)' : 'Play (k)'}
            >
              {isPlaying ? (
                <Pause size={16} className='sb-video-icon' fill='currentColor' />
              ) : isEnded ? (
                <RotateCcw size={16} className='sb-video-icon' />
              ) : (
                <Play size={16} className='sb-video-icon' fill='currentColor' />
              )}
            </button>

            <div className={`sb-video-volume-group${isDraggingVolume ? ' is-dragging' : ''}`}>
              <button
                type='button'
                className='sb-video-btn'
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                title={isMuted ? 'Unmute (m)' : 'Mute (m)'}
              >
                {activeVolume === 0 ? (
                  <VolumeX size={16} className='sb-video-icon' />
                ) : activeVolume < 0.5 ? (
                  <Volume1 size={16} className='sb-video-icon' />
                ) : (
                  <Volume2 size={16} className='sb-video-icon' />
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
                  onPointerDown={onVolumePointerDown}
                  aria-label='Volume'
                  aria-valuetext={`${Math.round(activeVolume * 100)}%`}
                  style={{ '--volume-ratio': activeVolume } as React.CSSProperties}
                />
              </div>
            </div>

            <div className='sb-video-time'>
              <span>{formatTime(currentTime)}</span>
              <span className='sb-video-time-sep'>/</span>
              <span className='sb-video-time-total'>{formatTime(duration)}</span>
            </div>
          </div>

          <div className='sb-video-controls-right'>
            <button
              ref={speedButtonRef}
              type='button'
              className='sb-video-btn sb-video-speed-btn'
              aria-label='Playback speed'
              title='Playback speed'
              aria-haspopup='menu'
              aria-expanded={speedMenuOpen}
              aria-controls={speedMenuOpen ? speedMenuId : undefined}
              onClick={() => {
                setMenuOpen(!speedMenuOpen);
                revealControls();
              }}
            >
              <span className='sb-video-icon'>{playbackRate}×</span>
            </button>

            {pipSupported && (
              <button
                type='button'
                className={`sb-video-btn${isPip ? ' is-active' : ''}`}
                onClick={togglePip}
                aria-label={isPip ? 'Exit Picture in Picture' : 'Picture in Picture'}
                aria-pressed={isPip}
                title='Picture in Picture'
              >
                <PictureInPicture2 size={16} className='sb-video-icon' />
              </button>
            )}

            <button
              type='button'
              className='sb-video-btn'
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              title={isFullscreen ? 'Exit fullscreen (f)' : 'Fullscreen (f)'}
            >
              {isFullscreen ? (
                <Minimize size={16} className='sb-video-icon' />
              ) : (
                <Maximize size={16} className='sb-video-icon' />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Lives outside the control bar so it is sized by the player, not clipped by it */}
      {speedMenuOpen && (
        <div
          ref={speedMenuRef}
          id={speedMenuId}
          className='sb-video-speed-menu'
          role='menu'
          aria-label='Playback speed options'
          tabIndex={-1}
          onKeyDown={onSpeedMenuKeyDown}
        >
          {PLAYBACK_RATES.map((rate) => (
            <button
              key={rate}
              type='button'
              role='menuitemradio'
              aria-checked={playbackRate === rate}
              tabIndex={playbackRate === rate ? 0 : -1}
              className={`sb-video-speed-option${playbackRate === rate ? ' is-active' : ''}`}
              onClick={() => selectPlaybackRate(rate)}
            >
              {rate}×
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
