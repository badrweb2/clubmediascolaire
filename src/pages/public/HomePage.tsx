import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderKanban,
  Headphones,
  Image as ImageIcon,
  Layers,
  Megaphone,
  Play,
  Search,
  Shuffle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { WorkCard } from '../../components/WorkCard.tsx';
import { AudioRadioPlayer, MediaPlayer } from '../../components/MediaPlayer.tsx';
import { FloatingRadioPlayer } from '../../components/FloatingRadioPlayer.tsx';
import { EventsCountdownSection } from '../../components/EventsCountdownSection.tsx';
import { HonorRollSection } from './StudentProfilePage.tsx';
import { SeriesSection, type SeriesWithWorks } from '../../components/SeriesSection.tsx';
import { ClubsSection, type ClubWithWorks } from '../../components/ClubsSection.tsx';
import { CompetitionsSection } from '../../components/CompetitionsSection.tsx';
import {
  getWorkDetailPath,
  isSafeUrl,
  normalizeImageUrl,
  parseMediaUrlClient,
} from '../../lib/mediaUtils.ts';
import {
  isSettingEnabled,
  parseAnnouncementMessages,
  parseEventsCalendarJson,
  parseHeroExtraButtonsJson,
  parseHeroExtraCoversJson,
  resolveAnnouncementDurationSec,
} from '../../lib/settingsDefaults.ts';
import { resolveBackgroundStyle, resolveCardRadiusClass } from '../../lib/themePresets.ts';
import type {
  Category,
  ClubsPlacement,
  ClubsStyle,
  CompetitionsPlacement,
  CompetitionsStyle,
  EventsCardRadius,
  EventsCardShadow,
  EventsCardThemeId,
  EventsFontSize,
  EventsStyle,
  HonorRollEntry,
  HonorRollStyle,
  PlatformSettings,
  PublicSiteStats,
  SeriesPlacement,
  SeriesStyle,
  WorkItem,
} from '../../types.ts';

interface BootstrapPayload {
  settings: PlatformSettings;
  categories: Category[];
  siteStats?: PublicSiteStats;
  sections: {
    latest: WorkItem[];
    mostViewed: WorkItem[];
    featured: WorkItem[];
    radioCorner: WorkItem[];
    artCorner: WorkItem[];
    videoCorner: WorkItem[];
    projectCorner: WorkItem[];
  };
}

