import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Disc3,
  Pause,
  Play,
  Radio,
  Share2,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { useRadio } from '../../context/RadioContext.tsx';
import { resolveRadioTheme } from '../../lib/radioThemes.ts';
import { isSafeUrl, normalizeImageUrl } from '../../lib/mediaUtils.ts';
import { isSettingEnabled } from '../../lib/settingsDefaults.ts';

function formatSecs(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function RadioStationPage() {
  const { settings, navigate, searchParams } = useApp();
  const {
    currentTrack,
    nextTrack,
    mode,
    hasLiveStream,
    liveActive,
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
    togglePlay,
    playNext,
    switchMode,
    toggleMute,
    setVolume,
  } = useRadio();

  const [shareDropdownOpen, setShareDropdownOpen] = useState(false);
  const [radioLogoError, setRadioLogoError] = useState(false);
  const shareBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!shareDropdownOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (shareBoxRef.current && !shareBoxRef.current.contains(e.target as Node)) {
        setShareDropdownOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShareDropdownOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [shareDropdownOpen]);

  const isEmbedOnly = searchParams.get('embed') === '1';
  const theme = resolveRadioTheme(settings.radio_theme);
  const showVisualizer = isSettingEnabled(settings.radio_show_visualizer);
  const stationName = settings.radio_station_name || 'إذاعة براعم الجنوب';
  const stationSubtitle =
    settings.radio_station_subtitle || 'الإذاعة التربوية المستمرة — مدرسة الحسن الداخل';
  const tickerText = (settings.radio_ticker_text || '').trim();
  const isAnimatingBars = showVisualizer && playing && !inJingleTransition;
  const resolvedRadioLogo = normalizeImageUrl(settings.radio_logo_url || '');
  useEffect(() => {
    setRadioLogoError(false);
  }, [resolvedRadioLogo]);
  const hasRadioLogo = Boolean(resolvedRadioLogo && isSafeUrl(resolvedRadioLogo) && !radioLogoError);
  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/radio-bara3im-aljanoub`
      : '/radio-bara3im-aljanoub';

  const handleCopyStationUrl = async () => {
    await copyTextSafe(shareUrl);
    setShareDropdownOpen(true);
  };

  return (
    <div
      dir="rtl"
      className={`min-h-screen flex flex-col justify-center py-6 px-4 sm:px-6 ${
        theme.isDark ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-900'
      }`}
    >
      <div className="max-w-4xl w-full mx-auto space-y-6">
        {/* Top Clean Standalone Header (hidden when ?embed=1) */}
        {!isEmbedOnly && (
          <header className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${theme.controlBtn}`}
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة إلى المنصة الرئيسية</span>
            </button>

            <div className="relative" ref={shareBoxRef}>
              <button
                type="button"
                onClick={handleCopyStationUrl}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${theme.pillActive}`}
              >
                {shareDropdownOpen ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                <span>مشاركة رابط الإذاعة</span>
              </button>

              {shareDropdownOpen && (
                <div
                  role="status"
                  className="absolute left-0 top-full mt-2 w-80 rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl p-4 space-y-2.5 z-50 text-right"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs sm:text-sm">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>تم نسخ رابط الإذاعة بنجاح</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShareDropdownOpen(false)}
                      aria-label="إغلاق نافذة التأكيد"
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    الرابط جاهز في الحافظة لمشاركته مباشرة عبر الشبكات الاجتماعية أو تضمينه في المواقع.
                  </p>
                  <input
                    type="text"
                    readOnly
                    dir="ltr"
                    value={shareUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 text-left"
                  />
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => setShareDropdownOpen(false)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 cursor-pointer"
                    >
                      حسناً، إغلاق
                    </button>
                  </div>
                </div>
              )}
            </div>
          </header>
        )}

        {/* Main Broadcast Studio Card */}
        <section className={`rounded-3xl p-6 sm:p-8 space-y-6 ${theme.studioHero}`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              {hasRadioLogo ? (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/95 p-1.5 border border-white/25 shadow-md flex items-center justify-center shrink-0 relative">
                  <img
                    key={resolvedRadioLogo}
                    src={resolvedRadioLogo}
                    alt={stationName}
                    referrerPolicy="no-referrer"
                    onError={() => setRadioLogoError(true)}
                    className="w-full h-full object-contain rounded-xl"
                  />
                  {(playing || liveActive) && (
                    <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-rose-500 ring-2 ring-white animate-pulse" />
                  )}
                </div>
              ) : (
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 relative ${theme.accentBg}`}>
                  <Radio className={`w-8 h-8 ${theme.accentText}`} />
                  {(playing || liveActive) && (
                    <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-rose-500 ring-2 ring-white animate-pulse" />
                  )}
                </div>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-xs font-mono px-2.5 py-0.5 rounded-md ${theme.accentBg} ${theme.accentText}`}>
                    98.4 FM • ON AIR
                  </span>
                  {liveActive && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-400">
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                      بث مباشر متاح الآن
                    </span>
                  )}
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1.5">
                  {stationName}
                </h1>
                <p className={`text-xs sm:text-sm mt-1 ${theme.subText}`}>{stationSubtitle}</p>
              </div>
            </div>

            {/* Dual Mode Switcher */}
            <div className="inline-flex rounded-2xl p-1 border border-current/15 bg-black/15 self-start">
              <button
                type="button"
                onClick={() => switchMode('archive')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  mode === 'archive' ? theme.pillActive : 'opacity-80 hover:opacity-100'
                }`}
              >
                <Disc3 className="w-4 h-4" />
                <span>نظام البث الإذاعي</span>
              </button>
              <button
                type="button"
                onClick={() => switchMode('live')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  mode === 'live' ? theme.pillActive : 'opacity-80 hover:opacity-100'
                }`}
              >
                <Wifi className="w-4 h-4" />
                <span>نظام البث المباشر</span>
              </button>
            </div>
          </div>

          {/* Animated Audio Equalizer Console */}
          {showVisualizer && (
            <div className="h-16 rounded-2xl bg-black/20 border border-current/10 px-4 flex items-end justify-center gap-1.5 overflow-hidden py-3">
              {[0.55, 0.85, 0.7, 0.95, 0.6, 0.8, 0.5, 0.9, 0.65, 0.75, 0.58, 0.88, 0.72, 0.92, 0.62, 0.82].map(
                (speed, idx) => (
                  <span
                    key={idx}
                    style={{ ['--eq-speed' as string]: `${speed}s` }}
                    className={`w-1.5 sm:w-2 rounded-full transition-all ${theme.visualizerBar} ${
                      isAnimatingBars ? 'h-full radio-eq-bar' : 'h-2 opacity-35'
                    }`}
                  />
                )
              )}
            </div>
          )}

          {/* Now Playing Box */}
          <div className="rounded-2xl bg-black/15 border border-current/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              {mode === 'archive' && currentTrack?.thumbnailUrl ? (
                <img
                  src={currentTrack.thumbnailUrl}
                  alt={currentTrack.title}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-xl object-cover border border-white/15 shrink-0"
                />
              ) : (
                <div className={`w-16 h-16 rounded-xl flex items-center justify-center shrink-0 ${theme.accentBg}`}>
                  <Disc3 className={`w-8 h-8 ${theme.accentText} ${playing ? 'animate-spin' : ''}`} />
                </div>
              )}

              <div className="min-w-0">
                <div className={`text-xs font-medium ${theme.accentText}`}>
                  {inJingleTransition
                    ? 'جاري بث الفاصل الإذاعي...'
                    : mode === 'live'
                      ? 'القناة المباشرة الحية'
                      : 'يُبث الآن على الأثير:'}
                </div>
                <div className="text-base sm:text-lg font-bold truncate mt-0.5">
                  {inJingleTransition
                    ? jingleLabel
                    : errorMessage
                      ? errorMessage
                      : mode === 'live'
                        ? hasLiveStream
                          ? `${stationName} — البث المباشر الحي`
                          : 'لم يتم تفعيل رابط البث المباشر بعد — يرجى اختيار «نظام البث الإذاعي»'
                        : loading
                          ? 'جاري تحميل مقاطع الإذاعة المدرسية...'
                          : currentTrack?.title || 'لا توجد مقاطع صوتية منشورة حالياً'}
                </div>
                {mode === 'archive' && currentTrack && !inJingleTransition && (
                  <div className={`text-xs mt-1 truncate ${theme.subText}`}>
                    {currentTrack.categoryName} · {currentTrack.studentName}
                  </div>
                )}
              </div>
            </div>

            {mode === 'archive' && duration > 0 && (
              <div className="text-xs sm:text-sm font-mono tabular-nums opacity-85 shrink-0" dir="ltr">
                {formatSecs(currentTime)} / {formatSecs(duration)}
              </div>
            )}
          </div>

          {gdriveFallbackUrl && (
            <div className="rounded-2xl overflow-hidden border border-current/15 bg-white">
              <div className="px-4 py-2 text-xs font-medium bg-slate-100 text-slate-700 flex items-center justify-between">
                <span>مشغل Google Drive الصوتي البديل</span>
                <button
                  type="button"
                  onClick={() => playNext(true)}
                  className="text-[#1E40AF] hover:underline cursor-pointer"
                >
                  الانتقال للمقطع التالي
                </button>
              </div>
              <iframe
                src={gdriveFallbackUrl}
                title={currentTrack?.title || 'Google Drive Audio'}
                className="w-full h-[96px] border-0"
                allow="autoplay"
              />
            </div>
          )}

          {/* Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={togglePlay}
                className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold transition-transform active:scale-95 cursor-pointer ${theme.primaryPlayBtn}`}
              >
                {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                <span>{playing ? 'إيقاف مؤقت' : 'تشغيل الإذاعة الآن'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'إلغاء الكتم' : 'كتم الصوت'}
                className={`p-2.5 rounded-xl cursor-pointer ${theme.controlBtn}`}
              >
                {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="مستوى الصوت"
                className="w-24 accent-blue-500 cursor-pointer h-1.5"
              />
            </div>
          </div>

          {tickerText && (
            <div className={`rounded-xl px-4 py-2 text-xs ${theme.tickerBg} flex items-center justify-between gap-4`}>
              <span>{tickerText}</span>
              {mode === 'archive' && nextTrack && (
                <span className="hidden sm:inline opacity-80 shrink-0">
                  الفقرة القادمة: {nextTrack.title}
                </span>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
