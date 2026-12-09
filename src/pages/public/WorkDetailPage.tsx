import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  Heart,
  ListVideo,
  Share2,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { MediaPlayer } from '../../components/MediaPlayer.tsx';
import { WorkCard } from '../../components/WorkCard.tsx';
import { WorkCommentsSection } from '../../components/WorkCommentsSection.tsx';
import {
  CONTENT_TYPE_LABELS,
  formatArabicDate,
  getWorkDetailPath,
  isSafeUrl,
  normalizeImageUrl,
  parseWorkDetailRoute,
} from '../../lib/mediaUtils.ts';
import { getCornerTargetForCategory } from '../../lib/categoryMapping.ts';
import { hasLikedWork, markWorkLiked, unmarkWorkLiked } from '../../lib/likesClient.ts';
import { isSettingEnabled, parseClubsListJson } from '../../lib/settingsDefaults.ts';
import { resolveOgMetadataForRoute } from '../../lib/ogMeta.ts';
import { resolveBackgroundStyle, resolveCardRadiusClass } from '../../lib/themePresets.ts';
import type {
  CommentsPlacement,
  CommentsStyle,
  ContentType,
  SchoolClubItem,
  WorkCommentItem,
  WorkItem,
  WorkSeriesItem,
} from '../../types.ts';