export function HomePage() {
  const {
    navigate,
    settings: ctxSettings,
    categories: ctxCategories,
    siteStats: ctxSiteStats,
  } = useApp();
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [failedHeroUrls, setFailedHeroUrls] = useState<Record<string, boolean>>({});
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [heroHovered, setHeroHovered] = useState(false);
  const [honorEntries, setHonorEntries] = useState<HonorRollEntry[]>([]);
  const [seriesEntries, setSeriesEntries] = useState<SeriesWithWorks[]>([]);
  const [clubsEntries, setClubsEntries] = useState<ClubWithWorks[]>([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch('/api/public/bootstrap')
      .then((r) => r.json())
      .then((payload: BootstrapPayload) => {
        if (active) setData(payload);
      })
      .catch(() => {
        // fallback handled cleanly
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const settings = data?.settings || ctxSettings;
  const allCategories = data?.categories || ctxCategories;
  const mainCategories = allCategories.filter((c) => c.parent_id === null);
  const sections = data?.sections;
  const siteStats =
    ctxSiteStats.total_site_visits >= (data?.siteStats?.total_site_visits || 0)
      ? ctxSiteStats
      : data?.siteStats || ctxSiteStats;

  const totalPublishedCount = mainCategories.reduce((sum, c) => sum + (c.item_count || 0), 0);
  const accentColor = settings.primary_color || '#1E40AF';
  const heroZoom = isSettingEnabled(settings.hero_zoom_enabled);
  const animationsEnabled = isSettingEnabled(settings.enable_animations);
  const cardBgStyle = resolveBackgroundStyle(settings.bg_cards, { isCard: true });
  const radiusClass = resolveCardRadiusClass(settings.card_radius);
  const homeBgStyle = resolveBackgroundStyle(settings.bg_home || settings.bg_site);
  const isFourCols = settings.cards_per_row === '4';
  const cardsGridClass = isFourCols ? 'lg:grid-cols-4' : 'lg:grid-cols-3';
  const sectionLimit = Math.max(3, Math.min(8, Number(settings.home_section_limit) || 4));
  const showStudentName = settings.privacy_show_student_name !== '0';

  const honorPlacement = settings.honor_roll_placement || 'both';
  const honorEnabledOnHome =
    settings.honor_roll_enabled !== '0' &&
    showStudentName &&
    honorPlacement !== 'page_only';
  const honorLimit = Math.max(3, Math.min(24, Number(settings.honor_roll_limit) || 6));

  useEffect(() => {
    if (!honorEnabledOnHome) {
      setHonorEntries([]);
      return;
    }
    let active = true;
    fetch(`/api/public/students?limit=${honorLimit}`)
      .then((r) => (r.ok ? r.json() : { honorRoll: [] }))
      .then((payload: { honorRoll?: HonorRollEntry[] }) => {
        if (active) setHonorEntries(payload.honorRoll || []);
      })
      .catch(() => {
        if (active) setHonorEntries([]);
      });
    return () => {
      active = false;
    };
  }, [honorEnabledOnHome, honorLimit]);

  const seriesPlacement = (settings.series_placement as SeriesPlacement) || 'home_bottom';
  const seriesEnabledOnHome =
    isSettingEnabled(settings.series_enabled) && seriesPlacement !== 'page_only';

  const clubsPlacement = (settings.clubs_placement as ClubsPlacement) || 'home_bottom';
  const clubsEnabledOnHome =
    isSettingEnabled(settings.clubs_enabled) && clubsPlacement !== 'page_only';

  const competitionsPlacement =
    (settings.competitions_placement as CompetitionsPlacement) || 'competitions_page';
  const competitionsEnabledOnHome =
    isSettingEnabled(settings.competitions_enabled) &&
    (competitionsPlacement === 'home_top' ||
      competitionsPlacement === 'home_bottom' ||
      competitionsPlacement === 'both');

  useEffect(() => {
    if (!seriesEnabledOnHome) {
      setSeriesEntries([]);
      return;
    }
    let active = true;
    fetch('/api/public/series')
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((payload: { items?: SeriesWithWorks[] }) => {
        if (active) setSeriesEntries(payload.items || []);
      })
      .catch(() => {
        if (active) setSeriesEntries([]);
      });
    return () => {
      active = false;
    };
  }, [seriesEnabledOnHome, settings.series_items_json]);

  useEffect(() => {
    if (!clubsEnabledOnHome) {
      setClubsEntries([]);
      return;
    }
    let active = true;
    fetch('/api/public/clubs')
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((payload: { items?: ClubWithWorks[] }) => {
        if (active) setClubsEntries(payload.items || []);
      })
      .catch(() => {
        if (active) setClubsEntries([]);
      });
    return () => {
      active = false;
    };
  }, [clubsEnabledOnHome, settings.clubs_list_json]);

  const heroImages = useMemo(() => {
    const primary = normalizeImageUrl(settings.hero_cover_url);
    const extras = parseHeroExtraCoversJson(settings.hero_extra_covers_json);
    const merged = [primary, ...extras].filter(
      (url, idx, arr) => Boolean(url) && isSafeUrl(url) && arr.indexOf(url) === idx && !failedHeroUrls[url]
    );
    return merged;
  }, [settings.hero_cover_url, settings.hero_extra_covers_json, failedHeroUrls]);

  useEffect(() => {
    if (heroSlideIdx >= heroImages.length) {
      setHeroSlideIdx(0);
    }
  }, [heroSlideIdx, heroImages.length]);

  useEffect(() => {
    if (heroImages.length <= 1 || heroHovered || !animationsEnabled) return;
    const timer = window.setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % heroImages.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [heroImages.length, heroHovered, animationsEnabled]);

  const announcementText = (settings.announcement_text || '').trim();
  const announcementMessages = useMemo(
    () => parseAnnouncementMessages(announcementText),
    [announcementText]
  );
  const showAnnouncement =
    isSettingEnabled(settings.announcement_enabled) && announcementMessages.length > 0;
  const announcementIsArabic = /[\u0600-\u06FF]/.test(announcementText);
  const announcementColor = settings.announcement_bg_color || accentColor;
  const tickerDurationSec = resolveAnnouncementDurationSec(
    announcementText,
    settings.announcement_speed
  );
  const eventsCalendarItems = useMemo(
    () => parseEventsCalendarJson(settings.events_calendar_json),
    [settings.events_calendar_json]
  );
  const eventsPlacement = settings.events_placement || 'home_top';
  const eventsTitle = settings.events_title || 'تقويم الأنشطة والفعاليات القادمة';
  const eventsStyle = (settings.events_style as EventsStyle) || 'banner';
  const eventsFontSize = (settings.events_font_size as EventsFontSize) || 'normal';
  const eventsCardTheme = (settings.events_card_theme as EventsCardThemeId) || 'royal-blue';
  const eventsCardRadius = (settings.events_card_radius as EventsCardRadius) || 'soft';
  const eventsCardShadow = (settings.events_card_shadow as EventsCardShadow) || 'soft';
  const honorTitle = settings.honor_roll_title || 'لوحة الشرف — التلاميذ المبدعون';
  const honorStyle = (settings.honor_roll_style as HonorRollStyle) || 'podium';
  const honorShowStats = settings.honor_roll_show_stats !== '0';
  const showEventsTop =
    settings.events_enabled === '1' &&
    eventsCalendarItems.length > 0 &&
    (eventsPlacement === 'home_top' || eventsPlacement === 'both');
  const showEventsBottom =
    settings.events_enabled === '1' &&
    eventsCalendarItems.length > 0 &&
    (eventsPlacement === 'home_bottom' || eventsPlacement === 'both');
  const showHonorTop =
    honorEnabledOnHome &&
    (honorPlacement === 'home_top' || honorPlacement === 'both') &&
    honorEntries.length > 0;
  const showHonorBottom =
    honorEnabledOnHome &&
    (honorPlacement === 'home_bottom' || honorPlacement === 'both') &&
    honorEntries.length > 0;

  const heroExtraButtons = useMemo(
    () => parseHeroExtraButtonsJson(settings.hero_extra_buttons_json).filter((btn) => btn.enabled),
    [settings.hero_extra_buttons_json]
  );

  const secondaryBtnTarget = (settings.hero_secondary_btn_target || '/projects').trim() || '/projects';
  const showSecondaryBtn = isSettingEnabled(settings.hero_secondary_btn_enabled);
  const showRandomBtn = settings.hero_random_btn_enabled === '1';
  const [pickingRandom, setPickingRandom] = useState(false);

  const promoVideoEnabled = settings.home_promo_video_enabled === '1';
  const rawPromoVideoUrl = (settings.home_promo_video_url || '').trim();
  const promoVideoPlacement = settings.home_promo_video_placement || 'below_hero';
  const promoVideoTitle = (settings.home_promo_video_title || '').trim() || 'فيديو إشهاري تعريفي بالمنصة';
  const promoVideoSubtitle = (settings.home_promo_video_subtitle || '').trim();
  const parsedPromoVideo = useMemo(() => {
    if (!promoVideoEnabled || !rawPromoVideoUrl || !isSafeUrl(rawPromoVideoUrl)) return null;
    const parsed = parseMediaUrlClient(rawPromoVideoUrl, 'direct', 'video');
    if (parsed.valid) {
      return {
        url: rawPromoVideoUrl,
        embedUrl: parsed.embedUrl,
        sourceMethod: parsed.sourceMethod,
      };
    }
    return {
      url: rawPromoVideoUrl,
      embedUrl: rawPromoVideoUrl,
      sourceMethod: 'direct' as const,
    };
  }, [promoVideoEnabled, rawPromoVideoUrl]);

  const renderPromoVideoBlock = () => {
    if (!parsedPromoVideo) return null;
    return (
      <section className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 animate-fade-up">
        <div
          style={cardBgStyle}
          className={`bg-white border border-slate-200 ${radiusClass} p-5 sm:p-7 shadow-xs space-y-4`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                style={{ backgroundColor: `${accentColor}15`, color: accentColor }}
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              >
                <Play className="w-5 h-5 fill-current" />
              </span>
              <div>
                <h2 className="font-display text-lg sm:text-2xl font-bold text-slate-900">
                  {promoVideoTitle}
                </h2>
                {promoVideoSubtitle && (
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{promoVideoSubtitle}</p>
                )}
              </div>
            </div>
          </div>

          <div className="max-w-5xl mx-auto">
            <MediaPlayer
              title={promoVideoTitle}
              contentType="video"
              sourceMethod={parsedPromoVideo.sourceMethod}
              embedUrl={parsedPromoVideo.embedUrl}
              originalUrl={parsedPromoVideo.url}
              compact
            />
          </div>
        </div>
      </section>
    );
  };

  const handleRandomWorkClick = async () => {
    if (pickingRandom) return;
    setPickingRandom(true);
    try {
      const seenIds = new Set<number>();
      const pool: WorkItem[] = [];
      if (sections) {
        const arrays = [
          sections.latest,
          sections.mostViewed,
          sections.featured,
          sections.radioCorner,
          sections.artCorner,
          sections.videoCorner,
          sections.projectCorner,
        ];
        for (const arr of arrays) {
          for (const item of arr || []) {
            if (item && Number.isInteger(item.id) && !seenIds.has(item.id)) {
              seenIds.add(item.id);
              pool.push(item);
            }
          }
        }
      }
      if (pool.length === 0) {
        const resp = await fetch('/api/public/works?limit=50');
        const payload = (await resp.json().catch(() => ({}))) as { items?: WorkItem[] };
        for (const item of payload.items || []) {
          if (item && Number.isInteger(item.id) && !seenIds.has(item.id)) {
            seenIds.add(item.id);
            pool.push(item);
          }
        }
      }
      if (pool.length > 0) {
        const picked = pool[Math.floor(Math.random() * pool.length)];
        navigate(getWorkDetailPath(picked));
      } else {
        navigate('/works');
      }
    } catch {
      navigate('/works');
    } finally {
      setPickingRandom(false);
    }
  };

  return (
    <div className="space-y-16 md:space-y-20">
      {/* 1. Split Editorial Hero Section */}
      <section style={homeBgStyle} className="bg-white/90 border-b border-slate-200">
        <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Hero Copy */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex items-center gap-3">
                {isSafeUrl(normalizeImageUrl(settings.logo_url)) && (
                  <img
                    src={normalizeImageUrl(settings.logo_url)}
                    alt={settings.school_name}
                    referrerPolicy="no-referrer"
                    className="h-14 w-auto object-contain mix-blend-multiply shrink-0"
                  />
                )}
                <div className="text-xs sm:text-sm font-medium text-slate-500">
                  <span>{settings.school_name}</span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>
                    {settings.hero_badge_text || 'المعرض الرقمي الدائم'} {settings.academic_year}
                  </span>
                </div>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold text-slate-900 leading-[1.22] text-balance">
                {settings.platform_title}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                {settings.platform_tagline}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/works')}
                  style={{ backgroundColor: accentColor }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-white text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.03] hover:shadow-md active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Search className="w-4 h-4" />
                  <span>{settings.hero_primary_btn_text || 'تصفح جميع الإنتاجات'}</span>
                </button>

                {showSecondaryBtn &&
                  (secondaryBtnTarget.startsWith('/') ? (
                    <button
                      type="button"
                      onClick={() => navigate(secondaryBtnTarget)}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white border border-slate-300 text-slate-800 text-sm font-medium transition-all duration-300 hover:bg-slate-50 hover:-translate-y-0.5 hover:scale-[1.03] hover:shadow-sm active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <FolderKanban className="w-4 h-4 text-[#1E40AF]" />
                      <span>{settings.hero_secondary_btn_text || 'المشاريع والابتكارات'}</span>
                    </button>
                  ) : isSafeUrl(secondaryBtnTarget) ? (
                    <a
                      href={secondaryBtnTarget}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white border border-slate-300 text-slate-800 text-sm font-medium transition-all duration-300 hover:bg-slate-50 hover:-translate-y-0.5 hover:scale-[1.03] hover:shadow-sm active:scale-95 whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="w-4 h-4 text-[#1E40AF]" />
                      <span>{settings.hero_secondary_btn_text || 'المشاريع والابتكارات'}</span>
                    </a>
                  ) : null)}

                {heroExtraButtons.map((btn) => {
                  if (btn.target_type === 'url') {
                    if (!isSafeUrl(btn.target_value)) return null;
                    return (
                      <a
                        key={btn.id}
                        href={btn.target_value}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-white border border-slate-300 text-slate-800 text-sm font-medium transition-all duration-300 hover:bg-slate-50 hover:-translate-y-0.5 hover:scale-[1.03] hover:shadow-sm active:scale-95 whitespace-nowrap shrink-0"
                      >
                        <ExternalLink className="w-4 h-4 text-[#1E40AF]" />
                        <span>{btn.label}</span>
                      </a>
                    );
                  }
                  const dest =
                    btn.target_type === 'category'
                      ? `/works?categoryId=${btn.target_value}`
                      : btn.target_value;
                  return (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => navigate(dest)}
                      className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-white border border-slate-300 text-slate-800 text-sm font-medium transition-all duration-300 hover:bg-slate-50 hover:-translate-y-0.5 hover:scale-[1.03] hover:shadow-sm active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ArrowLeft className="w-4 h-4 text-[#1E40AF]" />
                      <span>{btn.label}</span>
                    </button>
                  );
                })}

                {showRandomBtn && (
                  <button
                    type="button"
                    disabled={pickingRandom}
                    onClick={() => void handleRandomWorkClick()}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-sm font-medium transition-all duration-300 hover:bg-amber-100 hover:-translate-y-0.5 hover:scale-[1.03] hover:shadow-sm active:scale-95 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    <Shuffle className="w-4 h-4 text-amber-700" />
                    <span>{settings.hero_random_btn_text || 'إنتاج عشوائي'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Hero Cover Image / Multi-Image Carousel */}
            <div className="lg:col-span-6">
              <div
                onMouseEnter={() => setHeroHovered(true)}
                onMouseLeave={() => setHeroHovered(false)}
                className="group relative h-full min-h-[280px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-xs"
              >
                {heroImages.length > 0 ? (
                  <>
                    {heroImages.map((imgUrl, idx) => {
                      const isActive = idx === heroSlideIdx;
                      return (
                        <img
                          key={imgUrl}
                          src={imgUrl}
                          alt={`${settings.platform_title} (${idx + 1})`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedHeroUrls((prev) => ({ ...prev, [imgUrl]: true }))
                          }
                          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                            isActive ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none z-0'
                          } ${heroZoom && isActive ? 'animate-hero-zoom' : ''}`}
                        />
                      );
                    })}

                    {heroImages.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setHeroSlideIdx(
                              (prev) => (prev - 1 + heroImages.length) % heroImages.length
                            )
                          }
                          aria-label="الصورة السابقة"
                          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-slate-900/55 text-white hover:bg-slate-900/80 backdrop-blur-xs flex items-center justify-center transition-all opacity-85 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setHeroSlideIdx((prev) => (prev + 1) % heroImages.length)
                          }
                          aria-label="الصورة التالية"
                          className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-slate-900/55 text-white hover:bg-slate-900/80 backdrop-blur-xs flex items-center justify-center transition-all opacity-85 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>

                        <div className="absolute bottom-3 inset-x-0 z-20 flex items-center justify-center gap-2 px-4">
                          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/55 backdrop-blur-xs">
                            {heroImages.map((imgUrl, idx) => (
                              <button
                                key={imgUrl}
                                type="button"
                                onClick={() => setHeroSlideIdx(idx)}
                                aria-label={`الانتقال إلى الصورة ${idx + 1}`}
                                className={`h-2 rounded-full transition-all cursor-pointer ${
                                  idx === heroSlideIdx
                                    ? 'w-6 bg-white'
                                    : 'w-2 bg-white/55 hover:bg-white/85'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full min-h-[280px] lg:min-h-[380px] bg-gradient-to-br from-slate-100 to-slate-200 flex flex-col items-center justify-center p-8 text-slate-500">
                    <BookOpen className="w-12 h-12 text-[#1E40AF] mb-3" />
                    <span className="text-sm font-medium">{settings.platform_title}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* News Ticker Announcement Bar — HomePage Only, Below Hero Image */}
          {showAnnouncement && (
            <div
              role="region"
              aria-label="شريط الإعلانات والتنبيهات"
              style={{ backgroundColor: announcementColor }}
              className="mt-7 rounded-xl text-white shadow-sm overflow-hidden border border-black/10"
            >
              <div className="flex items-stretch">
                <div className="bg-black/20 px-3.5 sm:px-4 py-2.5 flex items-center gap-2 shrink-0 border-l border-white/15">
                  <Megaphone className="w-4 h-4 shrink-0" />
                  <span className="text-xs sm:text-sm font-bold whitespace-nowrap">
                    {announcementIsArabic ? 'إعلان هام' : 'Annonce'}
                  </span>
                </div>
                <div className="ticker-viewport flex-1 py-2.5 flex items-center min-w-0">
                  <div
                    dir={announcementIsArabic ? 'rtl' : 'ltr'}
                    style={{ '--ticker-duration': `${tickerDurationSec}s` } as React.CSSProperties}
                    className={`ticker-track text-xs sm:text-sm font-medium px-4 inline-flex items-center gap-6 ${
                      announcementIsArabic ? 'animate-ticker-ltr' : 'animate-ticker-rtl'
                    }`}
                  >
                    {announcementMessages.map((msg, idx) => (
                      <React.Fragment key={`${idx}-${msg.slice(0, 12)}`}>
                        {idx > 0 && (
                          <span className="opacity-65 text-xs select-none" aria-hidden="true">
                            ✦
                          </span>
                        )}
                        <span className="whitespace-nowrap">{msg}</span>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Pinned Radio Bar Below HomePage Announcement Banner */}
          {isSettingEnabled(ctxSettings.radio_enabled) &&
            ctxSettings.radio_pinned_below_announcement === '1' && (
              <FloatingRadioPlayer variant="pinned" />
            )}

          {/* 4-Column Real Institutional Statistics Row */}
          {isSettingEnabled(settings.show_stats_bar) && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-10 pt-8 border-t border-slate-200 animate-fade-up">
              <div className="space-y-1">
                <div className="text-xs text-slate-500">إنتاجات منشورة</div>
                <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {totalPublishedCount}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-slate-500">تصنيفات الإبداع</div>
                <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {mainCategories.length}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-slate-500">زيارات المنصة</div>
                <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {siteStats.total_site_visits}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-slate-500">مشاهدات الإنتاجات</div>
                <div
                  style={{ color: accentColor }}
                  className="font-display text-2xl font-bold tabular-nums"
                >
                  {siteStats.total_work_views}
                </div>
              </div>
            </div>
          )}
          {parsedPromoVideo && promoVideoPlacement === 'above_hero_media' && (
            <div className="mt-8">
              <div
                style={cardBgStyle}
                className={`bg-white/95 border border-slate-200 ${radiusClass} p-4 sm:p-6 shadow-xs space-y-3`}
              >
                <div className="flex items-center gap-2.5">
                  <Play className="w-4 h-4 text-[#1E40AF] shrink-0" />
                  <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                    {promoVideoTitle}
                  </h2>
                </div>
                {promoVideoSubtitle && (
                  <p className="text-xs text-slate-600">{promoVideoSubtitle}</p>
                )}
                <div className="max-w-4xl mx-auto">
                  <MediaPlayer
                    title={promoVideoTitle}
                    contentType="video"
                    sourceMethod={parsedPromoVideo.sourceMethod}
                    embedUrl={parsedPromoVideo.embedUrl}
                    originalUrl={parsedPromoVideo.url}
                    compact
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {parsedPromoVideo && promoVideoPlacement === 'below_hero' && renderPromoVideoBlock()}

      {/* Top Optional Upcoming Events Countdown & Honor Roll */}
      {showEventsTop && (
        <section className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 animate-fade-up">
          <EventsCountdownSection
            title={eventsTitle}
            events={eventsCalendarItems}
            styleMode={eventsStyle}
            fontSize={eventsFontSize}
            cardTheme={eventsCardTheme}
            cardRadius={eventsCardRadius}
            cardShadow={eventsCardShadow}
            showStandaloneLink
          />
        </section>
      )}

      {showHonorTop && (
        <section className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 animate-fade-up">
          <HonorRollSection
            title={honorTitle}
            entries={honorEntries}
            styleMode={honorStyle}
            showStats={honorShowStats}
            showAllLink
          />
        </section>
      )}

      {competitionsEnabledOnHome &&
        (competitionsPlacement === 'home_top' || competitionsPlacement === 'both') && (
          <section className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 animate-fade-up">
            <CompetitionsSection
              title={settings.competitions_title || 'المسابقات التفاعلية والتصويت الطلابي'}
              styleMode={(settings.competitions_style as CompetitionsStyle) || 'podium'}
              allowVoting={settings.competitions_allow_voting !== '0'}
              showResults={settings.competitions_show_results !== '0'}
              showCountdown={settings.competitions_show_countdown !== '0'}
            />
          </section>
        )}

      {seriesEnabledOnHome &&
        (seriesPlacement === 'home_top' || seriesPlacement === 'both') &&
        seriesEntries.length > 0 && (
          <section className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 animate-fade-up">
            <SeriesSection
              title={settings.series_title || 'السلاسل وقوائم التشغيل التعليمية'}
              items={seriesEntries}
              styleMode={(settings.series_style as SeriesStyle) || 'cards'}
              showCount={settings.series_show_count !== '0'}
              showDescription={settings.series_show_description !== '0'}
              showStandaloneLink
            />
          </section>
        )}

      {clubsEnabledOnHome &&
        (clubsPlacement === 'home_top' || clubsPlacement === 'both') &&
        clubsEntries.length > 0 && (
          <section className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 animate-fade-up">
            <ClubsSection
              title={settings.clubs_title || 'الأندية التربوية والمواهب المدرسية'}
              clubs={clubsEntries}
              styleMode={(settings.clubs_style as ClubsStyle) || 'cards'}
              showSupervisor={settings.clubs_show_supervisor !== '0'}
              showMembers={settings.clubs_show_members !== '0'}
              showGoals={settings.clubs_show_goals !== '0'}
              showWorksCount={settings.clubs_show_works_count !== '0'}
              showStandaloneLink
            />
          </section>
        )}

      {/* 2. Categories Directory */}
      {isSettingEnabled(settings.show_categories_section) && (
        <section className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 animate-fade-up">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <div className="text-xs font-medium text-[#1E40AF] mb-1">التصنيفات التربوية</div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                {settings.categories_section_title || 'استكشف الإنتاجات حسب المجال'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/works')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E40AF] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>عرض كل الأرشيف</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {mainCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate(`/works?categoryId=${cat.id}`)}
                style={cardBgStyle}
                className={`text-right bg-white border border-slate-200 ${radiusClass} p-5 hover:border-[#1E40AF]/50 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-md active:scale-[0.98] transition-all duration-300 cursor-pointer group`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Layers className="w-5 h-5 text-[#1E40AF] transition-transform duration-300 group-hover:scale-110" />
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {cat.item_count || 0} عمل
                  </span>
                </div>
                <h3 className="font-semibold text-sm sm:text-base text-slate-900 group-hover:text-[#1E40AF] transition-colors">
                  {cat.name}
                </h3>
                {cat.description && (
                  <p className="mt-1.5 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                )}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 3. Latest Published Works */}
      {isSettingEnabled(settings.show_latest_section) && (
        <section className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <div className="text-xs font-medium text-[#1E40AF] mb-1">مضاف حديثاً</div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                {settings.latest_section_title || 'أحدث الإنتاجات المنشورة'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/works?sort=newest')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E40AF] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>المزيد</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

          {loading && !sections ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (
            <div className={`grid grid-cols-1 sm:grid-cols-2 ${cardsGridClass} gap-6`}>
              {(sections?.latest || []).slice(0, sectionLimit).map((item) => (
                <WorkCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* 4. Featured Projects & Most Viewed */}
      {((isSettingEnabled(settings.show_featured_section) &&
        sections?.featured &&
        sections.featured.length > 0) ||
        (isSettingEnabled(settings.show_most_viewed_section) &&
          sections?.mostViewed &&
          sections.mostViewed.length > 0)) && (
        <section className="bg-white border-y border-slate-200 py-14">
          <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
            {isSettingEnabled(settings.show_featured_section) &&
              sections?.featured &&
              sections.featured.length > 0 && (
                <div>
                  <div className="flex items-end justify-between gap-4 mb-6">
                    <div className="flex items-center gap-2.5">
                      <Award className="w-5 h-5 text-[#D97706]" />
                      <h2 className="font-display text-2xl font-bold text-slate-900">
                        {settings.featured_section_title || 'المشاريع المدرسية المتميزة'}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/projects')}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E40AF] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>ركن المشاريع</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  </div>
                  <div className={`grid grid-cols-1 sm:grid-cols-2 ${cardsGridClass} gap-6`}>
                    {sections.featured.slice(0, sectionLimit).map((item) => (
                      <WorkCard key={item.id} item={item} />
                    ))}
                  </div>
                </div>
              )}

            {isSettingEnabled(settings.show_most_viewed_section) &&
              sections?.mostViewed &&
              sections.mostViewed.length > 0 && (
                <div>
                  <div className="flex items-end justify-between gap-4 mb-6">
                    <div>
                      <div className="text-xs font-medium text-[#1E40AF] mb-1">الأكثر تفاعلاً</div>
                      <h2 className="font-display text-2xl font-bold text-slate-900">
                        {settings.most_viewed_section_title || 'الإنتاجات الأكثر مشاهدة'}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/works?sort=views')}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E40AF] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>الترتيب حسب المشاهدات</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  </div>
                  <div className={`grid grid-cols-1 sm:grid-cols-2 ${cardsGridClass} gap-6`}>
                    {sections.mostViewed.slice(0, sectionLimit).map((item) => (
                      <WorkCard key={item.id} item={item} />
                    ))}
                  </div>
                </div>
              )}
          </div>
        </section>
      )}

      {/* 5. School Radio Corner (Inline Audio Playback) */}
      {isSettingEnabled(settings.show_radio_corner) &&
        sections?.radioCorner &&
        sections.radioCorner.length > 0 && (
          <section className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div className="flex items-center gap-2.5">
                <Headphones className="w-5 h-5 text-[#1E40AF]" />
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  {settings.radio_corner_title || 'ركن الإذاعة المدرسية والبودكاست'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/audio')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E40AF] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>كل التسجيلات الصوتية</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {sections.radioCorner.slice(0, sectionLimit).map((audio) => (
                <div key={audio.id} className="space-y-2">
                  {audio.source_method === 'direct' ||
                  (audio.embed_url || '').includes('drive.google.com') ? (
                    <AudioRadioPlayer
                      src={audio.embed_url}
                      introSrc={audio.intro_audio_url}
                      title={audio.title}
                      thumbnailUrl={audio.thumbnail_url}
                      compact
                    />
                  ) : (
                    <WorkCard item={audio} />
                  )}
                  <div className="flex items-center justify-between px-1 text-xs text-slate-500">
                    <span>
                      {showStudentName
                        ? audio.student_name || 'فريق الإذاعة المدرسية'
                        : 'إنتاج إذاعي مدرسي'}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate(getWorkDetailPath(audio))}
                      className="text-[#1E40AF] hover:underline cursor-pointer"
                    >
                      عرض التفاصيل الكاملة
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

      {/* 6. Art Gallery & Videos & Projects Corners */}
      <section className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {isSettingEnabled(settings.show_art_corner) &&
          sections?.artCorner &&
          sections.artCorner.length > 0 && (
            <div>
              <div className="flex items-end justify-between gap-4 mb-6">
                <div className="flex items-center gap-2.5">
                  <ImageIcon className="w-5 h-5 text-[#1E40AF]" />
                  <h2 className="font-display text-2xl font-bold text-slate-900">
                    {settings.art_corner_title || 'معرض الصور والإبداعات الفنية'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/gallery')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E40AF] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>دخول المعرض الفني</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
              <div className={`grid grid-cols-1 sm:grid-cols-2 ${cardsGridClass} gap-6`}>
                {sections.artCorner.slice(0, sectionLimit).map((item) => (
                  <WorkCard key={item.id} item={item} />
                ))}
              </div>
            </div>
          )}

        {isSettingEnabled(settings.show_video_corner) &&
          sections?.videoCorner &&
          sections.videoCorner.length > 0 && (
            <div>
              <div className="flex items-end justify-between gap-4 mb-6">
                <div className="flex items-center gap-2.5">
                  <Play className="w-5 h-5 text-[#1E40AF]" />
                  <h2 className="font-display text-2xl font-bold text-slate-900">
                    {settings.video_corner_title || 'ركن الفيديوهات التعليمية والإبداعية'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/videos')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E40AF] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>كل الفيديوهات</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
              <div className={`grid grid-cols-1 sm:grid-cols-2 ${cardsGridClass} gap-6`}>
                {sections.videoCorner.slice(0, sectionLimit).map((item) => (
                  <WorkCard key={item.id} item={item} />
                ))}
              </div>
            </div>
          )}

        {isSettingEnabled(settings.show_project_corner) &&
          sections?.projectCorner &&
          sections.projectCorner.length > 0 && (
            <div>
              <div className="flex items-end justify-between gap-4 mb-6">
                <div className="flex items-center gap-2.5">
                  <FolderKanban className="w-5 h-5 text-[#1E40AF]" />
                  <h2 className="font-display text-2xl font-bold text-slate-900">
                    {settings.project_corner_title || 'ركن المشاريع والبحوث والمجلة الرقمية'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/projects')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E40AF] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>استكشاف المشاريع</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
              <div className={`grid grid-cols-1 sm:grid-cols-2 ${cardsGridClass} gap-6`}>
                {sections.projectCorner.slice(0, sectionLimit).map((item) => (
                  <WorkCard key={item.id} item={item} />
                ))}
              </div>
            </div>
          )}
      </section>

      {/* Bottom Optional Events & Honor Roll */}
      {showHonorBottom && (
        <section className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 pb-4 animate-fade-up">
          <HonorRollSection
            title={honorTitle}
            entries={honorEntries}
            styleMode={honorStyle}
            showStats={honorShowStats}
            showAllLink
          />
        </section>
      )}

      {showEventsBottom && (
        <section className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 pb-6 animate-fade-up">
          <EventsCountdownSection
            title={eventsTitle}
            events={eventsCalendarItems}
            styleMode={eventsStyle}
            fontSize={eventsFontSize}
            cardTheme={eventsCardTheme}
            cardRadius={eventsCardRadius}
            cardShadow={eventsCardShadow}
            showStandaloneLink
          />
        </section>
      )}

      {seriesEnabledOnHome &&
        (seriesPlacement === 'home_bottom' || seriesPlacement === 'both') &&
        seriesEntries.length > 0 && (
          <section className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 pb-4 animate-fade-up">
            <SeriesSection
              title={settings.series_title || 'السلاسل وقوائم التشغيل التعليمية'}
              items={seriesEntries}
              styleMode={(settings.series_style as SeriesStyle) || 'cards'}
              showCount={settings.series_show_count !== '0'}
              showDescription={settings.series_show_description !== '0'}
              showStandaloneLink
            />
          </section>
        )}

      {clubsEnabledOnHome &&
        (clubsPlacement === 'home_bottom' || clubsPlacement === 'both') &&
        clubsEntries.length > 0 && (
          <section className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 pb-4 animate-fade-up">
            <ClubsSection
              title={settings.clubs_title || 'الأندية التربوية والمواهب المدرسية'}
              clubs={clubsEntries}
              styleMode={(settings.clubs_style as ClubsStyle) || 'cards'}
              showSupervisor={settings.clubs_show_supervisor !== '0'}
              showMembers={settings.clubs_show_members !== '0'}
              showGoals={settings.clubs_show_goals !== '0'}
              showWorksCount={settings.clubs_show_works_count !== '0'}
              showStandaloneLink
            />
          </section>
        )}

      {competitionsEnabledOnHome &&
        (competitionsPlacement === 'home_bottom' || competitionsPlacement === 'both') && (
          <section className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 pb-6 animate-fade-up">
            <CompetitionsSection
              title={settings.competitions_title || 'المسابقات التفاعلية والتصويت الطلابي'}
              styleMode={(settings.competitions_style as CompetitionsStyle) || 'podium'}
              allowVoting={settings.competitions_allow_voting !== '0'}
              showResults={settings.competitions_show_results !== '0'}
              showCountdown={settings.competitions_show_countdown !== '0'}
            />
          </section>
        )}

      {parsedPromoVideo && promoVideoPlacement === 'home_bottom' && (
        <div className="pb-6">{renderPromoVideoBlock()}</div>
      )}
    </div>
  );
}
