import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useApp } from './AppContext.tsx';
import { isSafeUrl } from '../lib/mediaUtils.ts';
import { isSettingEnabled } from '../lib/settingsDefaults.ts';
import {
  playCustomOrSynthJingle,
  playRadioStationIntro,
  playRadioTransitionStinger,
  playRadioTuningSweep,
  sendYouTubeAudioCommand,
} from '../lib/radioEffects.ts';
import type { RadioTrack } from '../types.ts';

export type RadioMode = 'archive' | 'live';

interface RadioContextValue {
  tracks: RadioTrack[];
  queue: RadioTrack[];
  currentIndex: number;
  currentTrack: RadioTrack | null;
  nextTrack: RadioTrack | null;
  mode: RadioMode;
  hasLiveStream: boolean;
  liveActive: boolean;
  liveStreamUrl: string;
  playing: boolean;
  loading: boolean;
  inJingleTransition: boolean;
  jingleLabel: string;
  muted: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  errorMessage: string;
  gdriveFallbackUrl: string | null;
  collapsed: boolean;
  setCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  togglePlay: () => Promise<void>;
  playTrackAt: (trackKey: string) => Promise<void>;
  playNext: (withTuningEffect?: boolean) => Promise<void>;
  playPrev: () => Promise<void>;
  switchMode: (nextMode: RadioMode) => Promise<void>;
  reshuffleQueue: () => void;
  toggleMute: () => void;
  setVolume: (val: number) => void;
  seekTo: (sec: number) => void;
  triggerStinger: () => Promise<void>;
  refreshRadioFeed: () => Promise<void>;
}

