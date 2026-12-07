import React from 'react';
import { ArrowLeft, Layers, ListVideo, PlayCircle } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { getWorkDetailPath, isSafeUrl, normalizeImageUrl } from '../lib/mediaUtils.ts';
import { resolveBackgroundStyle, resolveCardRadiusClass } from '../lib/themePresets.ts';
import type {
  SeriesExternalMediaItem,
  SeriesStyle,
  WorkItem,
  WorkSeriesItem,
} from '../types.ts';

export interface SeriesWithWorks extends WorkSeriesItem {
  works: WorkItem[];
  external_media?: SeriesExternalMediaItem[];
}

interface SeriesSectionProps {
  title?: string;
  items: SeriesWithWorks[];
  styleMode?: SeriesStyle;
  showCount?: boolean;
  showDescription?: boolean;
  showStandaloneLink?: boolean;
}

export function SeriesSection({
  title = 'السلاسل وقوائم التشغيل التعليمية',
  items,
  styleMode = 'cards',
  showCount = true,
  showDescription = true,
  showStandaloneLink = true,
}: SeriesSectionProps) {
  const { navigate, settings } = useApp();
  const cardBgStyle = resolveBackgroundStyle(settings.bg_cards, { isCard: true });
  const radiusClass = resolveCardRadiusClass(settings.card_radius);

  if (items.length === 0) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1E40AF] flex items-center justify-center shrink-0">
            <ListVideo className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-[#1E40AF]">حلقات وسلاسل مترابطة</div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">{title}</h2>
          </div>
        </div>
        {showStandaloneLink && (
          <button
            type="button"
            onClick={() => navigate('/series')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E40AF] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>جميع السلاسل التعليمية</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {styleMode === 'cards' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((series) => {
            const cover = normalizeImageUrl(series.cover_url);
            const hasCover = Boolean(cover && isSafeUrl(cover));
            const firstWork = series.works[0];
            const externalCount = series.external_media?.length || 0;
            const totalCount = series.works.length + externalCount;
            return (
              <article
                key={series.id}
                onClick={() => navigate(`/series?id=${encodeURIComponent(series.id)}`)}
                style={cardBgStyle}
                className={`group bg-white border border-slate-200 ${radiusClass} overflow-hidden flex flex-col cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-md hover:border-blue-300`}
              >
                <div className="relative aspect-[16/9] bg-slate-100 overflow-hidden">
                  {hasCover ? (
                    <img
                      src={cover}
                      alt={series.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div
                      style={{ backgroundColor: series.accent_color || '#1E40AF' }}
                      className="w-full h-full flex items-center justify-center text-white/90"
                    >
                      <Layers className="w-12 h-12" />
                    </div>
                  )}
                  {showCount && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-900/80 text-white text-[11px] font-bold backdrop-blur-xs tabular-nums">
                      {totalCount} مواد
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 group-hover:text-[#1E40AF] transition-colors">
                      {series.title}
                    </h3>
                    {showDescription && series.description && (
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                        {series.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                    {firstWork ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(getWorkDetailPath(firstWork));
                        }}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#1E40AF] hover:underline cursor-pointer"
                      >
                        <PlayCircle className="w-4 h-4" />
                        <span>ابدأ الحلقة الأولى</span>
                      </button>
                    ) : externalCount > 0 ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/series?id=${encodeURIComponent(series.id)}`);
                        }}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#1E40AF] hover:underline cursor-pointer"
                      >
                        <PlayCircle className="w-4 h-4" />
                        <span>تشغيل مواد السلسلة</span>
                      </button>
                    ) : (
                      <span className="text-slate-400">قيد إضافة الحلقات</span>
                    )}
                    <span className="text-slate-500 group-hover:text-[#1E40AF] inline-flex items-center gap-1">
                      <span>تصفح السلسلة</span>
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {styleMode === 'list' && (
        <div className="space-y-3">
          {items.map((series) => {
            const totalCount = series.works.length + (series.external_media?.length || 0);
            return (
              <div
                key={series.id}
                onClick={() => navigate(`/series?id=${encodeURIComponent(series.id)}`)}
                style={cardBgStyle}
                className={`bg-white border border-slate-200 ${radiusClass} p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:border-blue-300 hover:shadow-sm transition-all`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    style={{ backgroundColor: series.accent_color || '#1E40AF' }}
                    className="w-12 h-12 rounded-xl text-white flex items-center justify-center shrink-0"
                  >
                    <ListVideo className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-slate-900">{series.title}</h3>
                      {showCount && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#1E40AF] tabular-nums">
                          {totalCount} مواد
                        </span>
                      )}
                    </div>
                    {showDescription && series.description && (
                      <p className="text-xs sm:text-sm text-slate-600 mt-1 line-clamp-1">
                        {series.description}
                      </p>
                    )}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E40AF] shrink-0">
                  <span>عرض الحلقات</span>
                  <ArrowLeft className="w-4 h-4" />
                </span>
              </div>
            );
          })}
        </div>
      )}

      {styleMode === 'compact' && (
        <div className="flex flex-wrap gap-3">
          {items.map((series) => {
            const totalCount = series.works.length + (series.external_media?.length || 0);
            return (
              <button
                key={series.id}
                type="button"
                onClick={() => navigate(`/series?id=${encodeURIComponent(series.id)}`)}
                className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:border-[#1E40AF] hover:bg-blue-50/40 text-sm font-semibold text-slate-800 shadow-xs transition-all cursor-pointer"
              >
                <span
                  style={{ backgroundColor: series.accent_color || '#1E40AF' }}
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                />
                <span>{series.title}</span>
                {showCount && (
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    ({totalCount})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