export function WorkDetailPage({
  workId,
  workType,
  workSlugPath,
}: {
  workId?: number;
  workType?: ContentType;
  workSlugPath?: string;
}) {
  const { navigate, lastPublicRoute, settings, categories } = useApp();
  const [item, setItem] = useState<WorkItem | null>(null);
  const [related, setRelated] = useState<WorkItem[]>([]);
  const [comments, setComments] = useState<WorkCommentItem[]>([]);
  const [seriesInfo, setSeriesInfo] = useState<WorkSeriesItem | null>(null);
  const [seriesWorks, setSeriesWorks] = useState<WorkItem[]>([]);
  const [matchingClubs, setMatchingClubs] = useState<SchoolClubItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [liked, setLiked] = useState(() => (workId ? hasLikedWork(workId) : false));
  const [liking, setLiking] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const countedWorkIdRef = useRef<number | null>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [item?.id, item?.student_avatar_url]);

  useEffect(() => {
    if (item?.id) {
      setLiked(hasLikedWork(item.id));
    } else if (workId) {
      setLiked(hasLikedWork(workId));
    } else {
      setLiked(false);
    }
  }, [item?.id, workId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = new URLSearchParams();
    if (workId) params.set('id', String(workId));
    if (workType) params.set('type', workType);
    if (workSlugPath) params.set('path', workSlugPath);

    fetch(`/api/public/works/resolve?${params.toString()}`, { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error || 'الإنتاج المطلوب غير متاح.');
        }
        return res.json() as Promise<{
          item: WorkItem;
          related: WorkItem[];
          comments?: WorkCommentItem[];
          seriesInfo?: WorkSeriesItem | null;
          seriesWorks?: WorkItem[];
          matchingClubs?: SchoolClubItem[];
        }>;
      })
      .then((data) => {
        if (!active) return;
        setItem(data.item);
        setLiked(hasLikedWork(data.item.id));
        setRelated(data.related || []);
        setComments(Array.isArray(data.comments) ? data.comments : []);
        setSeriesInfo(data.seriesInfo || null);
        setSeriesWorks(Array.isArray(data.seriesWorks) ? data.seriesWorks : []);
        setMatchingClubs(Array.isArray(data.matchingClubs) ? data.matchingClubs : []);

        if (countedWorkIdRef.current !== data.item.id) {
          countedWorkIdRef.current = data.item.id;
          fetch(`/api/public/works/${data.item.id}/view`, { method: 'POST' })
            .then((r) => (r.ok ? r.json() : null))
            .then((vData: { ok?: boolean; views_count?: number } | null) => {
              if (active && vData && typeof vData.views_count === 'number') {
                setItem((prev) =>
                  prev ? { ...prev, views_count: vData.views_count as number } : prev
                );
              }
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'تعذر تحميل الإنتاج.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [workId, workType, workSlugPath]);

  useEffect(() => {
    if (!item || typeof document === 'undefined') return;
    const origin = window.location.origin;
    const currentPath = getWorkDetailPath(item);
    const meta = resolveOgMetadataForRoute({
      pathname: currentPath,
      origin,
      settings,
      work: item,
    });
    const prevTitle = document.title;
    document.title = meta.title;

    const upsertMeta = (attr: 'name' | 'property', key: string, value: string) => {
      let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', value);
    };

    upsertMeta('name', 'description', meta.description);
    upsertMeta('property', 'og:type', meta.type);
    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('property', 'og:url', meta.url);
    if (meta.image) upsertMeta('property', 'og:image', meta.image);
    upsertMeta('name', 'twitter:card', meta.image ? 'summary_large_image' : 'summary');
    upsertMeta('name', 'twitter:title', meta.title);
    upsertMeta('name', 'twitter:description', meta.description);
    if (meta.image) upsertMeta('name', 'twitter:image', meta.image);

    return () => {
      document.title = prevTitle;
    };
  }, [item, settings]);

  const backTarget = useMemo(() => {
    if (lastPublicRoute && !parseWorkDetailRoute(lastPublicRoute).isWorkRoute) {
      if (lastPublicRoute === '/' || lastPublicRoute.startsWith('/?')) {
        return { path: lastPublicRoute, label: 'العودة إلى الرئيسية' };
      }
      if (lastPublicRoute.startsWith('/audio')) {
        return { path: lastPublicRoute, label: 'العودة إلى الإذاعة المدرسية' };
      }
      if (lastPublicRoute.startsWith('/videos')) {
        return { path: lastPublicRoute, label: 'العودة إلى الفيديوهات' };
      }
      if (lastPublicRoute.startsWith('/innovations')) {
        return { path: lastPublicRoute, label: 'العودة إلى الابتكارات' };
      }
      if (lastPublicRoute.startsWith('/projects')) {
        return { path: lastPublicRoute, label: 'العودة إلى المشاريع' };
      }
      if (lastPublicRoute.startsWith('/activities')) {
        return { path: lastPublicRoute, label: 'العودة إلى الأنشطة' };
      }
      if (lastPublicRoute.startsWith('/creations')) {
        return { path: lastPublicRoute, label: 'العودة إلى إبداعات التلاميذ' };
      }
      if (lastPublicRoute.startsWith('/presentations')) {
        return { path: lastPublicRoute, label: 'العودة إلى العروض والبحوث' };
      }
      if (lastPublicRoute.startsWith('/competition')) {
        return { path: lastPublicRoute, label: 'العودة إلى المسابقات والتحديات' };
      }
      if (lastPublicRoute.startsWith('/series')) {
        return { path: lastPublicRoute, label: 'العودة إلى السلاسل التعليمية' };
      }
      if (lastPublicRoute.startsWith('/clubs')) {
        return { path: lastPublicRoute, label: 'العودة إلى الأندية المدرسية' };
      }
      if (lastPublicRoute.startsWith('/student')) {
        return { path: lastPublicRoute, label: 'العودة إلى ملف التلميذ المبدع' };
      }
      if (lastPublicRoute.startsWith('/events')) {
        return { path: lastPublicRoute, label: 'العودة إلى تقويم الأنشطة' };
      }
      if (lastPublicRoute.startsWith('/about')) {
        return { path: lastPublicRoute, label: 'العودة إلى صفحة المدرسة' };
      }
      if (lastPublicRoute.startsWith('/designs')) {
        return { path: lastPublicRoute, label: 'العودة إلى تصاميم وإبداعات' };
      }
      if (lastPublicRoute.startsWith('/gallery')) {
        return { path: lastPublicRoute, label: 'العودة إلى المعرض الفني' };
      }
      if (lastPublicRoute.startsWith('/works')) {
        return { path: lastPublicRoute, label: 'العودة إلى الإنتاجات' };
      }
      return { path: lastPublicRoute, label: 'العودة إلى الصفحة السابقة' };
    }
    if (item) {
      return getCornerTargetForCategory(item.category_id, categories, item.category_name);
    }
    return { path: '/works', label: 'العودة إلى المعرض' };
  }, [lastPublicRoute, item, categories]);

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleToggleCheer = async () => {
    if (!item || liking) return;
    const wasLiked = liked;
    const prevCount = item.likes_count || 0;
    const nextLiked = !wasLiked;
    const optimisticCount = nextLiked ? prevCount + 1 : Math.max(0, prevCount - 1);

    setLiking(true);
    setLiked(nextLiked);
    if (nextLiked) {
      markWorkLiked(item.id);
    } else {
      unmarkWorkLiked(item.id);
    }
    setItem((prev) => (prev ? { ...prev, likes_count: optimisticCount } : prev));

    try {
      const endpoint = nextLiked
        ? `/api/public/works/${item.id}/like`
        : `/api/public/works/${item.id}/unlike`;
      const resp = await fetch(endpoint, { method: 'POST' });
      const data = (await resp.json().catch(() => ({}))) as { likes_count?: number };
      if (resp.ok && typeof data.likes_count === 'number') {
        setItem((prev) => (prev ? { ...prev, likes_count: data.likes_count as number } : prev));
      } else if (!resp.ok) {
        setLiked(wasLiked);
        if (wasLiked) markWorkLiked(item.id);
        else unmarkWorkLiked(item.id);
        setItem((prev) => (prev ? { ...prev, likes_count: prevCount } : prev));
      }
    } catch {
      setLiked(wasLiked);
      if (wasLiked) markWorkLiked(item.id);
      else unmarkWorkLiked(item.id);
      setItem((prev) => (prev ? { ...prev, likes_count: prevCount } : prev));
    } finally {
      setLiking(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-8 w-40 bg-slate-200 rounded animate-pulse" />
        <div className="h-[420px] bg-white border border-slate-200 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-10 space-y-4">
          <h1 className="font-display text-xl font-bold text-slate-900">
            {error || 'الإنتاج غير موجود'}
          </h1>
          <p className="text-sm text-slate-600">
            قد يكون هذا المحتوى غير منشور أو تم نقله من المعرض.
          </p>
          <button
            type="button"
            onClick={() => navigate(backTarget.path, { restoreScroll: true })}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1E40AF] text-white text-sm font-medium hover:bg-[#1E3A8A] cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>{backTarget.label}</span>
          </button>
        </div>
      </div>
    );
  }

  const keywordsList = item.keywords
    ? item.keywords
        .split(/[،,]/)
        .map((k) => k.trim())
        .filter(Boolean)
    : [];

  const categoryCorner = getCornerTargetForCategory(
    item.category_id,
    categories,
    item.category_name
  );
  const extraCategoriesList = (item.extra_category_ids || [])
    .map((id) => categories.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const showViews = isSettingEnabled(settings.show_view_counts);
  const showShare = isSettingEnabled(settings.show_share_button);
  const showStudentName = settings.privacy_show_student_name !== '0';
  const showGradeSection = settings.privacy_show_grade_section !== '0';
  const allowStudentProfile =
    settings.honor_roll_enabled !== '0' &&
    settings.honor_roll_clickable_names !== '0' &&
    showStudentName;
  const cardBgStyle = resolveBackgroundStyle(settings.bg_cards, { isCard: true });
  const radiusClass = resolveCardRadiusClass(settings.card_radius);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
      {/* Top Distraction-Free Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate(backTarget.path, { restoreScroll: true })}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>{backTarget.label}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleToggleCheer}
            disabled={liking}
            aria-pressed={liked}
            aria-label={liked ? 'إلغاء التشجيع' : 'تشجيع صاحب الإنتاج'}
            title={liked ? 'انقر مرة أخرى لإلغاء التشجيع' : 'تشجيع صاحب الإنتاج'}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-sm font-semibold transition-all cursor-pointer ${
              liked
                ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700'
            }`}
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-rose-500 text-rose-500' : ''}`} />
            <span className="font-mono tabular-nums px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-xs">
              {item.likes_count || 0}
            </span>
          </button>

          {showShare && (
            <>
              <button
                type="button"
                onClick={handleCopyShare}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
                <span>{copied ? 'تم نسخ رابط المشاركة' : 'مشاركة رابط الإنتاج'}</span>
              </button>

              {isSettingEnabled(settings.whatsapp_preview_enabled) && (
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `${item.title}${showStudentName && item.student_name ? ` — ${item.student_name}` : ''}\n${
                      typeof window !== 'undefined' ? window.location.href : getWorkDetailPath(item)
                    }`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  <span>مشاركة عبر واتساب</span>
                </a>
              )}
            </>
          )}
        </div>
      </div>

      {/* Editorial Production Header */}
      <article className="space-y-8">
        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-500">
            <a
              href={`/works?categoryId=${item.category_id}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/works?categoryId=${item.category_id}`);
              }}
              className="font-medium text-[#1E40AF] hover:underline underline-offset-4 cursor-pointer"
            >
              {item.category_name || CONTENT_TYPE_LABELS[item.content_type]}
            </a>
            {item.subcategory_name && item.subcategory_id && (
              <>
                <span aria-hidden="true">/</span>
                <a
                  href={`/works?categoryId=${item.subcategory_id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/works?categoryId=${item.subcategory_id}`);
                  }}
                  className="font-medium text-slate-700 hover:text-[#1E40AF] hover:underline underline-offset-4 cursor-pointer"
                >
                  {item.subcategory_name}
                </a>
              </>
            )}
            <span aria-hidden="true">·</span>
            <a
              href={`/works?contentType=${item.content_type}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/works?contentType=${item.content_type}`);
              }}
              className="hover:text-[#1E40AF] hover:underline underline-offset-4 cursor-pointer"
            >
              {CONTENT_TYPE_LABELS[item.content_type]}
            </a>
            {showViews && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Eye className="w-3.5 h-3.5" />
                  {item.views_count} مشاهدة
                </span>
              </>
            )}
          </div>

          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 leading-tight text-balance">
            {item.title}
          </h1>
        </header>

        {/* Built-in Platform Player / Viewer */}
        <MediaPlayer
          title={item.title}
          primaryMediaTitle={item.primary_media_title}
          contentType={item.content_type}
          sourceMethod={item.source_method}
          embedUrl={item.embed_url}
          originalUrl={item.original_url}
          introAudioUrl={item.intro_audio_url}
          thumbnailUrl={item.thumbnail_url}
          galleryUrls={item.gallery_urls}
          extraMedia={item.extra_media}
        />

        {/* Series / Playlist Episode Navigation Bar */}
        {seriesInfo && seriesWorks.length > 0 && (() => {
          const currentEpIdx = seriesWorks.findIndex((w) => w.id === item.id);
          const prevEp = currentEpIdx > 0 ? seriesWorks[currentEpIdx - 1] : null;
          const nextEp =
            currentEpIdx >= 0 && currentEpIdx < seriesWorks.length - 1
              ? seriesWorks[currentEpIdx + 1]
              : null;

          return (
            <div
              style={cardBgStyle}
              className={`bg-white border border-blue-200 ${radiusClass} p-5 space-y-4 shadow-xs`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    style={{ backgroundColor: seriesInfo.accent_color || '#1E40AF' }}
                    className="w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0"
                  >
                    <ListVideo className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-[#1E40AF]">
                      ضمن سلسلة: {seriesInfo.title}
                    </div>
                    <div className="text-xs text-slate-600 tabular-nums">
                      الحلقة {currentEpIdx >= 0 ? currentEpIdx + 1 : 1} من {seriesWorks.length}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!prevEp}
                    onClick={() => prevEp && navigate(getWorkDetailPath(prevEp))}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-default"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>الحلقة السابقة</span>
                  </button>
                  <button
                    type="button"
                    disabled={!nextEp}
                    onClick={() => nextEp && navigate(getWorkDetailPath(nextEp))}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1E40AF] text-white text-xs font-bold hover:bg-[#1E3A8A] disabled:opacity-40 cursor-pointer disabled:cursor-default"
                  >
                    <span>الحلقة التالية</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/series?id=${encodeURIComponent(seriesInfo.id)}`)}
                    className="px-3 py-2 rounded-xl border border-blue-200 text-xs font-semibold text-[#1E40AF] hover:bg-blue-50 cursor-pointer"
                  >
                    صفحة السلسلة
                  </button>
                </div>
              </div>

              {seriesWorks.length > 1 && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  {seriesWorks.map((ep, idx) => {
                    const isCurrent = ep.id === item.id;
                    return (
                      <button
                        key={ep.id}
                        type="button"
                        onClick={() => !isCurrent && navigate(getWorkDetailPath(ep))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[#1E40AF] text-white font-bold'
                            : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-[#1E40AF]'
                        }`}
                      >
                        {ep.series_order || idx + 1}. {ep.title}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* Optional Encouraging Comments directly below player */}
        {isSettingEnabled(settings.comments_enabled) &&
          (settings.comments_placement as CommentsPlacement) === 'below_player' && (
            <WorkCommentsSection
              workId={item.id}
              title={settings.comments_title || 'عبارات التشجيع والرسائل التربوية'}
              styleMode={(settings.comments_style as CommentsStyle) || 'cards'}
              showRole={settings.comments_show_role !== '0'}
              comments={comments}
              cardBgStyle={cardBgStyle}
              radiusClass={radiusClass}
            />
          )}

        {/* Description & Structured Accession Metadata */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
          <div
            style={cardBgStyle}
            className={`lg:col-span-7 bg-white border border-slate-200 ${radiusClass} p-6 space-y-4`}
          >
            <h2 className="font-display text-lg font-semibold text-slate-900">
              نبذة عن الإنتاج
            </h2>
            <p className="text-sm sm:text-base text-slate-700 leading-loose whitespace-pre-line">
              {item.description || 'إنتاج تربوي منشور ضمن أرشيف إبداعات التلاميذ في مدرسة الحسن الداخل.'}
            </p>

            {keywordsList.length > 0 && (
              <div className="pt-4 border-t border-slate-100 text-xs text-slate-500">
                <span className="font-medium text-slate-700 ml-2">الكلمات المفتاحية:</span>
                <span>{keywordsList.join(' · ')}</span>
              </div>
            )}
          </div>

          <div
            style={cardBgStyle}
            className={`lg:col-span-5 bg-white border border-slate-200 ${radiusClass} p-6`}
          >
            <h2 className="font-display text-lg font-semibold text-slate-900 mb-4">
              بطاقة التوثيق
            </h2>
            {showStudentName && (() => {
              const authorLabel = (item.student_name || '').trim() || 'إنتاج مدرسي';
              const normalizedAvatar = item.student_avatar_url
                ? normalizeImageUrl(item.student_avatar_url)
                : '';
              const hasAvatarImage =
                Boolean(normalizedAvatar && isSafeUrl(normalizedAvatar)) && !avatarFailed;

              const studentProfileUrl = `/student?name=${encodeURIComponent(authorLabel)}&workId=${item.id}`;
              const avatarBox = (
                <div
                  className={`w-20 h-20 rounded-2xl overflow-hidden shrink-0 flex items-center justify-center border-2 shadow-xs ${
                    hasAvatarImage
                      ? 'border-blue-100 bg-white'
                      : 'border-blue-200 bg-gradient-to-br from-blue-50 via-indigo-50 to-amber-50 p-2 text-center'
                  }`}
                >
                  {hasAvatarImage ? (
                    <img
                      src={normalizedAvatar}
                      alt={authorLabel}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[11px] font-bold leading-snug text-[#1E40AF] line-clamp-3 break-words">
                      {authorLabel}
                    </span>
                  )}
                </div>
              );

              return (
                <div className="mb-4 flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                  {allowStudentProfile && item.student_name ? (
                    <a
                      href={studentProfileUrl}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(studentProfileUrl);
                      }}
                      className="shrink-0 hover:opacity-90 transition-opacity cursor-pointer"
                      title={`عرض ملف ${authorLabel}`}
                    >
                      {avatarBox}
                    </a>
                  ) : (
                    avatarBox
                  )}

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-[11px] font-medium text-slate-500">صاحب الموضوع</div>
                    <div className="text-sm sm:text-base font-bold text-slate-900 truncate">
                      {allowStudentProfile && item.student_name ? (
                        <a
                          href={studentProfileUrl}
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(studentProfileUrl);
                          }}
                          className="text-[#1E40AF] hover:underline"
                        >
                          {authorLabel}
                        </a>
                      ) : (
                        authorLabel
                      )}
                    </div>
                    {showGradeSection && (item.grade_level || item.class_section) && (
                      <div className="text-xs text-slate-500 truncate">
                        {[item.grade_level, item.class_section].filter(Boolean).join(' · ')}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
            <dl className="divide-y divide-slate-100 text-sm">
              {showStudentName && item.student_name && (
                <div className="py-3 flex items-start justify-between gap-4">
                  <dt className="text-slate-500 shrink-0">صاحب الإنتاج</dt>
                  <dd className="font-medium text-slate-900 text-left">
                    {allowStudentProfile ? (
                      <a
                        href={`/student?name=${encodeURIComponent(item.student_name)}&workId=${item.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/student?name=${encodeURIComponent(item.student_name)}&workId=${item.id}`);
                        }}
                        className="text-[#1E40AF] hover:underline font-semibold"
                      >
                        {item.student_name}
                      </a>
                    ) : (
                      item.student_name
                    )}
                  </dd>
                </div>
              )}
              {showGradeSection && item.grade_level && (
                <div className="py-3 flex items-start justify-between gap-4">
                  <dt className="text-slate-500 shrink-0">المستوى الدراسي</dt>
                  <dd className="font-medium text-slate-900 text-left">{item.grade_level}</dd>
                </div>
              )}
              {showGradeSection && item.class_section && (
                <div className="py-3 flex items-start justify-between gap-4">
                  <dt className="text-slate-500 shrink-0">القسم الدراسي</dt>
                  <dd className="font-medium text-slate-900 text-left">{item.class_section}</dd>
                </div>
              )}
              {item.club_id && (() => {
                const matched =
                  matchingClubs.find((c) => c.id === item.club_id) ||
                  parseClubsListJson(settings.clubs_list_json).find((c) => c.id === item.club_id);
                if (!matched) return null;
                return (
                  <div className="py-3 flex items-start justify-between gap-4">
                    <dt className="text-slate-500 shrink-0">النادي المدرسي</dt>
                    <dd className="font-medium text-slate-900 text-left">
                      <button
                        type="button"
                        onClick={() => navigate(`/clubs/${encodeURIComponent(matched.slug || matched.id)}`)}
                        className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>{matched.name}</span>
                      </button>
                    </dd>
                  </div>
                );
              })()}
              <div className="py-3 flex items-start justify-between gap-4">
                <dt className="text-slate-500 shrink-0">تاريخ النشر</dt>
                <dd className="font-medium text-slate-900 text-left tabular-nums">
                  {formatArabicDate(item.publish_date)}
                </dd>
              </div>
              <div className="py-3 flex items-start justify-between gap-4">
                <dt className="text-slate-500 shrink-0">نوع المحتوى</dt>
                <dd className="font-medium text-slate-900 text-left">
                  <a
                    href={categoryCorner.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(categoryCorner.path);
                    }}
                    className="text-[#1E40AF] hover:underline"
                  >
                    {CONTENT_TYPE_LABELS[item.content_type]}
                  </a>
                </dd>
              </div>
              {extraCategoriesList.length > 0 && (
                <div className="py-3 flex items-start justify-between gap-4">
                  <dt className="text-slate-500 shrink-0">تصنيفات أخرى</dt>
                  <dd className="font-medium text-slate-900 text-left flex flex-wrap justify-end gap-1.5">
                    {extraCategoriesList.map((cat) => (
                      <a
                        key={cat.id}
                        href={`/works?categoryId=${cat.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/works?categoryId=${cat.id}`);
                        }}
                        className="text-xs px-2 py-0.5 rounded bg-slate-100 text-[#1E40AF] hover:bg-blue-50"
                      >
                        {cat.name}
                      </a>
                    ))}
                  </dd>
                </div>
              )}
              {matchingClubs.length > 0 && (
                <div className="py-3 flex items-start justify-between gap-4">
                  <dt className="text-slate-500 shrink-0">الأندية المرتبطة</dt>
                  <dd className="font-medium text-slate-900 text-left flex flex-wrap justify-end gap-1.5">
                    {matchingClubs.map((club) => (
                      <button
                        key={club.id}
                        type="button"
                        onClick={() => navigate(`/clubs/${encodeURIComponent(club.slug || club.id)}`)}
                        className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 cursor-pointer"
                      >
                        <Users className="w-3 h-3" />
                        <span>{club.name}</span>
                      </button>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </article>

      {/* Optional Encouraging Comments below work details (default placement) */}
      {isSettingEnabled(settings.comments_enabled) &&
        (settings.comments_placement as CommentsPlacement) !== 'below_player' && (
          <WorkCommentsSection
            workId={item.id}
            title={settings.comments_title || 'عبارات التشجيع والرسائل التربوية'}
            styleMode={(settings.comments_style as CommentsStyle) || 'cards'}
            showRole={settings.comments_show_role !== '0'}
            comments={comments}
            cardBgStyle={cardBgStyle}
            radiusClass={radiusClass}
          />
        )}

      {/* Related Works */}
      {related.length > 0 && (
        <section className="pt-8 border-t border-slate-200 space-y-6">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            إنتاجات مشابهة ومرتبطة
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.slice(0, 3).map((rel) => (
              <WorkCard key={rel.id} item={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
