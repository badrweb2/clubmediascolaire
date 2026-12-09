import React from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Cpu,
  Leaf,
  Mic,
  Palette,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { isSafeUrl, normalizeImageUrl } from '../lib/mediaUtils.ts';
import { getClubMemberNames } from '../lib/settingsDefaults.ts';
import { resolveBackgroundStyle, resolveCardRadiusClass } from '../lib/themePresets.ts';
import type { ClubsStyle, SchoolClubItem, WorkItem } from '../types.ts';

export interface ClubWithWorks extends SchoolClubItem {
  works: WorkItem[];
}

function renderClubEmblem(emblem: string, className = 'w-5 h-5') {
  switch (emblem) {
    case 'mic':
      return <Mic className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'leaf':
      return <Leaf className={className} />;
    case 'palette':
      return <Palette className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

interface ClubsSectionProps {
  title?: string;
  clubs: ClubWithWorks[];
  styleMode?: ClubsStyle;
  showSupervisor?: boolean;
  showMembers?: boolean;
  showGoals?: boolean;
  showWorksCount?: boolean;
  showStandaloneLink?: boolean;
}

export function ClubsSection({
  title = 'الأندية المدرسية الفاعلة',
  clubs,
  styleMode = 'cards',
  showSupervisor = true,
  showMembers = true,
  showGoals = true,
  showWorksCount = true,
  showStandaloneLink = true,
}: ClubsSectionProps) {
  const { navigate, settings } = useApp();
  const cardBgStyle = resolveBackgroundStyle(settings.bg_cards, { isCard: true });
  const radiusClass = resolveCardRadiusClass(settings.card_radius);
  const showStudentName = settings.privacy_show_student_name !== '0';

  if (clubs.length === 0) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-emerald-700">الحياة المدرسية</div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">{title}</h2>
          </div>
        </div>
        {showStandaloneLink && (
          <button
            type="button"
            onClick={() => navigate('/clubs')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E40AF] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>ملفات جميع الأندية</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {styleMode === 'cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {clubs.map((club) => {
            const cover = normalizeImageUrl(club.cover_url);
            const hasCover = Boolean(cover && isSafeUrl(cover));
            const clubRoute = `/clubs/${encodeURIComponent(club.slug || club.id)}`;
            const memberNames = getClubMemberNames(club);
            return (
              <article
                key={club.id}
                onClick={() => navigate(clubRoute)}
                style={cardBgStyle}
                className={`group bg-white border border-slate-200 ${radiusClass} overflow-hidden flex flex-col cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-md hover:border-blue-300`}
              >
                <div className="relative h-36 bg-slate-100 overflow-hidden">
                  {hasCover ? (
                    <img
                      src={cover}
                      alt={club.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div
                      style={{ backgroundColor: club.accent_color || '#1E40AF' }}
                      className="w-full h-full flex items-center justify-center text-white"
                    >
                      {renderClubEmblem(club.emblem, 'w-10 h-10')}
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                  <div className="absolute bottom-3 right-4 left-4 flex items-end justify-between gap-2 text-white">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        style={{ backgroundColor: club.accent_color || '#1E40AF' }}
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm"
                      >
                        {renderClubEmblem(club.emblem)}
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-base sm:text-lg font-bold truncate">
                          {club.name}
                        </h3>
                        {club.tagline && (
                          <p className="text-xs text-white/85 truncate">{club.tagline}</p>
                        )}
                      </div>
                    </div>
                    {showWorksCount && (
                      <span className="px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-xs text-[11px] font-bold shrink-0 tabular-nums">
                        {club.works.length} إنتاج
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-2.5">
                    {showGoals && club.goals && (
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                        {club.goals}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
                      {showSupervisor && club.supervisor && (
                        <div className="flex items-center gap-1.5 font-medium">
                          <UserCheck className="w-3.5 h-3.5 text-[#1E40AF] shrink-0" />
                          <span>الإشراف: {club.supervisor}</span>
                        </div>
                      )}
                      {club.founded_at && (
                        <div className="flex items-center gap-1 text-slate-500">
                          <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>تأسس: {club.founded_at}</span>
                        </div>
                      )}
                    </div>
                    {showMembers && showStudentName && memberNames.length > 0 && (
                      <div className="text-xs text-slate-500 line-clamp-1">
                        <span className="font-semibold text-slate-700">الأعضاء: </span>
                        {memberNames.join(' • ')}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#1E40AF]">
                    <span>دخول صفحة النادي وإنتاجاته</span>
                    <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {styleMode === 'spotlight' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {clubs.map((club) => (
            <div
              key={club.id}
              onClick={() => navigate(`/clubs/${encodeURIComponent(club.slug || club.id)}`)}
              style={cardBgStyle}
              className={`bg-white border border-slate-200 ${radiusClass} p-5 flex items-start gap-4 cursor-pointer hover:border-blue-300 hover:shadow-sm transition-all`}
            >
              <div
                style={{ backgroundColor: club.accent_color || '#1E40AF' }}
                className="w-12 h-12 rounded-2xl text-white flex items-center justify-center shrink-0"
              >
                {renderClubEmblem(club.emblem, 'w-6 h-6')}
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-slate-900">{club.name}</h3>
                  {showWorksCount && (
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 tabular-nums">
                      {club.works.length} إنتاج
                    </span>
                  )}
                </div>
                {showGoals && club.goals && (
                  <p className="text-xs text-slate-600 line-clamp-2">{club.goals}</p>
                )}
                {showSupervisor && club.supervisor && (
                  <p className="text-[11px] font-medium text-slate-500">المشرف: {club.supervisor}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {styleMode === 'compact' && (
        <div className="flex flex-wrap gap-3">
          {clubs.map((club) => (
            <button
              key={club.id}
              type="button"
              onClick={() => navigate(`/clubs/${encodeURIComponent(club.slug || club.id)}`)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:border-[#1E40AF] text-sm font-semibold text-slate-800 shadow-xs transition-all cursor-pointer"
            >
              <span
                style={{ backgroundColor: club.accent_color || '#1E40AF' }}
                className="w-6 h-6 rounded-lg text-white flex items-center justify-center shrink-0"
              >
                {renderClubEmblem(club.emblem, 'w-3.5 h-3.5')}
              </span>
              <span>{club.name}</span>
              {showWorksCount && (
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  ({club.works.length})
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export { renderClubEmblem };
