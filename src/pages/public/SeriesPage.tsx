import React, { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, ListVideo, PlayCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { WorkCard } from '../../components/WorkCard.tsx';
import { MediaPlayer } from '../../components/MediaPlayer.tsx';
import { SeriesSection, type SeriesWithWorks } from '../../components/SeriesSection.tsx';
import { getWorkDetailPath, isSafeUrl, normalizeImageUrl } from '../../lib/mediaUtils.ts';
import type { SeriesExternalMediaItem, SeriesStyle } from '../../types.ts';

export function SeriesPage() {
  const { searchParams, navigate, settings } = useApp();
  const [seriesList, setSeriesList] = useState<SeriesWithWorks[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeExternalIdx, setActiveExternalIdx] = useState<number>(0);
  const selectedId = searchParams.get('id') || '';

  useEffect(() => {
    setActiveExternalIdx(0);
  }, [selectedId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch('/api/public/series')
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: SeriesWithWorks[] }) => {
        if (active) setSeriesList(data.items || []);
      })
      .catch(() => {
        if (active) setSeriesList([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [settings.series_items_json, settings.series_enabled]);

  const activeSeries = selectedId
    ? seriesList.find((s) => s.id === selectedId) || null
    : null;

  const styleMode = (settings.series_style as SeriesStyle) || 'cards';
  const showCount = settings.series_show_count !== '0';
  const showDescription = settings.series_show_description !== '0';

  if (loading) {
    return (
      <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-36 bg-white border border-slate-200 rounded-2xl animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (activeSeries) {
    const cover = normalizeImageUrl(activeSeries.cover_url);
    const hasCover = Boolean(cover && isSafeUrl(cover));
    const externalItems: SeriesExternalMediaItem[] = Array.isArray(activeSeries.external_media)
      ? activeSeries.external_media
      : [];
    const safeExtIdx =
      activeExternalIdx >= 0 && activeExternalIdx < externalItems.length ? activeExternalIdx : 0;
    const currentExternal = externalItems[safeExtIdx] || null;
    const totalCount = activeSeries.works.length + externalItems.length;

    return (
      <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/series')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>جميع السلاسل وقوائم التشغيل</span>
          </button>
          {activeSeries.works[0] && (
            <button
              type="button"
              onClick={() => navigate(getWorkDetailPath(activeSeries.works[0]))}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E40AF] text-white text-sm font-bold hover:bg-[#1E3A8A] cursor-pointer"
            >
              <PlayCircle className="w-4 h-4" />
              <span>تشغيل من الحلقة الأولى</span>
            </button>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {hasCover && (
              <div className="lg:col-span-4 aspect-[16/10] lg:aspect-auto bg-slate-100">
                <img
                  src={cover}
                  alt={activeSeries.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className={`${hasCover ? 'lg:col-span-8' : 'lg:col-span-12'} p-6 sm:p-8 flex flex-col justify-center space-y-3`}>
              <div className="flex items-center gap-2 text-xs font-bold text-[#1E40AF]">
                <ListVideo className="w-4 h-4" />
                <span>سلسلة تعليمية مرتبة</span>
                {showCount && (
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1E40AF] tabular-nums">
                    {totalCount} مواد
                  </span>
                )}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                {activeSeries.title}
              </h1>
              {showDescription && activeSeries.description && (
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {activeSeries.description}
                </p>
              )}
            </div>
          </div>
        </div>

        {externalItems.length > 0 && currentExternal && (() => {
          const extContentType =
            currentExternal.kind === 'audio'
              ? 'audio'
              : currentExternal.kind === 'video'
                ? 'video'
                : currentExternal.kind === 'image'
                  ? 'image'
                  : currentExternal.kind === 'pdf'
                    ? 'pdf'
                    : 'project';
          const extSourceMethod = currentExternal.gdriveFileId
            ? 'gdrive'
            : currentExternal.embedUrl.includes('youtube.com') ||
                currentExternal.embedUrl.includes('youtu.be')
              ? 'youtube'
              : 'direct';
          const extPrimaryUrl =
            currentExternal.originalUrl || currentExternal.streamUrl || currentExternal.embedUrl;
          const extEmbedUrl =
            currentExternal.embedUrl || currentExternal.streamUrl || currentExternal.originalUrl;

          return (
            <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                    ملفات السلسلة المرفقة ({externalItems.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    محتوى مُستجلب مباشرة من رابط Drive أو الرابط المباشر الخاص بالسلسلة
                  </p>
                </div>
                {isSafeUrl(extPrimaryUrl) && (
                  <a
                    href={extPrimaryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E40AF] hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>فتح المصدر الأصلي</span>
                  </a>
                )}
              </div>

              <MediaPlayer
                title={currentExternal.title}
                contentType={extContentType}
                sourceMethod={extSourceMethod}
                embedUrl={extEmbedUrl}
                originalUrl={extPrimaryUrl}
              />

              {externalItems.length > 1 && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  {externalItems.map((ext, idx) => {
                    const isActive = idx === safeExtIdx;
                    return (
                      <button
                        key={`${ext.id}-${idx}`}
                        type="button"
                        onClick={() => setActiveExternalIdx(idx)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#1E40AF] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-[#1E40AF]'
                        }`}
                      >
                        {idx + 1}. {ext.title}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {activeSeries.works.length === 0 && externalItems.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500">
            لم تُضف حلقات أو أعمال لهذه السلسلة بعد.
          </div>
        ) : activeSeries.works.length > 0 ? (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-900">
              حلقات ومواد السلسلة ({activeSeries.works.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {activeSeries.works.map((work, idx) => (
                <div key={work.id} className="space-y-2">
                  <div className="flex items-center justify-between px-1 text-xs font-bold text-[#1E40AF]">
                    <span>الحلقة #{work.series_order || idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => navigate(getWorkDetailPath(work))}
                      className="hover:underline cursor-pointer"
                    >
                      تشغيل الحلقة
                    </button>
                  </div>
                  <WorkCard item={work} />
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {settings.series_title || 'السلاسل وقوائم التشغيل التعليمية'}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1">
            مجموعات مرتبة من الدروس والتجارب والحلقات المترابطة مع الانتقال التلقائي بين الحلقات.
          </p>
        </div>
        <span className="text-xs font-mono text-slate-500 tabular-nums">
          عدد السلاسل النشطة: <strong className="text-slate-900">{seriesList.length}</strong>
        </span>
      </div>

      {seriesList.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500">
          لا توجد سلاسل تعليمية مفعّلة حالياً.
        </div>
      ) : (
        <SeriesSection
          title="تصفح السلاسل المتاحة"
          items={seriesList}
          styleMode={styleMode}
          showCount={showCount}
          showDescription={showDescription}
          showStandaloneLink={false}
        />
      )}
    </div>
  );
}
