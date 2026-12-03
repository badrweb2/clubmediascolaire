import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpLeft, CalendarDays, Clock, MapPin, Sparkles } from 'lucide-react';
import type {
  EventsCardRadius,
  EventsCardShadow,
  EventsCardThemeId,
  EventsFontSize,
  EventsStyle,
  PlatformEventItem,
} from '../types.ts';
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

export interface EventsThemeStyles {
  isLightBanner: boolean;
  heroBox: string;
  heroBadge: string;
  heroTitle: string;
  heroDesc: string;
  heroMeta: string;
  heroIcon: string;
  heroLink: string;
  countdownLabel: string;
  countdownDarkTile: string;
  countdownDarkSub: string;
  secondaryCard: string;
  secondaryBadge: string;
  cardTitleHighlight: string;
  featuredCard: string;
  featuredLabel: string;
  timelineWrapper: string;
  timelineDotActive: string;
  headerBadge: string;
  headerLink: string;
}

export function resolveEventsThemeStyles(themeId?: string): EventsThemeStyles {
  switch (themeId as EventsCardThemeId) {
    case 'emerald-campus':
      return {
        isLightBanner: false,
        heroBox: 'bg-gradient-to-br from-[#022C22] via-[#065F46] to-[#059669] text-white border-emerald-900/40',
        heroBadge: 'bg-amber-300/20 text-amber-200 border-amber-200/30',
        heroTitle: 'text-white',
        heroDesc: 'text-emerald-100',
        heroMeta: 'text-emerald-100',
        heroIcon: 'text-amber-300',
        heroLink: 'text-amber-200',
        countdownLabel: 'text-emerald-200',
        countdownDarkTile: 'bg-white/15 border-white/25 text-white',
        countdownDarkSub: 'text-emerald-100',
        secondaryCard: 'bg-white border-emerald-200/80 hover:border-emerald-500/50',
        secondaryBadge: 'text-emerald-800 bg-emerald-50 border border-emerald-200/70',
        cardTitleHighlight: 'text-emerald-700',
        featuredCard: 'bg-gradient-to-b from-emerald-50/70 to-white border-emerald-500/35',
        featuredLabel: 'text-emerald-700',
        timelineWrapper: 'bg-white border-emerald-200/80',
        timelineDotActive: 'bg-emerald-700 text-white',
        headerBadge: 'bg-emerald-50 border-emerald-200 text-emerald-700',
        headerLink: 'text-emerald-700',
      };
    case 'amber-gold':
      return {
        isLightBanner: false,
        heroBox: 'bg-gradient-to-br from-[#451A03] via-[#92400E] to-[#D97706] text-white border-amber-900/40',
        heroBadge: 'bg-yellow-200/20 text-yellow-100 border-yellow-200/35',
        heroTitle: 'text-white',
        heroDesc: 'text-amber-100',
        heroMeta: 'text-amber-100',
        heroIcon: 'text-yellow-200',
        heroLink: 'text-yellow-100',
        countdownLabel: 'text-amber-200',
        countdownDarkTile: 'bg-black/20 border-white/25 text-white',
        countdownDarkSub: 'text-amber-100',
        secondaryCard: 'bg-white border-amber-200/80 hover:border-amber-500/60',
        secondaryBadge: 'text-amber-900 bg-amber-50 border border-amber-200',
        cardTitleHighlight: 'text-amber-700',
        featuredCard: 'bg-gradient-to-b from-amber-50/80 to-white border-amber-500/35',
        featuredLabel: 'text-amber-800',
        timelineWrapper: 'bg-white border-amber-200/80',
        timelineDotActive: 'bg-amber-600 text-white',
        headerBadge: 'bg-amber-50 border-amber-200 text-amber-700',
        headerLink: 'text-amber-700',
      };
    case 'violet-creative':
      return {
        isLightBanner: false,
        heroBox: 'bg-gradient-to-br from-[#2E1065] via-[#5B21B6] to-[#7C3AED] text-white border-violet-900/40',
        heroBadge: 'bg-fuchsia-300/20 text-fuchsia-100 border-fuchsia-200/35',
        heroTitle: 'text-white',
        heroDesc: 'text-violet-100',
        heroMeta: 'text-violet-100',
        heroIcon: 'text-amber-300',
        heroLink: 'text-amber-200',
        countdownLabel: 'text-violet-200',
        countdownDarkTile: 'bg-white/15 border-white/25 text-white',
        countdownDarkSub: 'text-violet-100',
        secondaryCard: 'bg-white border-violet-200/80 hover:border-violet-500/50',
        secondaryBadge: 'text-violet-800 bg-violet-50 border border-violet-200/70',
        cardTitleHighlight: 'text-violet-700',
        featuredCard: 'bg-gradient-to-b from-violet-50/70 to-white border-violet-500/35',
        featuredLabel: 'text-violet-700',
        timelineWrapper: 'bg-white border-violet-200/80',
        timelineDotActive: 'bg-violet-700 text-white',
        headerBadge: 'bg-violet-50 border-violet-200 text-violet-700',
        headerLink: 'text-violet-700',
      };
    case 'rose-festival':
      return {
        isLightBanner: false,
        heroBox: 'bg-gradient-to-br from-[#4C0519] via-[#9F1239] to-[#E11D48] text-white border-rose-900/40',
        heroBadge: 'bg-amber-300/20 text-amber-100 border-amber-200/35',
        heroTitle: 'text-white',
        heroDesc: 'text-rose-100',
        heroMeta: 'text-rose-100',
        heroIcon: 'text-amber-200',
        heroLink: 'text-amber-100',
        countdownLabel: 'text-rose-200',
        countdownDarkTile: 'bg-white/15 border-white/25 text-white',
        countdownDarkSub: 'text-rose-100',
        secondaryCard: 'bg-white border-rose-200/80 hover:border-rose-500/50',
        secondaryBadge: 'text-rose-800 bg-rose-50 border border-rose-200/70',
        cardTitleHighlight: 'text-rose-700',
        featuredCard: 'bg-gradient-to-b from-rose-50/70 to-white border-rose-500/35',
        featuredLabel: 'text-rose-700',
        timelineWrapper: 'bg-white border-rose-200/80',
        timelineDotActive: 'bg-rose-600 text-white',
        headerBadge: 'bg-rose-50 border-rose-200 text-rose-700',
        headerLink: 'text-rose-700',
      };
    case 'slate-minimal':
      return {
        isLightBanner: false,
        heroBox: 'bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#334155] text-white border-slate-800',
        heroBadge: 'bg-slate-400/20 text-slate-100 border-slate-300/30',
        heroTitle: 'text-white',
        heroDesc: 'text-slate-200',
        heroMeta: 'text-slate-200',
        heroIcon: 'text-sky-300',
        heroLink: 'text-sky-200',
        countdownLabel: 'text-slate-300',
        countdownDarkTile: 'bg-white/10 border-white/20 text-white',
        countdownDarkSub: 'text-slate-200',
        secondaryCard: 'bg-white border-slate-200 hover:border-slate-500/60',
        secondaryBadge: 'text-slate-800 bg-slate-100 border border-slate-200',
        cardTitleHighlight: 'text-slate-800',
        featuredCard: 'bg-gradient-to-b from-slate-100/80 to-white border-slate-400/50',
        featuredLabel: 'text-slate-800',
        timelineWrapper: 'bg-white border-slate-200',
        timelineDotActive: 'bg-slate-800 text-white',
        headerBadge: 'bg-slate-100 border-slate-300 text-slate-700',
        headerLink: 'text-slate-800',
      };
    case 'light-clean':
      return {
        isLightBanner: true,
        heroBox: 'bg-gradient-to-br from-white via-blue-50/70 to-slate-50 text-slate-900 border-blue-200',
        heroBadge: 'bg-blue-50 text-[#1E40AF] border-blue-200',
        heroTitle: 'text-slate-900',
        heroDesc: 'text-slate-600',
        heroMeta: 'text-slate-600',
        heroIcon: 'text-[#1E40AF]',
        heroLink: 'text-[#1E40AF]',
        countdownLabel: 'text-slate-500',
        countdownDarkTile: 'bg-white border-blue-200 text-slate-900 shadow-xs',
        countdownDarkSub: 'text-slate-500',
        secondaryCard: 'bg-white border-slate-200 hover:border-[#1E40AF]/45',
        secondaryBadge: 'text-[#1E40AF] bg-blue-50 border border-blue-200/70',
        cardTitleHighlight: 'text-[#1E40AF]',
        featuredCard: 'bg-white border-blue-300',
        featuredLabel: 'text-[#1E40AF]',
        timelineWrapper: 'bg-white border-slate-200',
        timelineDotActive: 'bg-[#1E40AF] text-white',
        headerBadge: 'bg-blue-50 border-blue-200 text-[#1E40AF]',
        headerLink: 'text-[#1E40AF]',
      };
    case 'royal-blue':
    default:
      return {
        isLightBanner: false,
        heroBox: 'bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#1D4ED8] text-white border-blue-900/40',
        heroBadge: 'bg-amber-400/20 text-amber-200 border-amber-300/30',
        heroTitle: 'text-white',
        heroDesc: 'text-blue-100',
        heroMeta: 'text-blue-100',
        heroIcon: 'text-amber-300',
        heroLink: 'text-amber-200',
        countdownLabel: 'text-blue-200',
        countdownDarkTile: 'bg-white/15 border-white/20 text-white backdrop-blur-xs',
        countdownDarkSub: 'text-blue-100',
        secondaryCard: 'bg-white border-slate-200 hover:border-[#1E40AF]/40',
        secondaryBadge: 'text-[#1E40AF] bg-blue-50',
        cardTitleHighlight: 'text-[#1E40AF]',
        featuredCard: 'bg-gradient-to-b from-blue-50/70 to-white border-[#1E40AF]/30',
        featuredLabel: 'text-[#1E40AF]',
        timelineWrapper: 'bg-white border-slate-200',
        timelineDotActive: 'bg-[#1E40AF] text-white',
        headerBadge: 'bg-amber-50 border-amber-200 text-amber-700',
        headerLink: 'text-[#1E40AF]',
      };
  }
}

