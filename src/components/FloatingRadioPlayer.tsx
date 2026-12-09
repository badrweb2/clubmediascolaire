import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Disc3,
  Maximize2,
  Moon,
  Pause,
  Play,
  Radio,
  Share2,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { useRadio } from '../context/RadioContext.tsx';
import { resolveRadioTheme } from '../lib/radioThemes.ts';
import { isSettingEnabled, resolveAnnouncementDurationSec } from '../lib/settingsDefaults.ts';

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

export function FloatingRadioPlayer({
  variant = 'floating',
}: {
  variant?: 'floating' | 'pinned';
}) {
  const { settings } = useApp();
  const {
    currentTrack,
    nextTrack,
    approvedTickerExtras,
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
    collapsed,
    sleepRemainingSec,
    setCollapsed,
    togglePlay,
    playNext,
    switchMode,
    toggleMute,
    setVolume,
  } = useRadio();

  const [shareDropdownOpen, setShareDropdownOpen] = useState(false);
  const [tickerIdx, setTickerIdx] = useState(0);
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

  const theme = resolveRadioTheme(settings.radio_theme);
  const showVisualizer = isSettingEnabled(settings.radio_show_visualizer);
  const stationName = settings.radio_station_name || 'إذاعة براعم الجنوب';
  const baseTickerText = (settings.radio_ticker_text || '').trim();
  const tickerRotationPool = [
    ...(baseTickerText ? [{ text: baseTickerText, badge: '' }] : []),
    ...approvedTickerExtras.map((ex) => ({
      text: ex.text,
      badge: ex.source === 'request' ? 'إهداء معتمد' : 'تشجيع معتمد',
    })),
  ];

  useEffect(() => {
    if (tickerRotationPool.length <= 1) {
      setTickerIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setTickerIdx((prev) => (prev + 1) % tickerRotationPool.length);
    }, 9000);
    return () => window.clearInterval(timer);
  }, [tickerRotationPool.length]);

  const activeTickerItem = tickerRotationPool[tickerIdx % Math.max(1, tickerRotationPool.length)] || null;
  const tickerText = activeTickerItem?.text || '';
  const showMiniWave = showVisualizer && playing && !inJingleTransition;
  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/radio-bara3im-aljanoub`
      : '/radio-bara3im-aljanoub';

  const handleShareStation = async () => {
    await copyTextSafe(shareUrl);
    setShareDropdownOpen(true);
  };

  if (variant === 'floating' && collapsed) {
    return (
      <div className="fixed bottom-4 right-4 z-40" dir="rtl">
        <div
          className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border ${theme.barContainer} ${theme.barBorder}`}
        >
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'إيقاف الراديو مؤقتاً' : 'تشغيل الراديو'}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform hover:scale-105 cursor-pointer shrink-0 ${theme.primaryPlayBtn}`}
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="text-right min-w-0 max-w-[190px] cursor-pointer"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold truncate">
              <Radio className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{stationName}</span>
              {(liveActive || playing) && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
              )}
            </div>
            <div className={`text-[11px] truncate ${theme.subText}`}>
              {inJingleTransition
                ? jingleLabel
                : mode === 'live'
                  ? 'البث الإذاعي المباشر'
                  : currentTrack?.title || 'اضغط لتشغيل الإذاعة'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setCollapsed(false)}
            title="فتح مشغل الراديو"
            aria-label="توسيع مشغل الراديو"
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${theme.controlBtn}`}
          >
            <ChevronUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  const wrapperClass =
    variant === 'pinned'
      ? 'mt-4 w-full relative z-30'
      : 'fixed bottom-3 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none';
  const innerClass =
    variant === 'pinned'
      ? 'w-full relative'
      : 'max-w-[1520px] mx-auto pointer-events-auto relative';

  return (
    <div className={wrapperClass} dir="rtl">
      <div className={innerClass}>
        {gdriveFallbackUrl && (
          <div
            className={`mb-2 rounded-2xl border p-3 shadow-xl ${theme.barContainer} ${theme.barBorder}`}
          >
            <div className="rounded-xl overflow-hidden border border-current/15 bg-white">
              <div className="px-3 py-1.5 text-[11px] font-medium bg-slate-100 text-slate-700 flex items-center justify-between">
                <span>مشغل Google Drive الصوتي البديل لهذا المقطع</span>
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
                title={currentTrack?.title || 'مشغل صوت Drive'}
                className="w-full h-[88px] border-0"
                allow="autoplay"
              />
            </div>
          </div>
        )}

        {/* Main Radio Console */}
        <div
          className={`rounded-2xl border overflow-visible ${theme.barContainer} ${theme.barBorder}`}
        >
          <div className="px-3.5 sm:px-5 py-2.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-3">
            {/* Station Badge & Visualizer */}
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 relative ${theme.accentBg}`}
              >
                <Radio className={`w-5 h-5 ${theme.accentText}`} />
                {(playing || liveActive) && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white/80 animate-pulse" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`font-display text-xs sm:text-sm font-bold truncate ${theme.titleText}`}>
                    {stationName}
                  </span>

                  {/* Dual Mode Switcher */}
                  <div className="inline-flex items-center rounded-lg overflow-hidden border border-current/15 shrink-0">
                    <button
                      type="button"
                      onClick={() => switchMode('archive')}
                      className={`px-2 py-0.5 text-[10px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        mode === 'archive' ? theme.pillActive : 'opacity-75 hover:opacity-100'
                      }`}
                    >
                      <Disc3 className="w-2.5 h-2.5" />
                      <span>بث الإذاعة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('live')}
                      className={`px-2 py-0.5 text-[10px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        mode === 'live' ? theme.pillActive : 'opacity-75 hover:opacity-100'
                      }`}
                    >
                      <Wifi className="w-2.5 h-2.5" />
                      <span>بث مباشر</span>
                      {liveActive && (
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                      )}
                    </button>
                  </div>

                  {showVisualizer && (
                    <div className="hidden sm:flex items-end gap-0.5 h-3.5 px-1" aria-hidden="true">
                      {[0.65, 0.9, 0.55, 0.8, 0.7].map((speed, i) => (
                        <span
                          key={i}
                          style={{ ['--eq-speed' as string]: `${speed}s` }}
                          className={`w-1 rounded-full ${theme.visualizerBar} ${
                            showMiniWave ? 'h-full radio-eq-bar' : 'h-1 opacity-40'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div className={`text-xs truncate mt-0.5 ${theme.subText}`}>
                  {inJingleTransition ? (
                    <span className="font-semibold text-amber-300">{jingleLabel}</span>
                  ) : errorMessage ? (
                    <span className="text-rose-300">{errorMessage}</span>
                  ) : mode === 'live' ? (
                    hasLiveStream ? (
                      'الاستماع إلى قناة البث الإذاعي المباشر الحي'
                    ) : (
                      'البث المباشر غير مربوط حالياً — يمكنك الاستماع لبث الإذاعة المسجل'
                    )
                  ) : loading ? (
                    'جاري تحضير مقاطع الإذاعة المدرسية والنادي الإعلامي...'
                  ) : currentTrack ? (
                    <span>
                      {currentTrack.title}{' '}
                      <span className="opacity-75">— {currentTrack.categoryName}</span>
                    </span>
                  ) : (
                    'لا توجد مقاطع صوتية متاحة حالياً'
                  )}
                </div>
              </div>
            </div>

            {/* Playback & Controls */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={togglePlay}
                disabled={mode === 'archive' && !currentTrack && !loading}
                aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل الإذاعة'}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-transform active:scale-95 cursor-pointer disabled:opacity-50 whitespace-nowrap ${theme.primaryPlayBtn}`}
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{playing ? 'إيقاف' : 'استماع'}</span>
              </button>

              {mode === 'archive' && duration > 0 && (
                <span className={`hidden md:inline text-[11px] font-mono tabular-nums px-1.5 ${theme.subText}`} dir="ltr">
                  {formatSecs(currentTime)} / {formatSecs(duration)}
                </span>
              )}

              {sleepRemainingSec !== null && sleepRemainingSec > 0 && (
                <span
                  title="مؤقت الإيقاف التلقائي"
                  className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-300 text-[10px] font-mono tabular-nums"
                  dir="ltr"
                >
                  <Moon className="w-3 h-3" />
                  <span>{formatSecs(sleepRemainingSec)}</span>
                </span>
              )}

              {/* Volume */}
              <div className="hidden md:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
                  className={`p-2 rounded-xl cursor-pointer ${theme.controlBtn}`}
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  aria-label="مستوى صوت الراديو"
                  className="w-16 accent-blue-500 cursor-pointer h-1"
                />
              </div>

              {/* Share Radio URL with Copy Confirmation Dropdown */}
              <div className="relative" ref={shareBoxRef}>
                <button
                  type="button"
                  onClick={handleShareStation}
                  title="مشاركة رابط الإذاعة"
                  aria-label="مشاركة رابط الإذاعة"
                  className={`p-2 rounded-xl cursor-pointer ${theme.controlBtn}`}
                >
                  <Share2 className="w-4 h-4" />
                </button>

                {shareDropdownOpen && (
                  <div
                    role="status"
                    className={`absolute left-0 ${
                      variant === 'pinned' ? 'top-full mt-2' : 'bottom-full mb-2'
                    } w-72 rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl p-3.5 space-y-2 z-50 text-right`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>تم نسخ رابط الإذاعة بنجاح</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShareDropdownOpen(false)}
                        aria-label="إغلاق نافذة التأكيد"
                        className="p-0.5 rounded text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      يمكنك الآن لصق رابط إذاعة براعم الجنوب ومشاركته مع الزوار والتلاميذ.
                    </p>
                    <input
                      type="text"
                      readOnly
                      dir="ltr"
                      value={shareUrl}
                      onFocus={(e) => e.currentTarget.select()}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] text-slate-700 text-left"
                    />
                  </div>
                )}
              </div>

              <a
                href="/radio-bara3im-aljanoub"
                target="_blank"
                rel="noopener noreferrer"
                title="فتح صفحة الإذاعة المستقلة في صفحة جديدة"
                aria-label="فتح صفحة إذاعة براعم الجنوب المستقلة"
                className={`p-2 rounded-xl inline-flex items-center justify-center ${theme.controlBtn}`}
              >
                <Maximize2 className="w-4 h-4" />
              </a>

              {variant === 'floating' && (
                <button
                  type="button"
                  onClick={() => setCollapsed(true)}
                  title="تصغير المشغل"
                  aria-label="تصغير مشغل الراديو"
                  className={`p-2 rounded-xl cursor-pointer ${theme.controlBtn}`}
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Bottom Station Ticker Strip */}
          {(tickerRotationPool.length > 0 || (mode === 'archive' && nextTrack)) && (
            <div
              className={`px-4 py-1.5 text-xs flex items-center justify-between gap-4 rounded-b-2xl overflow-hidden ${theme.tickerBg}`}
            >
              {isSettingEnabled(settings.radio_ticker_marquee) && tickerRotationPool.length > 0 ? (
                <div className="ticker-viewport flex-1 min-w-0 flex items-center">
                  <div
                    dir="rtl"
                    style={
                      {
                        '--ticker-duration': `${resolveAnnouncementDurationSec(
                          tickerRotationPool.map((t) => t.text).join(' • '),
                          settings.radio_ticker_speed || 'normal'
                        )}s`,
                      } as React.CSSProperties
                    }
                    className="ticker-track animate-ticker-ltr inline-flex items-center gap-5 px-2"
                  >
                    {tickerRotationPool.map((item, idx) => (
                      <span key={`${idx}-${item.text.slice(0, 10)}`} className="inline-flex items-center gap-2 whitespace-nowrap">
                        {item.badge && (
                          <span className="px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-bold shrink-0">
                            {item.badge}
                          </span>
                        )}
                        <span>{item.text}</span>
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="truncate flex-1 flex items-center gap-2 min-w-0">
                  {activeTickerItem?.badge && (
                    <span className="px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-bold shrink-0">
                      {activeTickerItem.badge}
                    </span>
                  )}
                  <span className="truncate">
                    {tickerText || 'إذاعة براعم الجنوب التربوية — بث متواصل'}
                  </span>
                </div>
              )}
              {mode === 'archive' && nextTrack && (
                <div className="hidden sm:block shrink-0 opacity-85 truncate max-w-[260px]">
                  التالي: {nextTrack.title}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
