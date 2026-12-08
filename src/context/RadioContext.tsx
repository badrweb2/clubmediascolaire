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
  playRadioStationIntro,
  playRadioTransitionStinger,
  playRadioTuningSweep,
  sendYouTubeAudioCommand,
} from '../lib/radioEffects.ts';
import { claimAudioPlayback, registerAudioController } from '../lib/audioCoordination.ts';
import type { RadioJingleItem, RadioTickerExtra, RadioTrack } from '../types.ts';

const GLOBAL_RADIO_SOURCE_ID = 'global-radio-station';

export type RadioMode = 'archive' | 'live';

interface RadioContextValue {
  tracks: RadioTrack[];
  queue: RadioTrack[];
  jingles: RadioJingleItem[];
  approvedTickerExtras: RadioTickerExtra[];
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
  playbackRate: number;
  sleepTimerMinutes: number | null;
  sleepRemainingSec: number | null;
  currentTime: number;
  duration: number;
  errorMessage: string;
  gdriveFallbackUrl: string | null;
  collapsed: boolean;
  setCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  togglePlay: () => Promise<void>;
  playNext: (withTuningEffect?: boolean) => Promise<void>;
  playPrev: () => Promise<void>;
  switchMode: (nextMode: RadioMode) => Promise<void>;
  toggleMute: () => void;
  setVolume: (val: number) => void;
  setPlaybackRate: (rate: number) => void;
  setSleepTimer: (minutes: number | null) => void;
  seekTo: (sec: number) => void;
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
  const [jingles, setJingles] = useState<RadioJingleItem[]>([]);
  const [approvedTickerExtras, setApprovedTickerExtras] = useState<RadioTickerExtra[]>([]);
  const [activeJingle, setActiveJingle] = useState<{ item: RadioJingleItem; seq: number } | null>(
    null
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<RadioMode>('archive');
  const [playing, setPlaying] = useState(false);
  const [inJingleTransition, setInJingleTransition] = useState(false);
  const [jingleLabel, setJingleLabel] = useState('');
  const [muted, setMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.85);
  const [playbackRate, setPlaybackRateState] = useState(1);
  const [sleepTimerMinutes, setSleepTimerMinutesState] = useState<number | null>(null);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [gdriveFallbackUrl, setGdriveFallbackUrl] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<boolean>(
    () => settings.radio_default_collapsed === '1'
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ytIframeRef = useRef<HTMLIFrameElement | null>(null);
  const hasPlayedIntroRef = useRef(false);
  const playingRef = useRef(false);
  const modeRef = useRef<RadioMode>(mode);
  const advanceInProgressRef = useRef(false);
  const jinglesRef = useRef<RadioJingleItem[]>([]);
  const activeJingleRef = useRef<{ item: RadioJingleItem; seq: number } | null>(null);
  const lastJingleIdRef = useRef<string | null>(null);
  const jingleSeqRef = useRef(0);
  const tracksSinceJingleRef = useRef(0);
  const queueRef = useRef<RadioTrack[]>([]);
  const currentIndexRef = useRef(0);

  playingRef.current = playing;
  modeRef.current = mode;
  jinglesRef.current = jingles;
  activeJingleRef.current = activeJingle;
  queueRef.current = queue;
  currentIndexRef.current = currentIndex;

  const effectsEnabled = isSettingEnabled(settings.radio_effects_enabled);
  const shuffleEnabled = isSettingEnabled(settings.radio_shuffle_enabled);
  const hasExternalGdriveAudio = (settings.radio_gdrive_audio_url || '').trim().length > 0;
  const effectiveShuffle = shuffleEnabled || hasExternalGdriveAudio;
  const liveStreamUrl = (settings.radio_live_stream_url || '').trim();
  const hasLiveStream = Boolean(liveStreamUrl && isSafeUrl(liveStreamUrl));
  const liveActive = hasLiveStream && isSettingEnabled(settings.radio_live_active);

  useEffect(() => {
    setCollapsed(settings.radio_default_collapsed === '1');
  }, [settings.radio_default_collapsed]);

  useEffect(() => {
    return registerAudioController(GLOBAL_RADIO_SOURCE_ID, () => {
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
      if (ytIframeRef.current) {
        sendYouTubeAudioCommand(ytIframeRef.current, 'pauseVideo');
      }
      setInJingleTransition(false);
      setJingleLabel('');
      setPlaying(false);
    });
  }, []);

  const refreshRadioFeed = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/public/radio');
      if (!res.ok) return;
      const data = (await res.json()) as {
        tracks?: RadioTrack[];
        jingles?: RadioJingleItem[];
        approvedTickerExtras?: RadioTickerExtra[];
      };
      const fetched = Array.isArray(data.tracks) ? data.tracks : [];
      const fetchedJingles = Array.isArray(data.jingles) ? data.jingles : [];
      const fetchedExtras = Array.isArray(data.approvedTickerExtras) ? data.approvedTickerExtras : [];
      setTracks(fetched);
      setJingles(fetchedJingles);
      setApprovedTickerExtras(fetchedExtras);
      const nextQueue = effectiveShuffle ? shuffleArray(fetched) : fetched;
      setQueue(nextQueue);
      setCurrentIndex((prev) => (prev < nextQueue.length ? prev : 0));
    } catch {
      // ignore transient network errors
    } finally {
      setLoading(false);
    }
  }, [effectiveShuffle]);

  useEffect(() => {
    refreshRadioFeed();
  }, [
    refreshRadioFeed,
    settings.radio_category_ids_json,
    settings.radio_include_video_as_audio,
    settings.radio_shuffle_enabled,
    settings.radio_gdrive_audio_url,
    settings.radio_jingle_url,
    settings.radio_ticker_include_requests,
    settings.radio_ticker_include_comments,
    settings.comments_enabled,
  ]);

  const currentTrack = mode === 'archive' ? queue[currentIndex] || null : null;
  const nextTrack =
    mode === 'archive' && queue.length > 1
      ? queue[(currentIndex + 1) % queue.length]
      : null;

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      audioRef.current.muted = muted;
      audioRef.current.playbackRate = playbackRate;
    }
    if (ytIframeRef.current) {
      sendYouTubeAudioCommand(ytIframeRef.current, 'setVolume', [Math.round(volume * 100)]);
      sendYouTubeAudioCommand(ytIframeRef.current, muted ? 'mute' : 'unMute');
    }
  }, [volume, muted, playbackRate, currentTrack?.youtubeId, playing, activeJingle]);

  useEffect(() => {
    if (sleepRemainingSec === null) return;
    if (sleepRemainingSec <= 0) {
      if (audioRef.current) audioRef.current.pause();
      if (ytIframeRef.current) sendYouTubeAudioCommand(ytIframeRef.current, 'pauseVideo');
      setPlaying(false);
      setSleepTimerMinutesState(null);
      setSleepRemainingSec(null);
      return;
    }
    const timer = window.setInterval(() => {
      setSleepRemainingSec((prev) => (prev === null ? null : Math.max(0, prev - 1)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sleepRemainingSec]);

  const pickRandomJingle = useCallback((): RadioJingleItem | null => {
    const list = jinglesRef.current;
    if (list.length === 0) return null;
    if (list.length === 1) {
      lastJingleIdRef.current = list[0].id;
      return list[0];
    }
    const candidates = list.filter((item) => item.id !== lastJingleIdRef.current);
    const pool = candidates.length > 0 ? candidates : list;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    lastJingleIdRef.current = chosen.id;
    return chosen;
  }, []);

  const advanceToNextTrack = useCallback(
    async (opts?: { delta?: 1 | -1; withSweep?: boolean; withSynthBumper?: boolean; autoStart?: boolean }) => {
      if (advanceInProgressRef.current) return;
      const list = queueRef.current;
      if (list.length === 0) return;

      advanceInProgressRef.current = true;
      setErrorMessage('');
      setGdriveFallbackUrl(null);
      setActiveJingle(null);
      setCurrentTime(0);
      setDuration(0);

      if (audioRef.current) audioRef.current.pause();
      if (ytIframeRef.current) sendYouTubeAudioCommand(ytIframeRef.current, 'pauseVideo');

      const shouldPlay = opts?.autoStart ?? playingRef.current;
      const delta = opts?.delta ?? 1;

      try {
        if (shouldPlay && effectsEnabled) {
          if (opts?.withSweep) {
            setInJingleTransition(true);
            setJingleLabel('انتقال موجي...');
            await playRadioTuningSweep();
          } else if (opts?.withSynthBumper) {
            setInJingleTransition(true);
            setJingleLabel('فاصل إذاعي...');
            await playRadioTransitionStinger();
          }
        }
      } finally {
        setInJingleTransition(false);
        setJingleLabel('');

        let nextIdx = (currentIndexRef.current + delta + list.length) % list.length;
        if (delta === 1 && currentIndexRef.current === list.length - 1 && effectiveShuffle && list.length > 1) {
          const reshuffled = shuffleArray(list);
          setQueue(reshuffled);
          nextIdx = 0;
        }
        setCurrentIndex(nextIdx);
        if (shouldPlay) {
          claimAudioPlayback(GLOBAL_RADIO_SOURCE_ID);
          setPlaying(true);
        }
        advanceInProgressRef.current = false;
      }
    },
    [effectsEnabled, effectiveShuffle]
  );

  const startRandomAdJingle = useCallback(() => {
    const picked = pickRandomJingle();
    if (!picked) return false;
    claimAudioPlayback(GLOBAL_RADIO_SOURCE_ID);
    if (ytIframeRef.current) sendYouTubeAudioCommand(ytIframeRef.current, 'pauseVideo');
    setErrorMessage('');
    setGdriveFallbackUrl(null);
    setCurrentTime(0);
    setDuration(0);
    jingleSeqRef.current += 1;
    setInJingleTransition(true);
    setJingleLabel(picked.title ? `فاصل إعلاني: ${picked.title}` : 'فاصل إعلاني إذاعي');
    setActiveJingle({ item: picked, seq: jingleSeqRef.current });
    setPlaying(true);
    return true;
  }, [pickRandomJingle]);

  const handleTrackCompleted = useCallback(() => {
    if (modeRef.current !== 'archive' || !playingRef.current) return;
    // If an ad jingle just finished, advance to next random radio audio track
    if (activeJingleRef.current) {
      tracksSinceJingleRef.current = 0;
      advanceToNextTrack({ delta: 1, autoStart: true });
      return;
    }
    tracksSinceJingleRef.current += 1;
    const freq = Math.max(1, Math.min(3, Number(settings.radio_jingle_frequency) || 1));
    if (tracksSinceJingleRef.current < freq) {
      advanceToNextTrack({ delta: 1, withSynthBumper: false, autoStart: true });
      return;
    }
    tracksSinceJingleRef.current = 0;
    // Play a random ad jingle from radio_jingle_url before next track
    if (jinglesRef.current.length > 0) {
      startRandomAdJingle();
      return;
    }
    // Fallback to built-in synth stinger between tracks if enabled
    advanceToNextTrack({ delta: 1, withSynthBumper: effectsEnabled, autoStart: true });
  }, [advanceToNextTrack, effectsEnabled, settings.radio_jingle_frequency, startRandomAdJingle]);

  const playNext = useCallback(
    async (withTuningEffect = true) => {
      await advanceToNextTrack({ delta: 1, withSweep: withTuningEffect, autoStart: true });
    },
    [advanceToNextTrack]
  );

  const playPrev = useCallback(async () => {
    await advanceToNextTrack({ delta: -1, withSweep: true, autoStart: true });
  }, [advanceToNextTrack]);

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
        claimAudioPlayback(GLOBAL_RADIO_SOURCE_ID);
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

    // Archive / Radio Track Mode (or active Ad Jingle)
    if (!currentTrack && !activeJingle) {
      setErrorMessage('لا توجد مقاطع صوتية منشورة في المحاور المحددة بعد.');
      return;
    }

    if (playing) {
      if (currentTrack?.youtubeId && !activeJingle && ytIframeRef.current) {
        sendYouTubeAudioCommand(ytIframeRef.current, 'pauseVideo');
      } else if (audioRef.current) {
        audioRef.current.pause();
      }
      setPlaying(false);
      return;
    }

    claimAudioPlayback(GLOBAL_RADIO_SOURCE_ID);
    if (!hasPlayedIntroRef.current && effectsEnabled) {
      hasPlayedIntroRef.current = true;
      playRadioStationIntro();
    }

    setPlaying(true);
    if (currentTrack?.youtubeId && !activeJingle) {
      sendYouTubeAudioCommand(ytIframeRef.current, 'playVideo');
    } else if (audioRef.current) {
      try {
        await audioRef.current.play();
      } catch {
        // handled by audio onError or browser interaction policy
      }
    }
  }, [mode, hasLiveStream, liveStreamUrl, playing, effectsEnabled, currentTrack, activeJingle]);

  // Sync HTMLAudio src & playback whenever currentTrack, activeJingle, or mode changes
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    if (mode === 'live') {
      if (hasLiveStream && el.src !== liveStreamUrl) {
        el.setAttribute('data-track-key', `live:${liveStreamUrl}`);
        el.src = liveStreamUrl;
      }
      if (playing && hasLiveStream) {
        el.play().catch(() => {
          setErrorMessage('تعذر الاتصال بالبث المباشر الحي.');
          setPlaying(false);
        });
      }
      return;
    }

    // Ad Jingle Playback Takes Priority Over Regular Track
    if (activeJingle) {
      const jingleKey = `jingle:${activeJingle.item.id}:${activeJingle.seq}`;
      if (el.getAttribute('data-track-key') !== jingleKey) {
        el.setAttribute('data-track-key', jingleKey);
        el.src = activeJingle.item.streamUrl;
        el.load();
      }
      if (playing) {
        el.play().catch(() => {
          advanceToNextTrack({ delta: 1, autoStart: true });
        });
      }
      return;
    }

    if (!currentTrack || currentTrack.youtubeId) {
      el.pause();
      el.removeAttribute('src');
      el.removeAttribute('data-track-key');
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
  }, [
    mode,
    hasLiveStream,
    liveStreamUrl,
    currentTrack,
    activeJingle,
    playing,
    inJingleTransition,
    advanceToNextTrack,
  ]);

  // Listen for YouTube audio-only iframe state changes (0 = ended)
  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      if (!currentTrack?.youtubeId || activeJingleRef.current || modeRef.current !== 'archive') return;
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
            handleTrackCompleted();
          }
        }
      } catch {
        // ignore non-YouTube postMessages
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [currentTrack?.youtubeId, handleTrackCompleted]);

  const switchMode = useCallback(
    async (nextMode: RadioMode) => {
      if (nextMode === mode) return;
      setErrorMessage('');
      setGdriveFallbackUrl(null);
      setActiveJingle(null);

      if (audioRef.current) audioRef.current.pause();
      if (ytIframeRef.current) sendYouTubeAudioCommand(ytIframeRef.current, 'pauseVideo');

      if (nextMode === 'live' && !hasLiveStream) {
        setMode('live');
        setPlaying(false);
        return;
      }

      if (effectsEnabled) {
        setInJingleTransition(true);
        setJingleLabel(nextMode === 'live' ? 'تحويل إلى البث المباشر...' : 'العودة إلى بث الإذاعة...');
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

  const setPlaybackRate = useCallback((nextRate: number) => {
    const allowed = [0.75, 1, 1.25, 1.5, 2];
    const valid = allowed.includes(nextRate) ? nextRate : 1;
    setPlaybackRateState(valid);
    if (audioRef.current) {
      audioRef.current.playbackRate = valid;
    }
  }, []);

  const setSleepTimer = useCallback((minutes: number | null) => {
    if (!minutes || minutes <= 0) {
      setSleepTimerMinutesState(null);
      setSleepRemainingSec(null);
      return;
    }
    setSleepTimerMinutesState(minutes);
    setSleepRemainingSec(Math.round(minutes * 60));
  }, []);

  const seekTo = useCallback(
    (sec: number) => {
      if (audioRef.current && !currentTrack?.youtubeId && !activeJingleRef.current && modeRef.current === 'archive') {
        audioRef.current.currentTime = Math.max(0, sec);
        setCurrentTime(Math.max(0, sec));
      }
    },
    [currentTrack?.youtubeId]
  );

  const ytOrigin = typeof window !== 'undefined' ? encodeURIComponent(window.location.origin) : '';
  const hiddenYtSrc =
    mode === 'archive' && playing && !inJingleTransition && !activeJingle && currentTrack?.youtubeId
      ? `https://www.youtube.com/embed/${currentTrack.youtubeId}?autoplay=1&enablejsapi=1&playsinline=1&rel=0&origin=${ytOrigin}`
      : '';

  const value = useMemo<RadioContextValue>(
    () => ({
      tracks,
      queue,
      jingles,
      approvedTickerExtras,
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
      playbackRate,
      sleepTimerMinutes,
      sleepRemainingSec,
      currentTime,
      duration,
      errorMessage,
      gdriveFallbackUrl,
      collapsed,
      setCollapsed,
      togglePlay,
      playNext,
      playPrev,
      switchMode,
      toggleMute,
      setVolume,
      setPlaybackRate,
      setSleepTimer,
      seekTo,
      refreshRadioFeed,
    }),
    [
      tracks,
      queue,
      jingles,
      approvedTickerExtras,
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
      playbackRate,
      sleepTimerMinutes,
      sleepRemainingSec,
      currentTime,
      duration,
      errorMessage,
      gdriveFallbackUrl,
      collapsed,
      togglePlay,
      playNext,
      playPrev,
      switchMode,
      toggleMute,
      setVolume,
      setPlaybackRate,
      setSleepTimer,
      seekTo,
      refreshRadioFeed,
    ]
  );

  return (
    <RadioContext.Provider value={value}>
      {children}

      {/* Persistent Global Audio Engine (continues seamlessly across page navigations) */}
      <audio
        ref={audioRef}
        data-audio-source-id={GLOBAL_RADIO_SOURCE_ID}
        preload="none"
        onPlay={() => {
          claimAudioPlayback(GLOBAL_RADIO_SOURCE_ID);
        }}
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
          handleTrackCompleted();
        }}
        onError={() => {
          if (modeRef.current === 'live') {
            if (playingRef.current) {
              setErrorMessage('تعذر الاتصال برابط البث المباشر حالياً.');
              setPlaying(false);
            }
            return;
          }
          if (activeJingleRef.current) {
            // Skip unreachable ad jingle gracefully and continue radio broadcast
            advanceToNextTrack({ delta: 1, autoStart: playingRef.current });
            return;
          }
          if (currentTrack?.gdriveFileId) {
            setGdriveFallbackUrl(`https://drive.google.com/file/d/${currentTrack.gdriveFileId}/preview`);
            setErrorMessage('يحتاج هذا التسجيل إلى تشغيله عبر نافذة Google Drive المدمجة أدناه أو الانتقال للتالي.');
            setPlaying(false);
          } else if (playingRef.current && queue.length > 1) {
            advanceToNextTrack({ delta: 1, autoStart: true });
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
