import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Disc3,
  ListMusic,
  Pause,
  Play,
  Radio,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { useRadio } from '../../context/RadioContext.tsx';
import { resolveRadioTheme } from '../../lib/radioThemes.ts';
import { isSettingEnabled } from '../../lib/settingsDefaults.ts';

function formatSecs(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RadioStationPage() {
  const { settings, navigate, searchParams } = useApp();
  const {
    queue,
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
    playTrackAt,
    playNext,
    playPrev,
    switchMode,
    reshuffleQueue,
    toggleMute,
    setVolume,
    triggerStinger,
  } = useRadio();

  const [copiedPage, setCopiedPage] = useState(false);
  const [copiedFeed, setCopiedFeed] = useState(false);

  const isEmbedOnly = searchParams.get('embed') === '1';
  const theme = resolveRadioTheme(settings.radio_theme);
  const showVisualizer = isSettingEnabled(settings.radio_show_visualizer);
  const stationName = settings.radio_station_name || 'إذاعة براعم الجنوب';
  const stationSubtitle =
    settings.radio_station_subtitle || 'الإذاعة التربوية المستمرة — مدرسة الحسن الداخل';
  const tickerText = (settings.radio_ticker_text || '').trim();
  const isAnimatingBars = showVisualizer && playing && !inJingleTransition;

  const handleCopyStationUrl = async () => {
    try {
      const shareUrl = `${window.location.origin}/radio-bara3im-aljanoub`;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedPage(true);
      setTimeout(() => setCopiedPage(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyM3uUrl = async () => {
    try {
      const m3uUrl = `${window.location.origin}/api/public/radio.m3u`;
      await navigator.clipboard.writeText(m3uUrl);
      setCopiedFeed(true);
      setTimeout(() => setCopiedFeed(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div
      dir="rtl"
      className={`min-h-screen flex flex-col justify-between py-6 px-4 sm:px-6 ${
        theme.isDark ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-900'
      }`}
    >
      <div className="max-w-5xl w-full mx-auto space-y-6">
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

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyM3uUrl}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${theme.controlBtn}`}
              >
                {copiedFeed ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedFeed ? 'تم نسخ رابط البث (M3U)' : 'نسخ رابط بث الصوتيات'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyStationUrl}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${theme.pillActive}`}
              >
                {copiedPage ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedPage ? 'تم نسخ رابط الإذاعة' : 'مشاركة رابط الإذاعة'}</span>
              </button>
            </div>
          </header>
        )}

        {/* Main Broadcast Studio Card */}
        <section className={`rounded-3xl p-6 sm:p-8 space-y-6 ${theme.studioHero}`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 relative ${theme.accentBg}`}>
                <Radio className={`w-8 h-8 ${theme.accentText}`} />
                {(playing || liveActive) && (
                  <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-rose-500 ring-2 ring-white animate-pulse" />
                )}
              </div>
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
                <Shuffle className="w-4 h-4" />
                <span>نظام الأرشيف العشوائي</span>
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
                          : 'لم يتم تفعيل رابط البث المباشر بعد — يرجى اختيار «نظام الأرشيف العشوائي»'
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
                  تخطي للمقطع التالي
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
              {mode === 'archive' && (
                <button
                  type="button"
                  onClick={playPrev}
                  disabled={queue.length <= 1}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-40 ${theme.controlBtn}`}
                >
                  <SkipForward className="w-4 h-4" />
                  <span>السابق</span>
                </button>
              )}

              <button
                type="button"
                onClick={togglePlay}
                className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold transition-transform active:scale-95 cursor-pointer ${theme.primaryPlayBtn}`}
              >
                {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                <span>{playing ? 'إيقاف مؤقت' : 'تشغيل الإذاعة الآن'}</span>
              </button>

              {mode === 'archive' && (
                <button
                  type="button"
                  onClick={() => playNext(true)}
                  disabled={queue.length <= 1}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium cursor-pointer disabled:opacity-40 ${theme.controlBtn}`}
                >
                  <SkipBack className="w-4 h-4" />
                  <span>مقطع عشوائي تالٍ</span>
                </button>
              )}

              <button
                type="button"
                onClick={triggerStinger}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium cursor-pointer ${theme.controlBtn}`}
              >
                <Sparkles className="w-4 h-4" />
                <span>فاصل إذاعي</span>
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

        {/* Archive Queue Browser */}
        <section className={`rounded-3xl border p-6 space-y-4 ${theme.cardSurface} ${theme.cardBorder}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ListMusic className="w-5 h-5 text-blue-500" />
              <h2 className="font-display text-lg font-bold">
                مقاطع البث الإذاعي ({queue.length})
              </h2>
            </div>

            <button
              type="button"
              onClick={reshuffleQueue}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${theme.controlBtn}`}
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>خلط القائمة عشوائياً</span>
            </button>
          </div>

          {queue.length === 0 ? (
            <div className="py-10 text-center text-sm opacity-75">
              لا توجد مقاطع صوتية منشورة في محاور الإذاعة المدرسية أو Club Media حالياً.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {queue.map((track, idx) => {
                const isActive = currentTrack?.key === track.key && mode === 'archive';
                return (
                  <button
                    key={track.key}
                    type="button"
                    onClick={() => playTrackAt(track.key)}
                    className={`flex items-center gap-3 p-3 rounded-2xl border text-right transition-colors cursor-pointer ${
                      isActive
                        ? 'border-blue-500 bg-blue-500/15'
                        : 'border-current/10 hover:border-blue-400/50 hover:bg-current/5'
                    }`}
                  >
                    <img
                      src={track.thumbnailUrl}
                      alt={track.title}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover shrink-0 border border-current/10"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono opacity-60">#{idx + 1}</span>
                        <span className="text-sm font-bold truncate">{track.title}</span>
                      </div>
                      <div className="text-xs opacity-75 truncate mt-0.5">
                        {track.categoryName} · {track.studentName}
                      </div>
                    </div>
                    <div className="shrink-0 p-2 rounded-full bg-blue-600 text-white">
                      {isActive && playing ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
