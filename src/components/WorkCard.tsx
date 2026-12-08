import React, { useEffect, useState } from 'react';
import { BookOpen, Eye, FileText, FolderKanban, Headphones, Heart, Image as ImageIcon, Play } from 'lucide-react';
import type { ContentType, WorkItem } from '../types.ts';
import {
  CONTENT_TYPE_LABELS,
  formatArabicDate,
  getWorkDetailPath,
  isSafeUrl,
  normalizeImageUrl,
} from '../lib/mediaUtils.ts';
import { hasLikedWork, markWorkLiked, unmarkWorkLiked } from '../lib/likesClient.ts';
import { isSettingEnabled } from '../lib/settingsDefaults.ts';
import { resolveBackgroundStyle, resolveCardRadiusClass } from '../lib/themePresets.ts';
import { useApp } from '../context/AppContext.tsx';

function getTypeIcon(type: ContentType) {
  switch (type) {
    case 'video':
      return <Play className="w-4 h-4" />;
    case 'audio':
      return <Headphones className="w-4 h-4" />;
    case 'image':
      return <ImageIcon className="w-4 h-4" />;
    case 'pdf':
      return <FileText className="w-4 h-4" />;
    case 'presentation':
      return <BookOpen className="w-4 h-4" />;
    case 'project':
      return <FolderKanban className="w-4 h-4" />;
  }
}

export function WorkCard({ item }: { item: WorkItem }) {
  const { navigate, settings } = useApp();
  const [imgFailed, setImgFailed] = useState(false);
  const [likesCount, setLikesCount] = useState<number>(Number(item.likes_count || 0));
  const [liked, setLiked] = useState<boolean>(() => hasLikedWork(item.id));
  const [liking, setLiking] = useState(false);

  const resolvedThumb = normalizeImageUrl(item.thumbnail_url);
  const detailPath = getWorkDetailPath(item);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedThumb]);

  useEffect(() => {
    setLikesCount(Number(item.likes_count || 0));
    setLiked(hasLikedWork(item.id));
  }, [item.id, item.likes_count]);

  const hasThumb = Boolean(resolvedThumb && isSafeUrl(resolvedThumb) && !imgFailed);
  const showViews = isSettingEnabled(settings.show_view_counts);
  const showStudentName = isSettingEnabled(settings.privacy_show_student_name);
  const showGrade = isSettingEnabled(settings.privacy_show_grade_section);
  const clickableStudent =
    showStudentName &&
    isSettingEnabled(settings.honor_roll_clickable_names) &&
    Boolean(item.student_name && item.student_name.trim());
  const cardBgStyle = resolveBackgroundStyle(settings.bg_cards, { isCard: true });
  const radiusClass = resolveCardRadiusClass(settings.card_radius);

  const handleToggleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (liking) return;

    const wasLiked = liked;
    const prevCount = likesCount;
    const nextLiked = !wasLiked;
    const optimisticCount = nextLiked ? prevCount + 1 : Math.max(0, prevCount - 1);

    setLiking(true);
    setLiked(nextLiked);
    setLikesCount(optimisticCount);
    if (nextLiked) {
      markWorkLiked(item.id);
    } else {
      unmarkWorkLiked(item.id);
    }

    try {
      const endpoint = nextLiked
        ? `/api/public/works/${item.id}/like`
        : `/api/public/works/${item.id}/unlike`;
      const res = await fetch(endpoint, { method: 'POST' });
      if (res.ok) {
        const data = (await res.json()) as { likes_count?: number };
        if (typeof data.likes_count === 'number') setLikesCount(data.likes_count);
      } else {
        setLiked(wasLiked);
        setLikesCount(prevCount);
        if (wasLiked) markWorkLiked(item.id);
        else unmarkWorkLiked(item.id);
      }
    } catch {
      setLiked(wasLiked);
      setLikesCount(prevCount);
      if (wasLiked) markWorkLiked(item.id);
      else unmarkWorkLiked(item.id);
    } finally {
      setLiking(false);
    }
  };

  return (
    <article
      onClick={() => navigate(detailPath)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigate(detailPath);
        }
      }}
      tabIndex={0}
      role="button"
      style={cardBgStyle}
      className={`group bg-white border border-slate-200 ${radiusClass} overflow-hidden flex flex-col cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:border-[#1E40AF]/40 hover:shadow-md active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF]`}
    >
      <div className="relative aspect-[16/10] bg-slate-50 overflow-hidden flex items-center justify-center p-1.5 border-b border-slate-100">
        {hasThumb ? (
          <img
            key={resolvedThumb}
            src={resolvedThumb}
            alt={item.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain rounded transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-100 to-slate-200 flex flex-col items-center justify-center p-4 text-slate-500">
            <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#1E40AF] mb-2">
              {getTypeIcon(item.content_type)}
            </div>
            <span className="text-xs text-slate-600 text-center line-clamp-1">
              {CONTENT_TYPE_LABELS[item.content_type]}
            </span>
          </div>
        )}

        {(item.content_type === 'video' || item.content_type === 'audio') && (
          <div className="absolute bottom-3 left-3 w-9 h-9 rounded-full bg-slate-950/75 text-white flex items-center justify-center backdrop-blur-xs">
            {item.content_type === 'video' ? (
              <Play className="w-4 h-4 fill-current" />
            ) : (
              <Headphones className="w-4 h-4" />
            )}
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mb-2">
            <span className="font-medium text-[#1E40AF]">
              {item.category_name || CONTENT_TYPE_LABELS[item.content_type]}
            </span>
            <span aria-hidden="true">·</span>
            <span>{CONTENT_TYPE_LABELS[item.content_type]}</span>
            {showGrade && item.grade_level && (
              <>
                <span aria-hidden="true">·</span>
                <span>{item.grade_level}</span>
              </>
            )}
          </div>

          <h3 className="text-base font-semibold text-slate-900 leading-snug line-clamp-2 group-hover:text-[#1E40AF] transition-colors">
            {item.title}
          </h3>

          {item.description && (
            <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-2">
              {item.description}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
          {showStudentName ? (
            clickableStudent ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/student?name=${encodeURIComponent(item.student_name.trim())}&workId=${item.id}`);
                }}
                title="عرض ملف التلميذ المبدع"
                className="truncate text-right font-medium text-slate-700 hover:text-[#1E40AF] hover:underline cursor-pointer"
              >
                {item.student_name}
              </button>
            ) : (
              <span className="truncate">
                {item.student_name ? item.student_name : 'إنتاج مدرسي'}
              </span>
            )
          ) : (
            <span className="truncate">إنتاج طلابي منشور</span>
          )}
          <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
            <button
              type="button"
              onClick={handleToggleLike}
              disabled={liking}
              title={liked ? 'انقر مرة أخرى لإلغاء التشجيع' : 'تشجيع هذا العمل'}
              aria-pressed={liked}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-semibold transition-colors cursor-pointer ${
                liked
                  ? 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600'
              }`}
            >
              <Heart className={`w-3 h-3 ${liked ? 'fill-current' : ''}`} />
              <span>{likesCount}</span>
            </button>
            {showViews && (
              <span className="inline-flex items-center gap-1">
                <Eye className="w-3.5 h-3.5" />
                {item.views_count}
              </span>
            )}
            <span className="hidden sm:inline">{formatArabicDate(item.publish_date)}</span>
          </div>
        </div>
      </div>
    </article>
  );
}