function resolveFontScaleClasses(size?: string) {
  switch (size as EventsFontSize) {
    case 'small':
      return {
        sectionTitle: 'text-lg sm:text-xl',
        heroTitle: 'text-lg sm:text-xl',
        cardTitle: 'text-sm',
        smallCardTitle: 'text-xs sm:text-sm',
        desc: 'text-xs',
        meta: 'text-[11px]',
        countdownNum: 'text-base sm:text-xl',
        countdownUnit: 'text-[10px]',
      };
    case 'large':
      return {
        sectionTitle: 'text-2xl sm:text-3xl',
        heroTitle: 'text-2xl sm:text-3xl',
        cardTitle: 'text-lg sm:text-xl',
        smallCardTitle: 'text-base',
        desc: 'text-sm sm:text-base',
        meta: 'text-xs sm:text-sm',
        countdownNum: 'text-xl sm:text-3xl',
        countdownUnit: 'text-xs',
      };
    case 'xlarge':
      return {
        sectionTitle: 'text-2xl sm:text-4xl',
        heroTitle: 'text-2xl sm:text-4xl',
        cardTitle: 'text-xl sm:text-2xl',
        smallCardTitle: 'text-base sm:text-lg',
        desc: 'text-base',
        meta: 'text-sm',
        countdownNum: 'text-2xl sm:text-3xl',
        countdownUnit: 'text-xs',
      };
    case 'normal':
    default:
      return {
        sectionTitle: 'text-xl sm:text-2xl',
        heroTitle: 'text-xl sm:text-2xl',
        cardTitle: 'text-base',
        smallCardTitle: 'text-sm',
        desc: 'text-xs sm:text-sm',
        meta: 'text-xs',
        countdownNum: 'text-lg sm:text-2xl',
        countdownUnit: 'text-[11px]',
      };
  }
}

