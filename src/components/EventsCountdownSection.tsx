import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpLeft, CalendarDays, Clock, MapPin, Sparkles } from 'lucide-react';
import type { EventsStyle, PlatformEventItem } from '../types.ts';
import { isSafeUrl } from '../lib/mediaUtils.ts';
import { useApp } from '../context/AppContext.tsx';

function getTimeLeftParts(targetIso: string, nowMs: number) {
  const ts = Date.parse(targetIso);
  if (!Number.isFinite(ts)) return null;
  const diff = ts - nowMs;
  if (diff <= 0) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { expired: false, days, hours, minutes, seconds };
}

function formatArabicEventDate(dateIso: string): string {
  const ts = Date.parse(dateIso);
  if (!Number.isFinite(ts)) return dateIso;
  try {
    return new Intl.DateTimeFormat('ar-MA', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return dateIso;
  }
}

export function EventsCountdownSection({
  title,
  events,
  styleMode = 'banner',
  showStandaloneLink = false,
}: {
  title: string;
  events: PlatformEventItem[];
  styleMode?: EventsStyle;
  showStandaloneLink?: boolean;
}) {
  const { navigate } = useApp();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const enabledEvents = useMemo(() => {
    return events
      .filter((e) => e.enabled !== false && e.title.trim())
      .slice()
      .sort((a, b) => {
        const ta = Date.parse(a.date_iso);
        const tb = Date.parse(b.date_iso);
        return (Number.isFinite(ta) ? ta : 0) - (Number.isFinite(tb) ? tb : 0);
      });
  }, [events]);

  if (enabledEvents.length === 0) return null;

  const upcomingEvents = enabledEvents.filter((e) => {
    const ts = Date.parse(e.date_iso);
    return !Number.isFinite(ts) || ts >= nowMs - 86400000;
  });
  const orderedList = upcomingEvents.length > 0 ? upcomingEvents : enabledEvents;
  const featuredEvent = orderedList[0];
  const restEvents = orderedList.slice(1);
  const countdown = getTimeLeftParts(featuredEvent.date_iso, nowMs);

  const renderCountdownBlocks = (dark = true) => {
    if (!countdown) return null;
    if (countdown.expired) {
      return (
        <div
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold ${
            dark ? 'bg-emerald-500/20 text-emerald-100 border border-emerald-300/30' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>تنطلق الفعالية اليوم بإذن الله!</span>
        </div>
      );
    }

    const units = [
      { value: countdown.days, label: 'يوم' },
      { value: countdown.hours, label: 'ساعة' },
      { value: countdown.minutes, label: 'دقيقة' },
      { value: countdown.seconds, label: 'ثانية' },
    ];

    return (
      <div className="grid grid-cols-4 gap-2 sm:gap-3" dir="ltr">
        {units.map((u) => (
          <div
            key={u.label}
            className={`rounded-xl px-2.5 py-2 sm:px-3.5 sm:py-2.5 text-center border ${
              dark
                ? 'bg-white/15 border-white/20 text-white backdrop-blur-xs'
                : 'bg-slate-50 border-slate-200 text-slate-900'
            }`}
          >
            <div className="text-lg sm:text-2xl font-extrabold tabular-nums leading-none">
              {String(u.value).padStart(2, '0')}
            </div>
            <div className={`mt-1 text-[11px] font-medium ${dark ? 'text-blue-100' : 'text-slate-500'}`}>
              {u.label}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <section aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
            <CalendarDays className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              تابع مواعيد المسابقات، الأيام العلمية، والتظاهرات التربوية للموسم الدراسي
            </p>
          </div>
        </div>
        {showStandaloneLink && (
          <button
            type="button"
            onClick={() => navigate('/events')}
            className="text-sm font-medium text-[#1E40AF] hover:underline inline-flex items-center gap-1"
          >
            <span>عرض التقويم الكامل</span>
            <ArrowUpLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {styleMode === 'banner' && (
        <div className="space-y-4">
          <div className="rounded-3xl bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#1D4ED8] text-white p-6 sm:p-8 shadow-lg border border-blue-900/40 relative overflow-hidden">
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/30 mb-3">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>الفعالية القادمة · {featuredEvent.category}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white leading-snug">
                  {featuredEvent.title}
                </h3>
                {featuredEvent.description && (
                  <p className="mt-2 text-sm text-blue-100 leading-relaxed">
                    {featuredEvent.description}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-blue-100">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-300" />
                    {formatArabicEventDate(featuredEvent.date_iso)}
                  </span>
                  {featuredEvent.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-amber-300" />
                      {featuredEvent.location}
                    </span>
                  )}
                  {featuredEvent.link_url && isSafeUrl(featuredEvent.link_url) && (
                    <a
                      href={featuredEvent.link_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-amber-200 hover:underline"
                    >
                      <span>التفاصيل</span>
                      <ArrowUpLeft className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>

              <div className="shrink-0">
                <p className="text-[11px] font-semibold text-blue-200 mb-2 text-center lg:text-right">
                  العد التنازلي للانطلاق
                </p>
                {renderCountdownBlocks(true)}
              </div>
            </div>
          </div>

          {restEvents.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {restEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-3 hover:border-[#1E40AF]/40 transition-colors"
                >
                  <div>
                    <span className="inline-block text-[11px] font-semibold text-[#1E40AF] bg-blue-50 px-2.5 py-0.5 rounded-full">
                      {ev.category}
                    </span>
                    <h4 className="mt-2 text-sm font-bold text-slate-900">{ev.title}</h4>
                    {ev.description && (
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2">{ev.description}</p>
                    )}
                  </div>
                  <div className="pt-2.5 border-t border-slate-100 space-y-1 text-[11px] text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{formatArabicEventDate(ev.date_iso)}</span>
                    </div>
                    {ev.location && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{ev.location}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {styleMode === 'cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {orderedList.map((ev, idx) => {
            const left = getTimeLeftParts(ev.date_iso, nowMs);
            return (
              <div
                key={ev.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-shadow ${
                  idx === 0
                    ? 'bg-gradient-to-b from-blue-50/70 to-white border-[#1E40AF]/30 shadow-xs'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                      {ev.category}
                    </span>
                    {idx === 0 && (
                      <span className="text-[11px] font-bold text-[#1E40AF]">الحدث القادم</span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 leading-snug">{ev.title}</h3>
                  {ev.description && (
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{ev.description}</p>
                  )}
                </div>

                <div className="space-y-3">
                  {idx === 0 && renderCountdownBlocks(false)}
                  {idx > 0 && left && !left.expired && (
                    <div className="text-xs font-semibold text-[#1E40AF] bg-blue-50/80 px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>متبقٍ {left.days} يوم و{left.hours} ساعة</span>
                    </div>
                  )}
                  <div className="pt-2.5 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                      <span>{formatArabicEventDate(ev.date_iso)}</span>
                    </div>
                    {ev.location && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{ev.location}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {styleMode === 'timeline' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <span className="text-xs font-semibold text-[#1E40AF]">أقرب موعد قادم</span>
              <h3 className="text-lg font-bold text-slate-900 mt-0.5">{featuredEvent.title}</h3>
            </div>
            {renderCountdownBlocks(false)}
          </div>

          <div className="space-y-4">
            {orderedList.map((ev, idx) => (
              <div key={ev.id} className="flex items-start gap-3 sm:gap-4">
                <div className="flex flex-col items-center shrink-0 pt-1">
                  <span
                    className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center ${
                      idx === 0 ? 'bg-[#1E40AF] text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  {idx < orderedList.length - 1 && <span className="w-0.5 h-8 bg-slate-200 mt-1" />}
                </div>
                <div className="flex-1 pb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-bold text-slate-900">{ev.title}</h4>
                    <span className="text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                      {ev.category}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {formatArabicEventDate(ev.date_iso)}
                    </span>
                    {ev.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {ev.location}
                      </span>
                    )}
                  </div>
                  {ev.description && <p className="mt-1 text-xs text-slate-600">{ev.description}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
