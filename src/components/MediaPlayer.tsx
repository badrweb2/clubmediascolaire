import React, { useEffect, useId, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
  AlertCircle,
  Images,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { claimAudioPlayback, registerAudioController } from '../lib/audioCoordination.ts';
import type { ContentType, ExtraMediaItem, GalleryLayoutMode, SourceMethod } from '../types.ts';
import {
  CONTENT_TYPE_LABELS,
  buildGdriveAudioProxyUrl,
  detectDirectFileType,
  extractGoogleDriveInfo,
  isSafeUrl,
  normalizeImageUrl,
} from '../lib/mediaUtils.ts';
import { extractGoogleDriveFolderId, parseMultiUrlInput } from '../lib/gdriveFolder.ts';
import { isSettingEnabled, VALID_GALLERY_LAYOUT_MODES } from '../lib/settingsDefaults.ts';

interface MediaPlayerProps {
  title: string;
  primaryMediaTitle?: string;
  contentType: ContentType;
  sourceMethod: SourceMethod;
  embedUrl: string;
  originalUrl: string;
  introAudioUrl?: string;
  thumbnailUrl?: string;
  galleryUrls?: string[];
  extraMedia?: ExtraMediaItem[];
  compact?: boolean;
  isAdminPreview?: boolean;
}

function resolvePlayableAudioSource(rawUrl: string): { src: string; fallbackDriveUrl?: string } {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed || !isSafeUrl(trimmed)) return { src: '' };
  const gdrive = extractGoogleDriveInfo(trimmed);
  if (gdrive && gdrive.kind === 'file' && gdrive.fileId) {
    return {
      src: buildGdriveAudioProxyUrl(gdrive.fileId),
      fallbackDriveUrl: `https://drive.google.com/file/d/${gdrive.fileId}/preview`,
    };
  }
  return { src: trimmed };
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function AudioRadioPlayer({
  src,
  introSrc,
  fallbackDriveUrl,
  title,
  thumbnailUrl,
  compact = false,
}: {
  src: string;
  introSrc?: string;
  fallbackDriveUrl?: string;
  title: string;
  thumbnailUrl?: string;
  compact?: boolean;
}) {
  const { settings, globalAudioIntros } = useApp();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const autoContinueRef = useRef(false);
  const sourceId = `audio-player-${useId()}`;

  const explicitIntro = (introSrc || '').trim();
  const globalCandidateUrls = React.useMemo(() => {
    if (explicitIntro) return [explicitIntro];
    if (globalAudioIntros.length > 0) return globalAudioIntros;
    return parseMultiUrlInput(settings.global_audio_intro_url || '').filter(
      (u) => !extractGoogleDriveFolderId(u)
    );
  }, [explicitIntro, globalAudioIntros, settings.global_audio_intro_url]);

  const [pickedIntroUrl, setPickedIntroUrl] = useState<string>(() => {
    if (globalCandidateUrls.length === 0) return '';
    return globalCandidateUrls[Math.floor(Math.random() * globalCandidateUrls.length)] || '';
  });

  useEffect(() => {
    if (globalCandidateUrls.length === 0) {
      setPickedIntroUrl('');
      return;
    }
    const nextPick =
      globalCandidateUrls[Math.floor(Math.random() * globalCandidateUrls.length)] || '';
    setPickedIntroUrl(nextPick);
  }, [src, explicitIntro, globalCandidateUrls]);

  const resolvedIntro = resolvePlayableAudioSource(explicitIntro || pickedIntroUrl);
  const resolvedMain = resolvePlayableAudioSource(src);
  const hasIntro = Boolean(resolvedIntro.src);

  const [phase, setPhase] = useState<'intro' | 'main'>(() => (hasIntro ? 'intro' : 'main'));
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [error, setError] = useState(false);
  const [useDriveIframeFallback, setUseDriveIframeFallback] = useState(false);
  const [thumbError, setThumbError] = useState(false);

  const resolvedThumb = thumbnailUrl ? normalizeImageUrl(thumbnailUrl) : '';
  const activeSrc = phase === 'intro' && resolvedIntro.src ? resolvedIntro.src : resolvedMain.src;
  const effectiveFallbackUrl = fallbackDriveUrl || resolvedMain.fallbackDriveUrl || '';

  useEffect(() => {
    autoContinueRef.current = false;
    setPhase(hasIntro ? 'intro' : 'main');
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setError(false);
    setUseDriveIframeFallback(false);
  }, [src, explicitIntro, hasIntro]);

  useEffect(() => {
    setThumbError(false);
  }, [resolvedThumb]);

  useEffect(() => {
    return registerAudioController(sourceId, () => {
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
      autoContinueRef.current = false;
      setPlaying(false);
    });
  }, [sourceId]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !activeSrc) return;
    el.playbackRate = rate;
    el.muted = muted;
    if (autoContinueRef.current) {
      autoContinueRef.current = false;
      claimAudioPlayback(sourceId);
      el.load();
      el.play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }
  }, [activeSrc, phase, sourceId]);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      claimAudioPlayback(sourceId);
      try {
        el.playbackRate = rate;
        await el.play();
        setPlaying(true);
      } catch {
        if (phase === 'intro' && resolvedMain.src) {
          autoContinueRef.current = true;
          setPhase('main');
        } else if (effectiveFallbackUrl) {
          setUseDriveIframeFallback(true);
        } else {
          setError(true);
        }
      }
    }
  };

  const skip = (delta: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, Math.min(el.duration || 0, el.currentTime + delta));
  };

  const cycleRate = () => {
    const el = audioRef.current;
    const next = rate === 1 ? 1.25 : rate === 1.25 ? 1.5 : 1;
    setRate(next);
    if (el) el.playbackRate = next;
  };

  const toggleMute = () => {
    const el = audioRef.current;
    const next = !muted;
    setMuted(next);
    if (el) el.muted = next;
  };

  const handleEnded = () => {
    if (phase === 'intro' && resolvedMain.src) {
      autoContinueRef.current = true;
      setCurrentTime(0);
      setDuration(0);
      setPhase('main');
      return;
    }
    setPlaying(false);
    if (hasIntro) {
      if (!explicitIntro && globalCandidateUrls.length > 1) {
        setPickedIntroUrl(
          globalCandidateUrls[Math.floor(Math.random() * globalCandidateUrls.length)] || ''
        );
      }
      setPhase('intro');
      setCurrentTime(0);
    }
  };

  const handleAudioError = () => {
    if (phase === 'intro' && resolvedMain.src) {
      autoContinueRef.current = playing;
      setPhase('main');
      return;
    }
    if (effectiveFallbackUrl) {
      setUseDriveIframeFallback(true);
      setPlaying(false);
      return;
    }
    setError(true);
  };

  if (useDriveIframeFallback && effectiveFallbackUrl) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-b border-slate-200">
          <span className="text-xs text-slate-600">مشغل Google Drive الصوتي — {title}</span>
        </div>
        <iframe
          src={effectiveFallbackUrl}
          title={title}
          className="w-full h-[140px] border-0"
          allow="autoplay; encrypted-media"
        />
      </div>
    );
  }

  return (
    <div
      className={`bg-white border border-slate-200 rounded-xl ${
        compact ? 'p-4' : 'p-6 md:p-8'
      }`}
    >
      <audio
        ref={audioRef}
        data-audio-source-id={sourceId}
        src={activeSrc}
        preload="metadata"
        onPlay={() => claimAudioPlayback(sourceId)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0);
          e.currentTarget.playbackRate = rate;
        }}
        onEnded={handleEnded}
        onError={handleAudioError}
      />

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
        {resolvedThumb && isSafeUrl(resolvedThumb) && !thumbError ? (
          <div
            className={`${
              compact ? 'w-28 h-20' : 'w-full sm:w-44 h-28'
            } rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden p-1 shrink-0`}
          >
            <img
              key={resolvedThumb}
              src={resolvedThumb}
              alt={title}
              referrerPolicy="no-referrer"
              onError={() => setThumbError(true)}
              className="w-full h-full object-contain rounded"
            />
          </div>
        ) : (
          <div
            className={`${
              compact ? 'w-24 h-20' : 'w-28 h-24'
            } rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-[#1E40AF] shrink-0`}
          >
            <Volume2 className="w-7 h-7" />
          </div>
        )}

        <div className="flex-1 min-w-0 w-full">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
            <span>مشغل الإذاعة والتسجيلات الصوتية</span>
            {hasIntro && (
              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1E40AF] font-medium text-[11px]">
                {phase === 'intro' ? 'المقدمة الصوتية' : 'المقطع الرئيسي'}
              </span>
            )}
          </div>
          <h4 className="text-base md:text-lg font-semibold text-slate-900 truncate mb-3">
            {title}
          </h4>

          {error ? (
            <div className="flex items-center gap-2 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>تعذر تحميل الملف الصوتي. يرجى التأكد من صلاحية رابط الصوت.</span>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={duration || 1}
                  step={0.1}
                  value={currentTime}
                  aria-label="شريط التقدم الصوتي"
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (audioRef.current) audioRef.current.currentTime = val;
                    setCurrentTime(val);
                  }}
                  className="w-full accent-[#1E40AF] cursor-pointer h-1.5 bg-slate-200 rounded-lg"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1E40AF] text-white text-sm font-medium hover:bg-[#1E3A8A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>{playing ? 'إيقاف مؤقت' : 'تشغيل'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => skip(-10)}
                    title="تقديم 10 ثوانٍ"
                    aria-label="تقديم 10 ثوانٍ"
                    className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => skip(10)}
                    title="تأخير 10 ثوانٍ"
                    aria-label="تأخير 10 ثوانٍ"
                    className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={cycleRate}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono tabular-nums text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    {rate}x
                  </button>

                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
                    className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                </div>

                <div className="text-xs font-mono tabular-nums text-slate-500" dir="ltr">
                  {formatSeconds(currentTime)} / {formatSeconds(duration)}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function UnifiedLightboxModal({
  images,
  title,
  activeIdx,
  onChangeIdx,
  onClose,
}: {
  images: string[];
  title: string;
  activeIdx: number;
  onChangeIdx: React.Dispatch<React.SetStateAction<number | null>>;
  onClose: () => void;
}) {
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    setZoom(1);
  }, [activeIdx]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && images.length > 1) {
        onChangeIdx((prev) =>
          prev === null ? 0 : (prev - 1 + images.length) % images.length
        );
      }
      if (e.key === 'ArrowLeft' && images.length > 1) {
        onChangeIdx((prev) => (prev === null ? 0 : (prev + 1) % images.length));
      }
      if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))));
      }
      if (e.key === '-') {
        setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [images.length, onChangeIdx, onClose]);

  const currentSrc = images[activeIdx];
  if (!currentSrc) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/94 flex flex-col items-center justify-between p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Top Bar */}
      <div className="w-full max-w-6xl flex flex-wrap items-center justify-between gap-3 text-white">
        <span className="text-sm font-medium truncate">
          {title} — صورة {activeIdx + 1} من {images.length}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
            aria-label="تصغير الصورة"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono tabular-nums px-2">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
            aria-label="تكبير الصورة"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs cursor-pointer"
          >
            100%
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-medium cursor-pointer mr-1"
          >
            <X className="w-4 h-4" />
            <span>إغلاق</span>
          </button>
        </div>
      </div>

      {/* Main Zoomable Image Viewport */}
      <div className="relative flex-1 w-full max-w-6xl flex items-center justify-center overflow-auto my-3">
        <img
          src={currentSrc}
          alt={`${title} - ${activeIdx + 1}`}
          referrerPolicy="no-referrer"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
          className="max-w-full max-h-[76vh] object-contain rounded-xl transition-transform duration-200 select-none"
        />

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                onChangeIdx((prev) =>
                  prev === null ? 0 : (prev - 1 + images.length) % images.length
                )
              }
              aria-label="الصورة السابقة"
              className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 text-slate-900 shadow-lg hover:bg-white cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeIdx((prev) => (prev === null ? 0 : (prev + 1) % images.length))
              }
              aria-label="الصورة التالية"
              className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 text-slate-900 shadow-lg hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Bottom Thumbnail Strip */}
      {images.length > 1 && (
        <div className="w-full max-w-4xl flex items-center justify-center gap-2 overflow-x-auto pb-1">
          {images.map((imgUrl, idx) => (
            <button
              key={`${imgUrl}-${idx}`}
              type="button"
              onClick={() => onChangeIdx(idx)}
              className={`shrink-0 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                idx === activeIdx
                  ? 'border-blue-400 scale-105'
                  : 'border-white/20 opacity-60 hover:opacity-100'
              }`}
            >
              <img
                src={imgUrl}
                alt={`${title} - مصغرة ${idx + 1}`}
                referrerPolicy="no-referrer"
                className="w-16 h-12 object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function MultiLayoutGalleryRenderer({
  images,
  title,
  compact = false,
  sectionTitle,
}: {
  images: string[];
  title: string;
  compact?: boolean;
  sectionTitle?: string;
}) {
  const { settings } = useApp();
  const safeImages = images.map(normalizeImageUrl).filter(isSafeUrl);

  const rawLayout = settings.gallery_layout_mode as GalleryLayoutMode;
  const layoutMode: GalleryLayoutMode = VALID_GALLERY_LAYOUT_MODES.includes(rawLayout)
    ? rawLayout
    : 'grid';
  const clickZoomEnabled = isSettingEnabled(settings.gallery_click_zoom);
  const showCaptions = isSettingEnabled(settings.gallery_show_captions);

  const [activeIndex, setActiveIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const carouselCardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [carouselIdx, setCarouselIdx] = useState(0);

  useEffect(() => {
    setZoom(1);
    setActiveIndex(0);
    setCarouselIdx(0);
  }, [safeImages.length]);

  const openAt = (idx: number) => {
    if (!clickZoomEnabled) {
      setActiveIndex(idx);
      return;
    }
    setLightboxIdx(idx);
  };

  if (safeImages.length === 0) {
    return (
      <div className="bg-slate-100 border border-slate-200 rounded-xl p-10 text-center text-slate-500">
        لا توجد صورة متاحة للعرض حالياً.
      </div>
    );
  }

  const currentSrc = safeImages[activeIndex] || safeImages[0];

  const scrollCarousel = (delta: -1 | 1) => {
    const nextIdx = (carouselIdx + delta + safeImages.length) % safeImages.length;
    setCarouselIdx(nextIdx);
    const targetCard = carouselCardRefs.current[nextIdx];
    if (targetCard) {
      targetCard.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  };

  const renderCard = (imgUrl: string, idx: number, aspectClass = 'aspect-[4/3]') => (
    <button
      key={`${imgUrl}-${idx}`}
      type="button"
      onClick={() => openAt(idx)}
      className={`group relative bg-slate-50 border border-slate-200 rounded-xl overflow-hidden p-2 flex flex-col items-center justify-center transition-all duration-300 text-right w-full ${
        clickZoomEnabled
          ? 'hover:border-[#1E40AF]/60 hover:shadow-md cursor-zoom-in'
          : 'cursor-default'
      }`}
    >
      <div className={`w-full ${aspectClass} flex items-center justify-center overflow-hidden rounded-lg bg-white relative`}>
        <img
          src={imgUrl}
          alt={`${title} - صورة ${idx + 1}`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
        />
        {clickZoomEnabled && (
          <span className="absolute bottom-2 left-2 px-2 py-1 rounded-md bg-slate-900/75 text-white text-[10px] inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <ZoomIn className="w-3 h-3" />
            <span>تكبير</span>
          </span>
        )}
      </div>
      {showCaptions && (
        <div className="w-full flex items-center justify-between pt-2 px-1 text-xs text-slate-500">
          <span className="font-medium text-slate-700">صورة {idx + 1}</span>
          {clickZoomEnabled && (
            <span className="inline-flex items-center gap-1 text-[#1E40AF] opacity-85 group-hover:opacity-100">
              <Maximize2 className="w-3.5 h-3.5" />
              <span>عرض مكبر</span>
            </span>
          )}
        </div>
      )}
    </button>
  );

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Images className="w-4 h-4 text-[#1E40AF]" />
          <span>
            {sectionTitle ||
              (safeImages.length > 1
                ? `معرض الصور (${safeImages.length} صور)`
                : 'معاينة الصورة')}
          </span>
        </div>
        {clickZoomEnabled && (
          <span className="text-xs text-slate-500">انقر على أي صورة لفتحها مكبرة</span>
        )}
      </div>

      {/* Layout 1: Showcase (Primary big viewer + thumbnail strip) */}
      {layoutMode === 'showcase' && (
        <div className="space-y-4">
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-200 bg-slate-50">
              <span className="text-xs text-slate-600 tabular-nums">
                الصورة {activeIndex + 1} من {safeImages.length}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
                  aria-label="تصغير"
                  className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono tabular-nums text-slate-600 px-1.5">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                  aria-label="تكبير"
                  className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  className="px-2 py-1 rounded-md border border-slate-200 bg-white text-xs text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  100%
                </button>
                {clickZoomEnabled && (
                  <button
                    type="button"
                    onClick={() => setLightboxIdx(activeIndex)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-slate-900 text-white text-xs hover:bg-slate-800 cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>فتح مكبرة</span>
                  </button>
                )}
              </div>
            </div>

            <div className="relative bg-slate-100 flex items-center justify-center overflow-auto min-h-[320px] max-h-[540px] p-4">
              <img
                src={currentSrc}
                alt={`${title} - ${activeIndex + 1}`}
                referrerPolicy="no-referrer"
                onClick={() => openAt(activeIndex)}
                style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                className={`max-w-full max-h-[480px] object-contain rounded-lg transition-transform duration-200 ${
                  clickZoomEnabled ? 'cursor-zoom-in' : ''
                }`}
              />

              {safeImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((prev) => (prev - 1 + safeImages.length) % safeImages.length)
                    }
                    aria-label="الصورة السابقة"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 border border-slate-200 text-slate-800 shadow-sm hover:bg-white cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((prev) => (prev + 1) % safeImages.length)}
                    aria-label="الصورة التالية"
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 border border-slate-200 text-slate-800 shadow-sm hover:bg-white cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
          </div>

          {safeImages.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {safeImages.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`shrink-0 rounded-lg overflow-hidden border-2 transition-colors cursor-pointer ${
                    idx === activeIndex
                      ? 'border-[#1E40AF]'
                      : 'border-slate-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${title} - مصغرة ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-24 h-16 object-contain bg-slate-50 p-0.5"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Layout 2: Grid (Default coordinated gallery grid) */}
      {layoutMode === 'grid' && (
        <div
          className={`grid gap-4 ${
            compact
              ? 'grid-cols-1 sm:grid-cols-2'
              : safeImages.length === 1
                ? 'grid-cols-1 max-w-2xl mx-auto'
                : safeImages.length === 2
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {safeImages.map((imgUrl, idx) => renderCard(imgUrl, idx))}
        </div>
      )}

      {/* Layout 3: Masonry (Natural proportions artistic columns) */}
      {layoutMode === 'masonry' && (
        <div
          className={
            safeImages.length === 1
              ? 'max-w-2xl mx-auto'
              : compact
                ? 'columns-1 sm:columns-2 gap-4 space-y-4'
                : 'columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4'
          }
        >
          {safeImages.map((imgUrl, idx) => (
            <button
              key={`${imgUrl}-${idx}`}
              type="button"
              onClick={() => openAt(idx)}
              className={`break-inside-avoid group relative w-full bg-slate-50 border border-slate-200 rounded-xl overflow-hidden p-2 block transition-all duration-300 ${
                clickZoomEnabled
                  ? 'hover:border-[#1E40AF]/60 hover:shadow-md cursor-zoom-in'
                  : 'cursor-default'
              }`}
            >
              <div className="relative overflow-hidden rounded-lg bg-white">
                <img
                  src={imgUrl}
                  alt={`${title} - صورة ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {clickZoomEnabled && (
                  <span className="absolute bottom-2 left-2 px-2 py-1 rounded-md bg-slate-900/75 text-white text-[10px] inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <ZoomIn className="w-3 h-3" />
                    <span>تكبير</span>
                  </span>
                )}
              </div>
              {showCaptions && (
                <div className="flex items-center justify-between pt-2 px-1 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">صورة {idx + 1}</span>
                  {clickZoomEnabled && (
                    <span className="inline-flex items-center gap-1 text-[#1E40AF]">
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>تكبير</span>
                    </span>
                  )}
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Layout 4: Carousel (Horizontal snap slider) */}
      {layoutMode === 'carousel' && (
        <div className="relative">
          {safeImages.length > 1 && (
            <div className="flex items-center justify-end gap-2 mb-3">
              <button
                type="button"
                onClick={() => scrollCarousel(-1)}
                aria-label="السابق"
                className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel(1)}
                aria-label="التالي"
                className="p-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          )}

          <div
            className="flex items-stretch gap-4 overflow-x-auto pb-2 snap-x snap-mandatory"
          >
            {safeImages.map((imgUrl, idx) => (
              <div
                key={`${imgUrl}-${idx}`}
                ref={(el) => {
                  carouselCardRefs.current[idx] = el;
                }}
                className="shrink-0 w-[85%] sm:w-[48%] lg:w-[38%] snap-start"
              >
                {renderCard(imgUrl, idx, 'aspect-[4/3]')}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Layout 5: Magazine (First photo featured wide, rest beside/below) */}
      {layoutMode === 'magazine' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={safeImages.length > 1 ? 'lg:col-span-7' : 'lg:col-span-12'}>
            {renderCard(safeImages[0], 0, 'aspect-[16/10]')}
          </div>
          {safeImages.length > 1 && (
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
              {safeImages.slice(1).map((imgUrl, idx) => renderCard(imgUrl, idx + 1, 'aspect-[16/9]'))}
            </div>
          )}
        </div>
      )}

      {lightboxIdx !== null && safeImages[lightboxIdx] && (
        <UnifiedLightboxModal
          images={safeImages}
          title={title}
          activeIdx={lightboxIdx}
          onChangeIdx={setLightboxIdx}
          onClose={() => setLightboxIdx(null)}
        />
      )}
    </div>
  );
}

export function InteractiveImageGallery({
  images,
  title,
  compact = false,
}: {
  images: string[];
  title: string;
  compact?: boolean;
}) {
  return <MultiLayoutGalleryRenderer images={images} title={title} compact={compact} />;
}

export function CoordinatedGallerySection({
  images,
  title,
  compact = false,
}: {
  images: string[];
  title: string;
  compact?: boolean;
}) {
  const safeImages = images.map(normalizeImageUrl).filter(isSafeUrl);
  if (safeImages.length === 0) return null;

  return (
    <MultiLayoutGalleryRenderer
      images={safeImages}
      title={title}
      compact={compact}
      sectionTitle={`الصور المرفقة والمنسقة بالموضوع (${safeImages.length})`}
    />
  );
}

export function MediaPlayer({
  title,
  primaryMediaTitle,
  contentType,
  sourceMethod,
  embedUrl,
  originalUrl,
  introAudioUrl,
  thumbnailUrl,
  galleryUrls = [],
  extraMedia = [],
  compact = false,
  isAdminPreview = false,
}: MediaPlayerProps) {
  const { settings, globalAudioIntros } = useApp();
  const [fullscreenDoc, setFullscreenDoc] = useState(false);
  const [videoError, setVideoError] = useState(false);

  const safeEmbed = isSafeUrl(embedUrl) ? embedUrl : '';
  const validExtraMedia = extraMedia.filter(
    (item) => isSafeUrl(item.embed_url) || isSafeUrl(item.original_url)
  );
  const extraImageUrls = validExtraMedia
    .filter((item) => item.content_type === 'image')
    .map((item) => normalizeImageUrl(item.original_url || item.embed_url))
    .filter(isSafeUrl);
  const nonImageExtraMedia = validExtraMedia.filter(
    (item) => item.content_type !== 'image'
  );
  const combinedGalleryUrls = Array.from(
    new Set(
      [...galleryUrls, ...extraImageUrls]
        .map((u) => (u ? normalizeImageUrl(u) : ''))
        .filter(isSafeUrl)
    )
  );
  const hasGalleryExtras =
    contentType !== 'image' &&
    contentType !== 'project' &&
    combinedGalleryUrls.length > 0;

  const renderPrimaryPlayer = () => {
    if (!safeEmbed && contentType !== 'image' && contentType !== 'project') {
      return (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center">
          <AlertCircle className="w-8 h-8 text-amber-600 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-800">
            {isAdminPreview
              ? 'الرابط المدخل غير مكتمل أو غير صالح للتضمين.'
              : 'هذا المحتوى غير متاح للعرض حالياً.'}
          </p>
        </div>
      );
    }

    // 1. Image / Art Gallery (checked BEFORE gdrive iframe so Drive images also obey gallery_layout_mode & click-zoom)
    if (contentType === 'image') {
      const primaryImg = normalizeImageUrl(originalUrl || safeEmbed || thumbnailUrl || '');
      const imgs = Array.from(
        new Set(
          [primaryImg, thumbnailUrl, ...combinedGalleryUrls]
            .map((u) => (u ? normalizeImageUrl(u) : ''))
            .filter((u) => isSafeUrl(u))
        )
      );
      if (imgs.length > 0) {
        return <InteractiveImageGallery images={imgs} title={title} compact={compact} />;
      }
    }

    // 2. Comprehensive School Project Showcase (Images + Embedded Document/Media, including Drive projects)
    if (contentType === 'project') {
      const isEmbedImage = Boolean(
        safeEmbed &&
          (detectDirectFileType(safeEmbed)?.contentType === 'image' ||
            (sourceMethod === 'gdrive' && detectDirectFileType(originalUrl)?.contentType === 'image'))
      );
      const projectImages = Array.from(
        new Set(
          [
            thumbnailUrl,
            isEmbedImage ? normalizeImageUrl(originalUrl || safeEmbed) : '',
            ...combinedGalleryUrls,
          ]
            .map((u) => (u ? normalizeImageUrl(u) : ''))
            .filter((u) => isSafeUrl(u))
        )
      );

      return (
        <div className="space-y-6">
          {projectImages.length > 0 && (
            <InteractiveImageGallery images={projectImages} title={title} compact={compact} />
          )}

          {safeEmbed && !isEmbedImage && safeEmbed !== normalizeImageUrl(thumbnailUrl || '') && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-b border-slate-200">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <FileText className="w-4 h-4 text-[#1E40AF]" />
                  <span>ملف توثيق المشروع والبحث المرفق</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFullscreenDoc((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-700 hover:text-[#1E40AF] cursor-pointer"
                >
                  {fullscreenDoc ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  <span>{fullscreenDoc ? 'تصغير' : 'توسيع'}</span>
                </button>
              </div>
              <div className={`w-full bg-slate-100 ${fullscreenDoc ? 'h-[80vh]' : 'h-[540px]'}`}>
                <iframe
                  src={safeEmbed}
                  title={`${title} - مرفق المشروع`}
                  className="w-full h-full border-0"
                  allow="autoplay; encrypted-media; fullscreen"
                  allowFullScreen
                />
              </div>
            </div>
          )}

          {!safeEmbed && !projectImages.length && isAdminPreview && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
              أضف صورة غلاف أو رابط ملف للمشروع ({originalUrl || 'بدون رابط'}) لمعاينته هنا.
            </div>
          )}
        </div>
      );
    }

    // 3. Audio with unified intro + Google Drive proxy playback (one single player for user)
    if (contentType === 'audio' && sourceMethod !== 'youtube') {
      const cleanIntro = (introAudioUrl || '').trim();
      const hasGlobalIntro =
        globalAudioIntros.length > 0 ||
        parseMultiUrlInput(settings.global_audio_intro_url || '').some(
          (u) => !extractGoogleDriveFolderId(u)
        );
      const driveInfo = extractGoogleDriveInfo(originalUrl || safeEmbed);
      if (
        sourceMethod !== 'gdrive' ||
        (driveInfo !== null && driveInfo.kind === 'file') ||
        Boolean(cleanIntro) ||
        hasGlobalIntro
      ) {
        const audioSrcCandidate =
          driveInfo && driveInfo.kind === 'file'
            ? originalUrl || safeEmbed
            : safeEmbed || originalUrl;
        if (audioSrcCandidate && isSafeUrl(audioSrcCandidate)) {
          return (
            <AudioRadioPlayer
              src={audioSrcCandidate}
              introSrc={cleanIntro}
              fallbackDriveUrl={
                sourceMethod === 'gdrive' && safeEmbed ? safeEmbed : undefined
              }
              title={title}
              thumbnailUrl={thumbnailUrl}
              compact={compact}
            />
          );
        }
      }
    }

    // 4. Google Drive / Docs / Slides official preview embed (for video, pdf, presentation, or folder audio)
    if (sourceMethod === 'gdrive' && safeEmbed) {
      const isAudioOrCompact = contentType === 'audio';
      return (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-b border-slate-200">
            <span className="text-xs text-slate-600">عارض Google Drive المدمج</span>
            <button
              type="button"
              onClick={() => setFullscreenDoc((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs text-slate-700 hover:text-[#1E40AF] cursor-pointer"
            >
              {fullscreenDoc ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{fullscreenDoc ? 'تصغير الإطار' : 'توسيع العرض'}</span>
            </button>
          </div>
          <div
            className={`w-full bg-slate-900/5 ${
              fullscreenDoc
                ? 'h-[80vh]'
                : isAudioOrCompact
                  ? 'h-[180px]'
                  : contentType === 'pdf' || contentType === 'presentation'
                    ? 'h-[580px]'
                    : 'aspect-video'
            }`}
          >
            <iframe
              src={safeEmbed}
              title={title}
              className="w-full h-full border-0"
              allow="autoplay; encrypted-media; fullscreen"
              allowFullScreen
            />
          </div>
        </div>
      );
    }

    // 5. YouTube Embedded Player
    if (sourceMethod === 'youtube' && safeEmbed) {
      return (
        <div className="bg-slate-950 rounded-xl overflow-hidden border border-slate-200 aspect-video relative">
          <iframe
            src={safeEmbed}
            title={title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
      );
    }

    // 6. Direct Video (MP4 / WebM)
    if (contentType === 'video' && safeEmbed) {
      return (
        <div className="bg-slate-950 rounded-xl overflow-hidden border border-slate-200">
          {videoError ? (
            <div className="p-10 text-center text-white space-y-2">
              <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
              <p className="text-sm">تعذر تشغيل ملف الفيديو المباشر في المتصفح.</p>
              {isAdminPreview && (
                <p className="text-xs text-slate-400">
                  تأكد من أن الرابط مباشر بصيغة MP4 أو WebM ويدعم التشغيل العام بدون قيود CORS.
                </p>
              )}
            </div>
          ) : (
            <video
              src={safeEmbed}
              poster={
                thumbnailUrl && isSafeUrl(normalizeImageUrl(thumbnailUrl))
                  ? normalizeImageUrl(thumbnailUrl)
                  : undefined
              }
              controls
              playsInline
              preload="metadata"
              onPlay={() => claimAudioPlayback(`video-${title}`)}
              onError={() => setVideoError(true)}
              className="w-full aspect-video max-h-[600px] bg-black"
            />
          )}
        </div>
      );
    }

    // 7. Direct Audio Fallback
    if (contentType === 'audio' && safeEmbed) {
      return (
        <AudioRadioPlayer
          src={safeEmbed}
          introSrc={introAudioUrl}
          title={title}
          thumbnailUrl={thumbnailUrl}
          compact={compact}
        />
      );
    }

    // 7. PDF / Digital Magazine / Presentation Slides
    return (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <FileText className="w-4 h-4 text-[#1E40AF]" />
            <span>
              {contentType === 'presentation'
                ? 'عارض العروض التقديمية والبحوث'
                : 'قارئ ملفات PDF المدمج'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFullscreenDoc((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs text-slate-700 hover:text-[#1E40AF] cursor-pointer"
          >
            {fullscreenDoc ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{fullscreenDoc ? 'الوضع العادي' : 'توسيع القارئ'}</span>
          </button>
        </div>
        <div className={`w-full bg-slate-100 ${fullscreenDoc ? 'h-[82vh]' : 'h-[620px]'}`}>
          <iframe
            src={safeEmbed}
            title={title}
            className="w-full h-full border-0"
            allowFullScreen
          />
        </div>
      </div>
    );
  };

  const primaryHeading = primaryMediaTitle?.trim() || title;

  return (
    <div className="space-y-6">
      {nonImageExtraMedia.length > 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-[#1E40AF] text-white inline-flex items-center justify-center text-xs font-mono font-bold">
                1
              </span>
              <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                {primaryHeading}
              </h3>
            </div>
            <span className="text-xs text-slate-500">
              {CONTENT_TYPE_LABELS[contentType]}
            </span>
          </div>
          {renderPrimaryPlayer()}
        </div>
      ) : (
        renderPrimaryPlayer()
      )}
      {hasGalleryExtras && (
        <CoordinatedGallerySection images={combinedGalleryUrls} title={title} compact={compact} />
      )}
      {nonImageExtraMedia.length > 0 && (
        <div className="space-y-5">
          {nonImageExtraMedia.map((media, idx) => {
            const mediaTitle =
              media.title.trim() || `${CONTENT_TYPE_LABELS[media.content_type]} إضافي (${idx + 2})`;
            return (
              <div
                key={`${media.original_url}-${idx}`}
                className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-[#1E40AF]/10 text-[#1E40AF] inline-flex items-center justify-center text-xs font-mono font-bold">
                      {idx + 2}
                    </span>
                    <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                      {mediaTitle}
                    </h3>
                  </div>
                  <span className="text-xs text-slate-500">
                    {CONTENT_TYPE_LABELS[media.content_type]}
                  </span>
                </div>
                <MediaPlayer
                  title={mediaTitle}
                  contentType={media.content_type}
                  sourceMethod={media.source_method}
                  embedUrl={media.embed_url || media.original_url}
                  originalUrl={media.original_url}
                  thumbnailUrl={thumbnailUrl}
                  compact={compact}
                  isAdminPreview={isAdminPreview}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