function resolveRadiusClasses(radius?: string) {
  switch (radius as EventsCardRadius) {
    case 'sharp':
      return { hero: 'rounded-xl', card: 'rounded-lg', tile: 'rounded-lg' };
    case 'rounded':
      return { hero: 'rounded-2xl', card: 'rounded-xl', tile: 'rounded-xl' };
    case 'soft':
    default:
      return { hero: 'rounded-3xl', card: 'rounded-2xl', tile: 'rounded-xl' };
  }
}

function resolveShadowClasses(shadow?: string) {
  switch (shadow as EventsCardShadow) {
    case 'flat':
      return { hero: 'shadow-none', card: 'shadow-none' };
    case 'elevated':
      return { hero: 'shadow-xl', card: 'shadow-md hover:shadow-lg' };
    case 'soft':
    default:
      return { hero: 'shadow-lg', card: 'shadow-xs hover:shadow-sm' };
  }
}

export function EventsCountdownSection({
  title,
  events,
  styleMode = 'banner',
  fontSize,
  cardTheme,
  cardRadius,
  cardShadow,
  showStandaloneLink = false,
}: {
  title: string;
  events: PlatformEventItem[];
  styleMode?: EventsStyle;
  fontSize?: EventsFontSize;
  cardTheme?: EventsCardThemeId;
  cardRadius?: EventsCardRadius;
  cardShadow?: EventsCardShadow;
  showStandaloneLink?: boolean;
}) {
  const { settings, navigate } = useApp();
  const [nowMs, setNowMs] = useState(() => Date.now());

  const effectiveFontSize = fontSize || settings.events_font_size || 'normal';
  const effectiveTheme = cardTheme || settings.events_card_theme || 'royal-blue';
  const effectiveRadius = cardRadius || settings.events_card_radius || 'soft';
  const effectiveShadow = cardShadow || settings.events_card_shadow || 'soft';

  const theme = resolveEventsThemeStyles(effectiveTheme);
  const typo = resolveFontScaleClasses(effectiveFontSize);
  const radii = resolveRadiusClasses(effectiveRadius);
  const shadows = resolveShadowClasses(effectiveShadow);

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

  const renderCountdownBlocks = (heroBannerStyle = true) => {
    if (!countdown) return null;
    if (countdown.expired) {
      return (
        <div
          className={`inline-flex items-center gap-2 px-4 py-2 ${radii.tile} text-sm font-bold ${
            heroBannerStyle && !theme.isLightBanner
              ? 'bg-emerald-500/20 text-emerald-100 border border-emerald-300/30'
              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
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
            className={`${radii.tile} px-2.5 py-2 sm:px-3.5 sm:py-2.5 text-center border ${
              heroBannerStyle
                ? theme.countdownDarkTile
                : 'bg-slate-50 border-slate-200 text-slate-900'
            }`}
          >
            <div className={`${typo.countdownNum} font-extrabold tabular-nums leading-none`}>
              {String(u.value).padStart(2, '0')}
            </div>
            <div
              className={`mt-1 ${typo.countdownUnit} font-medium ${
                heroBannerStyle ? theme.countdownDarkSub : 'text-slate-500'
              }`}
            >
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
          <span
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${theme.headerBadge}`}
          >
            <CalendarDays className="w-4 h-4" />
          </span>
          <div>
            <h2 className={`${typo.sectionTitle} font-bold text-slate-900`}>{title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              تابع مواعيد المسابقات، الأيام العلمية، والتظاهرات التربوية للموسم الدراسي
            </p>
          </div>
        </div>
        {showStandaloneLink && (
          <button
            type="button"
            onClick={() => navigate('/events')}
            className={`text-sm font-medium ${theme.headerLink} hover:underline inline-flex items-center gap-1 cursor-pointer`}
          >
            <span>عرض التقويم الكامل</span>
            <ArrowUpLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {styleMode === 'banner' && (
        <div className="space-y-4">
          <div
            className={`${radii.hero} ${theme.heroBox} ${shadows.hero} p-6 sm:p-8 border relative overflow-hidden`}
          >
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border mb-3 ${theme.heroBadge}`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>الفعالية القادمة · {featuredEvent.category}</span>
                </div>
                <h3 className={`${typo.heroTitle} font-bold ${theme.heroTitle} leading-snug`}>
                  {featuredEvent.title}
                </h3>
                {featuredEvent.description && (
                  <p className={`mt-2 ${typo.desc} ${theme.heroDesc} leading-relaxed`}>
                    {featuredEvent.description}
                  </p>
                )}
                <div className={`mt-4 flex flex-wrap items-center gap-4 ${typo.meta} ${theme.heroMeta}`}>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className={`w-3.5 h-3.5 ${theme.heroIcon}`} />
                    {formatArabicEventDate(featuredEvent.date_iso)}
                  </span>
                  {featuredEvent.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className={`w-3.5 h-3.5 ${theme.heroIcon}`} />
                      {featuredEvent.location}
                    </span>
                  )}
                  {featuredEvent.link_url && isSafeUrl(featuredEvent.link_url) && (
                    <a
                      href={featuredEvent.link_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1 font-semibold ${theme.heroLink} hover:underline`}
                    >
                      <span>التفاصيل</span>
                      <ArrowUpLeft className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>

              <div className="shrink-0">
                <p className={`text-[11px] font-semibold ${theme.countdownLabel} mb-2 text-center lg:text-right`}>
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
                  className={`border ${radii.card} ${shadows.card} ${theme.secondaryCard} p-4 flex flex-col justify-between gap-3 transition-all`}
                >
                  <div>
                    <span
                      className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${theme.secondaryBadge}`}
                    >
                      {ev.category}
                    </span>
                    <h4 className={`mt-2 ${typo.smallCardTitle} font-bold text-slate-900`}>
                      {ev.title}
                    </h4>
                    {ev.description && (
                      <p className={`mt-1 ${typo.desc} text-slate-600 line-clamp-2`}>
                        {ev.description}
                      </p>
                    )}
                  </div>
                  <div className={`pt-2.5 border-t border-slate-100 space-y-1 ${typo.meta} text-slate-500`}>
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
                className={`${radii.card} ${shadows.card} border p-5 flex flex-col justify-between gap-4 transition-all ${
                  idx === 0 ? theme.featuredCard : theme.secondaryCard
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${theme.secondaryBadge}`}>
                      {ev.category}
                    </span>
                    {idx === 0 && (
                      <span className={`text-[11px] font-bold ${theme.featuredLabel}`}>الحدث القادم</span>
                    )}
                  </div>
                  <h3 className={`${typo.cardTitle} font-bold text-slate-900 leading-snug`}>{ev.title}</h3>
                  {ev.description && (
                    <p className={`mt-1.5 ${typo.desc} text-slate-600 leading-relaxed`}>{ev.description}</p>
                  )}
                </div>

                <div className="space-y-3">
                  {idx === 0 && renderCountdownBlocks(false)}
                  {idx > 0 && left && !left.expired && (
                    <div className={`text-xs font-semibold px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 ${theme.secondaryBadge}`}>
                      <Clock className="w-3.5 h-3.5" />
                      <span>متبقٍ {left.days} يوم و{left.hours} ساعة</span>
                    </div>
                  )}
                  <div className={`pt-2.5 border-t border-slate-100 ${typo.meta} text-slate-500 space-y-1`}>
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
        <div className={`border ${radii.card} ${shadows.card} ${theme.timelineWrapper} p-5 sm:p-6 space-y-5`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <span className={`text-xs font-semibold ${theme.featuredLabel}`}>أقرب موعد قادم</span>
              <h3 className={`${typo.cardTitle} font-bold text-slate-900 mt-0.5`}>{featuredEvent.title}</h3>
            </div>
            {renderCountdownBlocks(false)}
          </div>

          <div className="space-y-4">
            {orderedList.map((ev, idx) => (
              <div key={ev.id} className="flex items-start gap-3 sm:gap-4">
                <div className="flex flex-col items-center shrink-0 pt-1">
                  <span
                    className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center ${
                      idx === 0 ? theme.timelineDotActive : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  {idx < orderedList.length - 1 && <span className="w-0.5 h-8 bg-slate-200 mt-1" />}
                </div>
                <div className="flex-1 pb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className={`${typo.smallCardTitle} font-bold text-slate-900`}>{ev.title}</h4>
                    <span className={`text-[11px] px-2 py-0.5 rounded-full ${theme.secondaryBadge}`}>
                      {ev.category}
                    </span>
                  </div>
                  <div className={`mt-1 flex flex-wrap items-center gap-3 ${typo.meta} text-slate-500`}>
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
                  {ev.description && <p className={`mt-1 ${typo.desc} text-slate-600`}>{ev.description}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
