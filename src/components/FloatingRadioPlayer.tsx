import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ListMusic,
  Maximize2,
  Pause,
  Play,
  Radio,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { useRadio } from '../context/RadioContext.tsx';
import { resolveRadioTheme } from '../lib/radioThemes.ts';
import { isSettingEnabled } from '../lib/settingsDefaults.ts';

function formatSecs(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function FloatingRadioPlayer() {
  const { settings, navigate } = useApp();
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
    triggerStinger,
  } = useRadio();

  const [queueOpen, setQueueOpen] = useState(false);

  const theme = resolveRadioTheme(settings.radio_theme);
  const showVisualizer = isSettingEnabled(settings.radio_show_visualizer);
  const stationName = settings.radio_station_name || 'إذاعة براعم الجنوب';
  const tickerText = (settings.radio_ticker_text || '').trim();
  const showMiniWave = showVisualizer && playing && !inJingleTransition;

  if (collapsed) {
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

  return (
    <div className="fixed bottom-3 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none" dir="rtl">
      <div className="max-w-6xl mx-auto pointer-events-auto relative">
        {/* Expandable Queue / GDrive Drawer */}
        {(queueOpen || gdriveFallbackUrl) && (
          <div
            className={`mb-2 rounded-2xl border p-4 shadow-2xl ${theme.barContainer} ${theme.barBorder}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b border-current/10">
              <div className="flex items-center gap-2 text-xs font-bold">
                <ListMusic className="w-4 h-4" />
                <span>قائمة البث العشوائي ({queue.length} مقطع صوتي)</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={reshuffleQueue}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] cursor-pointer ${theme.controlBtn}`}
                >
                  <Shuffle className="w-3 h-3" />
                  <span>إعادة الخلط عشوائياً</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/radio-bara3im-aljanoub')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] cursor-pointer ${theme.pillActive}`}
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>صفحة الإذاعة المستقلة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setQueueOpen(false)}
                  aria-label="إغلاق القائمة"
                  className={`p-1 rounded-lg cursor-pointer ${theme.controlBtn}`}
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>

            {gdriveFallbackUrl && (
              <div className="mb-3 rounded-xl overflow-hidden border border-current/15 bg-white">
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
            )}

            <div className="max-h-52 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {queue.map((track, idx) => {
                const isCurrent = currentTrack?.key === track.key && mode === 'archive';
                return (
                  <button
                    key={track.key}
                    type="button"
                    onClick={() => playTrackAt(track.key)}
                    className={`flex items-center gap-2.5 p-2 rounded-xl text-right transition-colors cursor-pointer ${
                      isCurrent ? theme.pillActive : theme.pillBg
                    }`}
                  >
                    <span className="text-[10px] font-mono opacity-75 w-5 text-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate">{track.title}</div>
                      <div className="text-[10px] opacity-75 truncate">
                        {track.categoryName} · {track.studentName}
                      </div>
                    </div>
                  </button>
                );
              })}
              {queue.length === 0 && (
                <div className="col-span-full text-xs opacity-75 py-4 text-center">
                  لا توجد مقاطع صوتية منشورة حالياً في المحاور المحددة.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Main Persistent Bottom Radio Console */}
        <div
          className={`rounded-2xl border overflow-hidden ${theme.barContainer} ${theme.barBorder}`}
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
                      <Shuffle className="w-2.5 h-2.5" />
                      <span>أرشيف عشوائي</span>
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
                      'البث المباشر غير مربوط حالياً — يمكنك الاستماع لبث الأرشيف العشوائي'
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
              {mode === 'archive' && (
                <button
                  type="button"
                  onClick={playPrev}
                  disabled={queue.length <= 1}
                  title="المقطع السابق"
                  aria-label="المقطع السابق"
                  className={`p-2 rounded-xl transition-colors cursor-pointer disabled:opacity-40 ${theme.controlBtn}`}
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              )}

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

              {mode === 'archive' && (
                <button
                  type="button"
                  onClick={() => playNext(true)}
                  disabled={queue.length <= 1}
                  title="مقطع عشوائي تالٍ"
                  aria-label="مقطع عشوائي تالٍ"
                  className={`p-2 rounded-xl transition-colors cursor-pointer disabled:opacity-40 ${theme.controlBtn}`}
                >
                  <SkipBack className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={triggerStinger}
                title="تشغيل فاصل إذاعي"
                aria-label="تشغيل فاصل إذاعي"
                className={`hidden sm:inline-flex p-2 rounded-xl transition-colors cursor-pointer ${theme.controlBtn}`}
              >
                <Sparkles className="w-4 h-4" />
              </button>

              {mode === 'archive' && duration > 0 && (
                <span className={`hidden md:inline text-[11px] font-mono tabular-nums px-1.5 ${theme.subText}`} dir="ltr">
                  {formatSecs(currentTime)} / {formatSecs(duration)}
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

              <button
                type="button"
                onClick={() => setQueueOpen((q) => !q)}
                title="قائمة المقاطع"
                aria-label="عرض قائمة مقاطع الإذاعة"
                className={`p-2 rounded-xl cursor-pointer ${theme.controlBtn}`}
              >
                <ListMusic className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/radio-bara3im-aljanoub')}
                title="فتح صفحة الإذاعة المستقلة"
                aria-label="فتح صفحة إذاعة براعم الجنوب المستقلة"
                className={`p-2 rounded-xl cursor-pointer ${theme.controlBtn}`}
              >
                <Maximize2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setCollapsed(true)}
                title="تصغير المشغل"
                aria-label="تصغير مشغل الراديو"
                className={`p-2 rounded-xl cursor-pointer ${theme.controlBtn}`}
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bottom Station Ticker & Next Track Strip */}
          {(tickerText || (mode === 'archive' && nextTrack)) && (
            <div
              className={`px-4 py-1 text-[11px] flex items-center justify-between gap-4 ${theme.tickerBg}`}
            >
              <div className="truncate flex-1">
                {tickerText || 'إذاعة براعم الجنوب التربوية — بث متواصل'}
              </div>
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
