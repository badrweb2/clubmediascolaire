import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Disc3,
  Gauge,
  MessageSquareHeart,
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
import { useApp } from '../../context/AppContext.tsx';
import { useRadio } from '../../context/RadioContext.tsx';
import { resolveRadioTheme } from '../../lib/radioThemes.ts';
import { isSafeUrl, normalizeImageUrl } from '../../lib/mediaUtils.ts';
import { isSettingEnabled, parseRadioScheduleJson, resolveAnnouncementDurationSec } from '../../lib/settingsDefaults.ts';
import { RadioRequestsWidget } from '../../components/RadioRequestsWidget.tsx';
import type { RadioFontScale, RadioRequestsPlacement, RadioSchedulePlacement, RadioScheduleStyle } from '../../types.ts';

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
  const { settings, searchParams } = useApp();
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
    playbackRate,
    sleepTimerMinutes,
    sleepRemainingSec,
    currentTime,
    duration,
    errorMessage,
    gdriveFallbackUrl,
    togglePlay,
    playNext,
    switchMode,
    toggleMute,
    setVolume,
    setPlaybackRate,
    setSleepTimer,
  } = useRadio();

  const [shareDropdownOpen, setShareDropdownOpen] = useState(false);
  const [radioLogoError, setRadioLogoError] = useState(false);
  const [onAirImgError, setOnAirImgError] = useState(false);
  const [scheduleCollapsed, setScheduleCollapsed] = useState(true);
  const [floatingRequestOpen, setFloatingRequestOpen] = useState(false);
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

  const isEmbedOnly = searchParams.get('embed') === '1';
  const theme = resolveRadioTheme(settings.radio_theme);
  const showVisualizer = isSettingEnabled(settings.radio_show_visualizer);
  const stationName = settings.radio_station_name || 'إذاعة براعم الجنوب';
  const stationSubtitle =
    settings.radio_station_subtitle || 'الإذاعة التربوية المستمرة — مدرسة الحسن الداخل';
  const baseTickerText = (settings.radio_ticker_text || '').trim();
  const tickerRotationPool = useMemo(
    () => [
      ...(baseTickerText ? [{ text: baseTickerText, badge: '' }] : []),
      ...approvedTickerExtras.map((ex) => ({
        text: ex.text,
        badge: ex.source === 'request' ? 'إهداء معتمد' : 'تشجيع معتمد',
      })),
    ],
    [baseTickerText, approvedTickerExtras]
  );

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

  const activeTickerItem =
    tickerRotationPool[tickerIdx % Math.max(1, tickerRotationPool.length)] || null;
  const tickerText = activeTickerItem?.text || '';
  const badgeVisible = isSettingEnabled(settings.radio_badge_visible);
  const badgeText = (settings.radio_badge_text || '98.4 FM • ON AIR').trim();
  const showStudentName = isSettingEnabled(settings.privacy_show_student_name);
  const showSleepTimer = isSettingEnabled(settings.radio_sleep_timer_enabled);
  const showSpeedControl = isSettingEnabled(settings.radio_speed_control_enabled);

  const scheduleEnabled = isSettingEnabled(settings.radio_schedule_enabled);
  const schedulePlacement = (settings.radio_schedule_placement as RadioSchedulePlacement) || 'below_player';
  const scheduleStyle = (settings.radio_schedule_style as RadioScheduleStyle) || 'grid';
  const scheduleItems = useMemo(
    () => parseRadioScheduleJson(settings.radio_schedule_json).filter((s) => s.enabled !== false),
    [settings.radio_schedule_json]
  );

  const requestsEnabled = isSettingEnabled(settings.radio_requests_enabled);
  const requestsPlacement = (settings.radio_requests_placement as RadioRequestsPlacement) || 'radio_bottom';

  const radioFontScale = (settings.radio_font_scale as RadioFontScale | undefined) || 'normal';
  const radioScale =
    radioFontScale === 'compact'
      ? {
          title: 'text-2xl sm:text-3xl lg:text-4xl',
          subtitle: 'text-xs sm:text-sm',
          nowPlaying: 'text-sm sm:text-base',
          scheduleTitle: 'text-sm sm:text-base',
          scheduleCardTitle: 'text-xs sm:text-sm',
          ticker: 'text-xs',
        }
      : radioFontScale === 'large'
        ? {
            title: 'text-4xl sm:text-5xl lg:text-6xl',
            subtitle: 'text-base sm:text-lg',
            nowPlaying: 'text-lg sm:text-xl',
            scheduleTitle: 'text-lg sm:text-xl',
            scheduleCardTitle: 'text-base',
            ticker: 'text-sm sm:text-base',
          }
        : radioFontScale === 'xlarge'
          ? {
              title: 'text-4xl sm:text-6xl lg:text-7xl',
              subtitle: 'text-lg sm:text-xl',
              nowPlaying: 'text-xl sm:text-2xl',
              scheduleTitle: 'text-xl sm:text-2xl',
              scheduleCardTitle: 'text-lg',
              ticker: 'text-base sm:text-lg',
            }
          : {
              title: 'text-3xl sm:text-4xl lg:text-5xl',
              subtitle: 'text-sm sm:text-base',
              nowPlaying: 'text-base sm:text-lg',
              scheduleTitle: 'text-base sm:text-lg',
              scheduleCardTitle: 'text-sm',
              ticker: 'text-xs sm:text-sm',
            };

  const tickerMarqueeEnabled = isSettingEnabled(settings.radio_ticker_marquee);
  const joinedTickerSummary = tickerRotationPool.map((i) => i.text).join(' • ');
  const tickerDurationSec = resolveAnnouncementDurationSec(
    joinedTickerSummary || stationName,
    settings.radio_ticker_speed || 'normal'
  );

  const isAnimatingBars = showVisualizer && playing && !inJingleTransition;
  const resolvedRadioLogo = normalizeImageUrl(settings.radio_logo_url || '');
  useEffect(() => {
    setRadioLogoError(false);
  }, [resolvedRadioLogo]);
  const hasRadioLogo = Boolean(resolvedRadioLogo && isSafeUrl(resolvedRadioLogo) && !radioLogoError);

  const resolvedOnAirImage = normalizeImageUrl(settings.radio_on_air_image_url || '');
  useEffect(() => {
    setOnAirImgError(false);
  }, [resolvedOnAirImage]);
  const hasOnAirImage = Boolean(resolvedOnAirImage && isSafeUrl(resolvedOnAirImage) && !onAirImgError);
  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/radio-bara3im-aljanoub`
      : '/radio-bara3im-aljanoub';

  const handleCopyStationUrl = async () => {
    await copyTextSafe(shareUrl);
    setShareDropdownOpen(true);
  };

  const renderScheduleBlock = () => {
    if (!scheduleEnabled || scheduleItems.length === 0) return null;
    const isCollapsible = schedulePlacement === 'collapsible';
    return (
      <div className="rounded-3xl bg-black/15 border border-current/15 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${theme.accentBg}`}>
              <CalendarClock className={`w-4 h-4 ${theme.accentText}`} />
            </span>
            <div>
              <h2 className={`${radioScale.scheduleTitle} font-bold`}>
                {settings.radio_schedule_title || 'جدول البرامج الإذاعية الأسبوعي'}
              </h2>
              <p className={`text-xs ${theme.subText}`}>مواعيد الفقرات والنشرات التربوية الأسبوعية</p>
            </div>
          </div>
          {isCollapsible && (
            <button
              type="button"
              onClick={() => setScheduleCollapsed((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${theme.controlBtn}`}
            >
              <span>{scheduleCollapsed ? 'عرض الجدول' : 'إخفاء الجدول'}</span>
              {scheduleCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>
          )}
        </div>

        {(!isCollapsible || !scheduleCollapsed) && (
          <div className="mt-4">
            {scheduleStyle === 'grid' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {scheduleItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-black/15 border border-current/10 p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={`font-bold px-2.5 py-0.5 rounded-full ${theme.accentBg} ${theme.accentText}`}>
                        {item.day}
                      </span>
                      <span className="font-mono opacity-80 inline-flex items-center gap-1" dir="ltr">
                        <Clock className="w-3 h-3" />
                        {item.time_slot}
                      </span>
                    </div>
                    <h3 className={`${radioScale.scheduleCardTitle} font-bold pt-1`}>{item.program_name}</h3>
                    {item.host_name && <p className={`text-xs ${theme.subText}`}>إعداد: {item.host_name}</p>}
                    {item.description && <p className={`text-xs opacity-80 line-clamp-2`}>{item.description}</p>}
                  </div>
                ))}
              </div>
            )}

            {scheduleStyle === 'list' && (
              <div className="space-y-2.5">
                {scheduleItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-black/15 border border-current/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold ${theme.accentText}`}>{item.day}</span>
                        <span className={`font-bold ${radioScale.scheduleCardTitle}`}>{item.program_name}</span>
                      </div>
                      {item.description && <p className={`text-xs mt-0.5 ${theme.subText}`}>{item.description}</p>}
                    </div>
                    <div className="flex items-center gap-3 text-xs shrink-0">
                      {item.host_name && <span className={theme.subText}>{item.host_name}</span>}
                      <span className="font-mono px-2.5 py-1 rounded-lg bg-black/20" dir="ltr">
                        {item.time_slot}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {scheduleStyle === 'compact' && (
              <div className="flex flex-wrap gap-2">
                {scheduleItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-black/15 border border-current/10 px-3 py-2 text-xs flex items-center gap-2"
                  >
                    <span className={`font-bold ${theme.accentText}`}>{item.day}:</span>
                    <span className="font-semibold">{item.program_name}</span>
                    <span className="opacity-75 font-mono" dir="ltr">
                      ({item.time_slot})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const hasSideContent =
    !isEmbedOnly &&
    ((scheduleEnabled && scheduleItems.length > 0 && schedulePlacement === 'side_panel') ||
      (requestsEnabled && requestsPlacement === 'radio_side'));

  return (
    <div
      dir="rtl"
      data-preserve-color={settings.radio_theme !== 'glass-modern' ? 'true' : undefined}
      className={`min-h-screen w-full flex flex-col justify-between p-5 sm:p-8 lg:p-12 ${theme.studioHero} border-0 shadow-none`}
    >
      <div className="flex-1 w-full flex flex-col justify-between gap-6 sm:gap-8">
        {/* Top Clean Standalone Header (hidden when ?embed=1) */}
        {!isEmbedOnly && (
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {badgeVisible && badgeText && (
                <span className={`text-xs sm:text-sm font-mono px-3 py-1 rounded-lg ${theme.accentBg} ${theme.accentText}`}>
                  {badgeText}
                </span>
              )}
              {liveActive && (
                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-rose-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                  بث مباشر متاح الآن
                </span>
              )}
              {sleepRemainingSec !== null && (
                <span className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg bg-amber-400/20 text-amber-200 border border-amber-300/30">
                  <Moon className="w-3.5 h-3.5" />
                  <span>إيقاف بعد {formatSecs(sleepRemainingSec)}</span>
                </span>
              )}
            </div>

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

        {/* Full-Page Broadcast Studio Content */}
        <div className={`flex-1 grid gap-6 sm:gap-8 ${hasSideContent ? 'grid-cols-1 xl:grid-cols-12 items-start' : 'grid-cols-1'}`}>
          <section className={`flex flex-col justify-center gap-6 sm:gap-8 w-full ${hasSideContent ? 'xl:col-span-8' : ''}`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="flex items-center gap-4 sm:gap-5">
                {hasRadioLogo ? (
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/95 p-2 border border-white/25 shadow-md flex items-center justify-center shrink-0 relative">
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
                  <div className={`w-20 h-20 sm:w-24 sm:h-24 rounded-2xl flex items-center justify-center shrink-0 relative ${theme.accentBg}`}>
                    <Radio className={`w-10 h-10 ${theme.accentText}`} />
                    {(playing || liveActive) && (
                      <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-rose-500 ring-2 ring-white animate-pulse" />
                    )}
                  </div>
                )}
                <div>
                  <h1 className={`font-display ${radioScale.title} font-bold`}>
                    {stationName}
                  </h1>
                  <p className={`${radioScale.subtitle} mt-1.5 ${theme.subText}`}>{stationSubtitle}</p>
                </div>
              </div>

              {/* Dual Mode Switcher */}
              <div className="inline-flex rounded-2xl p-1.5 border border-current/15 bg-black/15 self-start md:self-center">
                <button
                  type="button"
                  onClick={() => switchMode('archive')}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    mode === 'archive' ? theme.pillActive : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  <Disc3 className="w-4 h-4" />
                  <span>نظام البث الإذاعي</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('live')}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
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
              <div className="h-24 sm:h-32 rounded-2xl bg-black/20 border border-current/10 px-6 flex items-end justify-center gap-2 sm:gap-3 overflow-hidden py-4">
                {[0.55, 0.85, 0.7, 0.95, 0.6, 0.8, 0.5, 0.9, 0.65, 0.75, 0.58, 0.88, 0.72, 0.92, 0.62, 0.82, 0.68, 0.9, 0.54, 0.78].map(
                  (speed, idx) => (
                    <span
                      key={idx}
                      style={{ ['--eq-speed' as string]: `${speed}s` }}
                      className={`w-2 sm:w-2.5 rounded-full transition-all ${theme.visualizerBar} ${
                        isAnimatingBars ? 'h-full radio-eq-bar' : 'h-2.5 opacity-35'
                      }`}
                    />
                  )
                )}
              </div>
            )}

            {/* Now Playing Box */}
            <div className="rounded-2xl bg-black/15 border border-current/10 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                {hasOnAirImage ? (
                  <img
                    key={resolvedOnAirImage}
                    src={resolvedOnAirImage}
                    alt={stationName}
                    referrerPolicy="no-referrer"
                    onError={() => setOnAirImgError(true)}
                    className="w-20 h-20 rounded-xl object-cover border border-white/20 shadow-sm shrink-0"
                  />
                ) : mode === 'archive' && currentTrack?.thumbnailUrl ? (
                  <img
                    src={currentTrack.thumbnailUrl}
                    alt={currentTrack.title}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-xl object-cover border border-white/15 shrink-0"
                  />
                ) : (
                  <div className={`w-20 h-20 rounded-xl flex items-center justify-center shrink-0 ${theme.accentBg}`}>
                    <Disc3 className={`w-9 h-9 ${theme.accentText} ${playing ? 'animate-spin' : ''}`} />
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
                  <div className={`${radioScale.nowPlaying} font-bold truncate mt-0.5`}>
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
                      {currentTrack.categoryName}
                      {showStudentName && currentTrack.studentName ? ` · ${currentTrack.studentName}` : ''}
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

            {/* Centered Large Animated Main Radio Play Button + Secondary Studio Controls */}
            <div className="space-y-5 pt-1">
              <div className="flex flex-col items-center justify-center py-2">
                <div className="relative inline-flex items-center justify-center">
                  <span
                    aria-hidden="true"
                    className={`absolute -inset-2 rounded-full opacity-40 pointer-events-none ${
                      playing ? 'bg-blue-400 animate-ping' : 'bg-blue-400/50 animate-pulse'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={togglePlay}
                    className={`relative z-10 inline-flex items-center justify-center gap-3.5 px-10 py-4 sm:px-14 sm:py-5 rounded-full text-lg sm:text-xl font-extrabold shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer animate-radio-hero-play ${theme.primaryPlayBtn}`}
                  >
                    {playing ? (
                      <Pause className="w-6 h-6 sm:w-7 sm:h-7" />
                    ) : (
                      <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-current" />
                    )}
                    <span>{playing ? 'إيقاف مؤقت' : 'تشغيل الإذاعة الآن'}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {showSpeedControl && mode === 'archive' && (
                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-black/15 border border-current/15 px-3 py-2">
                    <Gauge className="w-3.5 h-3.5 opacity-80" />
                    <select
                      value={playbackRate}
                      onChange={(e) => setPlaybackRate(Number(e.target.value))}
                      aria-label="سرعة التشغيل"
                      className="bg-transparent text-xs font-mono font-bold focus:outline-none cursor-pointer"
                    >
                      <option value={0.75} className="text-slate-900">0.75x</option>
                      <option value={1} className="text-slate-900">1x عادي</option>
                      <option value={1.25} className="text-slate-900">1.25x</option>
                      <option value={1.5} className="text-slate-900">1.5x</option>
                      <option value={2} className="text-slate-900">2x</option>
                    </select>
                  </div>
                )}

                {showSleepTimer && (
                  <div className="inline-flex items-center gap-1.5 rounded-xl bg-black/15 border border-current/15 px-3 py-2">
                    <Moon className="w-3.5 h-3.5 opacity-80" />
                    <select
                      value={sleepTimerMinutes ?? ''}
                      onChange={(e) => {
                        const v = e.target.value;
                        setSleepTimer(v ? Number(v) : null);
                      }}
                      aria-label="مؤقت الإيقاف التلقائي"
                      className="bg-transparent text-xs font-semibold focus:outline-none cursor-pointer"
                    >
                      <option value="" className="text-slate-900">مؤقت النوم: إيقاف</option>
                      <option value="10" className="text-slate-900">إيقاف بعد 10 دقائق</option>
                      <option value="15" className="text-slate-900">إيقاف بعد 15 دقيقة</option>
                      <option value="30" className="text-slate-900">إيقاف بعد 30 دقيقة</option>
                      <option value="45" className="text-slate-900">إيقاف بعد 45 دقيقة</option>
                      <option value="60" className="text-slate-900">إيقاف بعد 60 دقيقة</option>
                    </select>
                  </div>
                )}

                <div className="flex items-center gap-2.5 rounded-xl bg-black/15 border border-current/15 px-3 py-1.5">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? 'إلغاء الكتم' : 'كتم الصوت'}
                    className={`p-2 rounded-lg cursor-pointer ${theme.controlBtn}`}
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
                    className="w-24 sm:w-32 accent-blue-500 cursor-pointer h-1.5"
                  />
                </div>
              </div>
            </div>

            {!isEmbedOnly && schedulePlacement !== 'side_panel' && renderScheduleBlock()}

            {!isEmbedOnly &&
              requestsEnabled &&
              (requestsPlacement === 'radio_bottom' || requestsPlacement === 'both') && (
                <RadioRequestsWidget />
              )}
          </section>

          {hasSideContent && (
            <aside className="xl:col-span-4 space-y-6">
              {scheduleEnabled && scheduleItems.length > 0 && schedulePlacement === 'side_panel' && renderScheduleBlock()}
              {requestsEnabled && requestsPlacement === 'radio_side' && <RadioRequestsWidget />}
            </aside>
          )}
        </div>

        {(tickerRotationPool.length > 0 || (mode === 'archive' && nextTrack)) && (
          <footer className={`rounded-2xl px-4 sm:px-5 py-3 ${radioScale.ticker} ${theme.tickerBg} flex flex-wrap items-center justify-between gap-4 overflow-hidden`}>
            {tickerMarqueeEnabled && tickerRotationPool.length > 0 ? (
              <div className="ticker-viewport flex-1 min-w-0 flex items-center">
                <div
                  dir="rtl"
                  style={{ '--ticker-duration': `${tickerDurationSec}s` } as React.CSSProperties}
                  className="ticker-track animate-ticker-ltr inline-flex items-center gap-6 px-3 font-medium"
                >
                  {tickerRotationPool.map((item, idx) => (
                    <span key={`${idx}-${item.text.slice(0, 12)}`} className="inline-flex items-center gap-2 whitespace-nowrap">
                      {idx > 0 && (
                        <span className="opacity-50 select-none" aria-hidden="true">
                          ✦
                        </span>
                      )}
                      {item.badge && (
                        <span className="px-2 py-0.5 rounded-md bg-white/20 text-[11px] font-bold shrink-0">
                          {item.badge}
                        </span>
                      )}
                      <span>{item.text}</span>
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {activeTickerItem?.badge && (
                  <span className="px-2 py-0.5 rounded-md bg-white/20 text-[11px] font-bold shrink-0">
                    {activeTickerItem.badge}
                  </span>
                )}
                <span className="truncate">{tickerText}</span>
              </div>
            )}
            {mode === 'archive' && nextTrack && (
              <span className="opacity-85 shrink-0 font-semibold">
                الفقرة القادمة: {nextTrack.title}
              </span>
            )}
          </footer>
        )}
      </div>

      {!isEmbedOnly &&
        requestsEnabled &&
        (requestsPlacement === 'floating_btn' || requestsPlacement === 'both') && (
          <div className="fixed bottom-5 left-5 z-40">
            {floatingRequestOpen && (
              <div className="mb-3 w-[calc(100vw-2.5rem)] max-w-md shadow-2xl rounded-2xl overflow-hidden">
                <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between text-xs font-bold">
                  <span>صندوق الإهداءات والاقتراحات</span>
                  <button
                    type="button"
                    onClick={() => setFloatingRequestOpen(false)}
                    className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <RadioRequestsWidget styleMode="card" compact />
              </div>
            )}
            <button
              type="button"
              onClick={() => setFloatingRequestOpen((v) => !v)}
              className="px-4 py-3 rounded-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs sm:text-sm shadow-xl inline-flex items-center gap-2 cursor-pointer"
            >
              <MessageSquareHeart className="w-4 h-4" />
              <span>أرسل إهداءً أو اقتراحاً</span>
            </button>
          </div>
        )}
    </div>
  );
}