const RadioContext = createContext<RadioContextValue | null>(null);

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function RadioProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useApp();

  const [tracks, setTracks] = useState<RadioTrack[]>([]);
  const [queue, setQueue] = useState<RadioTrack[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<RadioMode>('archive');
  const [playing, setPlaying] = useState(false);
  const [inJingleTransition, setInJingleTransition] = useState(false);
  const [jingleLabel, setJingleLabel] = useState('');
  const [muted, setMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.85);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [gdriveFallbackUrl, setGdriveFallbackUrl] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<boolean>(() =>
    isSettingEnabled(settings.radio_default_collapsed) && settings.radio_default_collapsed === '1'
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const hasPlayedIntroRef = useRef(false);
  const playingRef = useRef(false);
  const modeRef = useRef<RadioMode>(mode);
  const advanceInProgressRef = useRef(false);

  playingRef.current = playing;
  modeRef.current = mode;

  const effectsEnabled = isSettingEnabled(settings.radio_effects_enabled);
  const shuffleEnabled = isSettingEnabled(settings.radio_shuffle_enabled);
  const liveStreamUrl = (settings.radio_live_stream_url || '').trim();
  const hasLiveStream = Boolean(liveStreamUrl && isSafeUrl(liveStreamUrl));
  const liveActive = hasLiveStream && isSettingEnabled(settings.radio_live_active);
  const jingleUrl = (settings.radio_jingle_url || '').trim();

  // Sync initial collapsed setting when settings load
  useEffect(() => {
    setCollapsed(settings.radio_default_collapsed === '1');
  }, [settings.radio_default_collapsed]);

  const refreshRadioFeed = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/public/radio');
      if (!res.ok) return;
      const data = (await res.json()) as { tracks?: RadioTrack[] };
      const fetched = Array.isArray(data.tracks) ? data.tracks : [];
      setTracks(fetched);
      const nextQueue = shuffleEnabled ? shuffleArray(fetched) : fetched;
      setQueue(nextQueue);
      setCurrentIndex((prev) => (prev < nextQueue.length ? prev : 0));
    } catch {
      // ignore transient network errors
    } finally {
      setLoading(false);
    }
  }, [shuffleEnabled]);

  useEffect(() => {
    refreshRadioFeed();
  }, [
    refreshRadioFeed,
    settings.radio_category_ids_json,
    settings.radio_include_video_as_audio,
    settings.radio_shuffle_enabled,
  ]);

  const currentTrack = mode === 'archive' ? queue[currentIndex] || null : null;
  const nextTrack =
    mode === 'archive' && queue.length > 1
      ? queue[(currentIndex + 1) % queue.length]
      : null;

  // Apply volume & mute to both HTMLAudio and hidden YouTube player
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      audioRef.current.muted = muted;
    }
    if (ytIframeRef.current) {
      sendYouTubeAudioCommand(ytIframeRef.current, 'setVolume', [Math.round(volume * 100)]);
      sendYouTubeAudioCommand(ytIframeRef.current, muted ? 'mute' : 'unMute');
    }
  }, [volume, muted, currentTrack?.youtubeId, playing]);

  const advanceToIndex = useCallback(
    async (nextIdx: number, opts?: { withSweep?: boolean; withBumper?: boolean; autoStart?: boolean }) => {
      if (advanceInProgressRef.current) return;
      advanceInProgressRef.current = true;
      setErrorMessage('');
      setGdriveFallbackUrl(null);
      setCurrentTime(0);
      setDuration(0);

      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (ytIframeRef.current) {
        sendYouTubeAudioCommand(ytIframeRef.current, 'pauseVideo');
      }

      const shouldPlay = opts?.autoStart ?? playingRef.current;

      try {
        if (shouldPlay && effectsEnabled) {
          if (opts?.withSweep) {
            setInJingleTransition(true);
            setJingleLabel('انتقال موجي سريع...');
            await playRadioTuningSweep();
          } else if (opts?.withBumper) {
            setInJingleTransition(true);
            setJingleLabel('فاصل إذاعي...');
            await playCustomOrSynthJingle(jingleUrl);
          }
        }
      } finally {
        setInJingleTransition(false);
        setJingleLabel('');
        setCurrentIndex(nextIdx);
        if (shouldPlay) {
          setPlaying(true);
        }
        advanceInProgressRef.current = false;
      }
    },
    [effectsEnabled, jingleUrl]
  );

  const playNext = useCallback(
    async (withTuningEffect = true) => {
      if (queue.length === 0) return;
      const nextIdx = (currentIndex + 1) % queue.length;
      await advanceToIndex(nextIdx, {
        withSweep: withTuningEffect,
        withBumper: !withTuningEffect,
        autoStart: true,
      });
    },
    [queue.length, currentIndex, advanceToIndex]
  );

  const playPrev = useCallback(async () => {
    if (queue.length === 0) return;
    const prevIdx = (currentIndex - 1 + queue.length) % queue.length;
    await advanceToIndex(prevIdx, { withSweep: true, autoStart: true });
  }, [queue.length, currentIndex, advanceToIndex]);

  const playTrackAt = useCallback(
    async (trackKey: string) => {
      const idx = queue.findIndex((t) => t.key === trackKey);
      if (idx === -1) return;
      setMode('archive');
      await advanceToIndex(idx, { withSweep: true, autoStart: true });
    },
    [queue, advanceToIndex]
  );

  const reshuffleQueue = useCallback(() => {
    const reshuffled = shuffleArray(tracks);
    setQueue(reshuffled);
    setCurrentIndex(0);
    setCurrentTime(0);
    setErrorMessage('');
    setGdriveFallbackUrl(null);
  }, [tracks]);

  const togglePlay = useCallback(async () => {
    setErrorMessage('');

    if (mode === 'live') {
      if (!hasLiveStream) {
        setErrorMessage('لم يتم تعيين رابط البث المباشر من لوحة الإدارة بعد.');
        return;
      }
      const el = audioRef.current;
      if (!el) return;
      if (playing) {
        el.pause();
        setPlaying(false);
      } else {
        if (!hasPlayedIntroRef.current && effectsEnabled) {
          hasPlayedIntroRef.current = true;
          playRadioStationIntro();
        }
        try {
          el.src = liveStreamUrl;
          await el.play();
          setPlaying(true);
        } catch {
          setErrorMessage('تعذر تشغيل رابط البث المباشر. تحقق من توفر البث حالياً.');
          setPlaying(false);
        }
      }
      return;
    }

    // Archive Mode
    if (!currentTrack) {
      setErrorMessage('لا توجد مقاطع صوتية منشورة في المحاور المحددة بعد.');
      return;
    }

    if (playing) {
      if (currentTrack.youtubeId && ytIframeRef.current) {
        sendYouTubeAudioCommand(ytIframeRef.current, 'pauseVideo');
      } else if (audioRef.current) {
        audioRef.current.pause();
      }
      setPlaying(false);
      return;
    }

    if (!hasPlayedIntroRef.current && effectsEnabled) {
      hasPlayedIntroRef.current = true;
      playRadioStationIntro();
    }

    setPlaying(true);
    if (currentTrack.youtubeId) {
      sendYouTubeAudioCommand(ytIframeRef.current, 'playVideo');
    } else if (audioRef.current) {
      try {
        await audioRef.current.play();
      } catch {
        // fallback handled by audio onError or browser block
      }
    }
  }, [mode, hasLiveStream, liveStreamUrl, playing, effectsEnabled, currentTrack]);

  // Sync HTMLAudio src & playback whenever currentTrack or mode changes while playing
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    if (mode === 'live') {
      if (hasLiveStream && el.src !== liveStreamUrl) {
        el.src = liveStreamUrl;
      }
      if (playing && hasLiveStream && !inJingleTransition) {
        el.play().catch(() => {
          setErrorMessage('تعذر الاتصال بالبث المباشر الحي.');
          setPlaying(false);
        });
      }
      return;
    }

    if (!currentTrack || currentTrack.youtubeId) {
      el.pause();
      el.removeAttribute('src');
      el.load();
      return;
    }

    const targetUrl = currentTrack.streamUrl;
    if (el.getAttribute('data-track-key') !== currentTrack.key) {
      el.setAttribute('data-track-key', currentTrack.key);
      el.src = targetUrl;
      el.load();
    }

    if (playing && !inJingleTransition) {
      el.play().catch(() => {
        // Ignore initial autoplay restriction until user gesture or fallback
      });
    }
  }, [mode, hasLiveStream, liveStreamUrl, currentTrack, playing, inJingleTransition]);

  // Listen for YouTube audio-only iframe state changes (0 = ended)
  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      if (!currentTrack?.youtubeId || modeRef.current !== 'archive') return;
      if (typeof ev.data !== 'string') return;
      try {
        const parsed = JSON.parse(ev.data) as {
          event?: string;
          info?: { playerState?: number; currentTime?: number; duration?: number };
        };
        if (parsed.event === 'infoDelivery' && parsed.info) {
          if (typeof parsed.info.currentTime === 'number') {
            setCurrentTime(parsed.info.currentTime);
          }
          if (typeof parsed.info.duration === 'number' && parsed.info.duration > 0) {
            setDuration(parsed.info.duration);
          }
          if (parsed.info.playerState === 0 && playingRef.current) {
            playNext(false);
          }
        }
      } catch {
        // ignore non-YouTube postMessages
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [currentTrack?.youtubeId, playNext]);

  const switchMode = useCallback(
    async (nextMode: RadioMode) => {
      if (nextMode === mode) return;
      setErrorMessage('');
      setGdriveFallbackUrl(null);

      if (audioRef.current) audioRef.current.pause();
      if (ytIframeRef.current) sendYouTubeAudioCommand(ytIframeRef.current, 'pauseVideo');

      if (nextMode === 'live' && !hasLiveStream) {
        setMode('live');
        setPlaying(false);
        return;
      }

      if (effectsEnabled) {
        setInJingleTransition(true);
        setJingleLabel(nextMode === 'live' ? 'تحويل إلى البث المباشر...' : 'عودة إلى بث الأرشيف...');
        await playRadioTuningSweep();
        setInJingleTransition(false);
        setJingleLabel('');
      }

      setMode(nextMode);
      if (playing) {
        setPlaying(true);
      }
    },
    [mode, hasLiveStream, effectsEnabled, playing]
  );

  const toggleMute = useCallback(() => {
    setMuted((m) => !m);
  }, []);

  const setVolume = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolumeState(clamped);
    if (clamped > 0) setMuted(false);
  }, []);

  const seekTo = useCallback((sec: number) => {
    if (audioRef.current && !currentTrack?.youtubeId && modeRef.current === 'archive') {
      audioRef.current.currentTime = Math.max(0, sec);
      setCurrentTime(Math.max(0, sec));
    }
  }, [currentTrack?.youtubeId]);

  const triggerStinger = useCallback(async () => {
    setInJingleTransition(true);
    setJingleLabel('فاصل إذاعة براعم الجنوب...');
    try {
      await (jingleUrl ? playCustomOrSynthJingle(jingleUrl) : playRadioTransitionStinger());
    } finally {
      setInJingleTransition(false);
      setJingleLabel('');
    }
  }, [jingleUrl]);

  const ytOrigin = typeof window !== 'undefined' ? encodeURIComponent(window.location.origin) : '';
  const hiddenYtSrc =
    mode === 'archive' && playing && !inJingleTransition && currentTrack?.youtubeId
      ? `https://www.youtube.com/embed/${currentTrack.youtubeId}?autoplay=1&enablejsapi=1&playsinline=1&rel=0&origin=${ytOrigin}`
      : '';

  const value = useMemo<RadioContextValue>(
    () => ({
      tracks,
      queue,
      currentIndex,
      currentTrack,
      nextTrack,
      mode,
      hasLiveStream,
      liveActive,
      liveStreamUrl,
      playing,
      loading,
      inJingleTransition,
      jingleLabel,
      muted,
      volume,
      currentTime,
      duration,
      errorMessage,
      gdriveFallbackUrl,
      collapsed,
      setCollapsed,
      togglePlay,
      playTrackAt,
      playNext,
      playPrev,
      switchMode,
      reshuffleQueue,
      toggleMute,
      setVolume,
      seekTo,
      triggerStinger,
      refreshRadioFeed,
    }),
    [
      tracks,
      queue,
      currentIndex,
      currentTrack,
      nextTrack,
      mode,
      hasLiveStream,
      liveActive,
      liveStreamUrl,
      playing,
      loading,
      inJingleTransition,
      jingleLabel,
      muted,
      volume,
      currentTime,
      duration,
      errorMessage,
      gdriveFallbackUrl,
      collapsed,
      togglePlay,
      playTrackAt,
      playNext,
      playPrev,
      switchMode,
      reshuffleQueue,
      toggleMute,
      setVolume,
      seekTo,
      triggerStinger,
      refreshRadioFeed,
    ]
  );

  return (
    <RadioContext.Provider value={value}>
      {children}

      {/* Persistent Global Audio Engine (continues seamlessly across page navigations) */}
      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={(e) => {
          if (modeRef.current === 'archive') {
            setCurrentTime(e.currentTarget.currentTime || 0);
          }
        }}
        onLoadedMetadata={(e) => {
          if (modeRef.current === 'archive') {
            setDuration(e.currentTarget.duration || 0);
          }
        }}
        onEnded={() => {
          if (modeRef.current === 'archive') {
            playNext(false);
          }
        }}
        onError={() => {
          if (modeRef.current === 'live') {
            if (playingRef.current) {
              setErrorMessage('تعذر الاتصال برابط البث المباشر حالياً.');
              setPlaying(false);
            }
            return;
          }
          if (currentTrack?.gdriveFileId) {
            setGdriveFallbackUrl(`https://drive.google.com/file/d/${currentTrack.gdriveFileId}/preview`);
            setErrorMessage('يحتاج هذا التسجيل إلى تشغيله عبر نافذة Google Drive المدمجة أدناه أو الانتقال للتالي.');
            setPlaying(false);
          } else if (playingRef.current && queue.length > 1) {
            // Auto-skip broken track smoothly in radio mode
            playNext(false);
          } else {
            setErrorMessage('تعذر تحميل هذا المقطع الصوتي.');
            setPlaying(false);
          }
        }}
      />

      {/* Hidden Audio-Only YouTube Player (zero visual video box shown to visitors) */}
      {hiddenYtSrc && (
        <div
          aria-hidden="true"
          className="fixed -bottom-24 -left-24 w-px h-px opacity-0 pointer-events-none overflow-hidden"
        >
          <iframe
            ref={ytIframeRef}
            key={`${currentTrack?.key}-${hiddenYtSrc}`}
            src={hiddenYtSrc}
            title="YouTube Radio Audio Engine"
            allow="autoplay; encrypted-media"
            onLoad={() => {
              if (ytIframeRef.current?.contentWindow) {
                try {
                  ytIframeRef.current.contentWindow.postMessage(
                    JSON.stringify({ event: 'listening', id: 1 }),
                    '*'
                  );
                  sendYouTubeAudioCommand(ytIframeRef.current, 'setVolume', [Math.round(volume * 100)]);
                  sendYouTubeAudioCommand(ytIframeRef.current, muted ? 'mute' : 'unMute');
                } catch {
                  // ignore
                }
              }
            }}
          />
        </div>
      )}
    </RadioContext.Provider>
  );
}

export function useRadio(): RadioContextValue {
  const ctx = useContext(RadioContext);
  if (!ctx) throw new Error('useRadio must be used within RadioProvider');
  return ctx;
}
