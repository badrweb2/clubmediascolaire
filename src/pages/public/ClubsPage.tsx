import React, { useEffect, useState } from 'react';
import { ArrowRight, Calendar, Layers, Target, UserCheck, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { WorkCard } from '../../components/WorkCard.tsx';
import {
  ClubsSection,
  renderClubEmblem,
  type ClubWithWorks,
} from '../../components/ClubsSection.tsx';
import { isSafeUrl, normalizeImageUrl } from '../../lib/mediaUtils.ts';
import type { ClubsStyle } from '../../types.ts';

function ClubMemberCard({
  name,
  avatarUrl,
  onClick,
}: {
  name: string;
  avatarUrl?: string;
  onClick: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const resolved = normalizeImageUrl(avatarUrl || '');
  const hasPhoto = Boolean(resolved && isSafeUrl(resolved) && !imgFailed);

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#1E40AF] hover:shadow-xs transition-all cursor-pointer text-right"
    >
      <div
        className={`w-9 h-9 rounded-xl overflow-hidden shrink-0 flex items-center justify-center border ${
          hasPhoto
            ? 'border-blue-100 bg-white'
            : 'border-blue-200 bg-gradient-to-br from-blue-50 via-indigo-50 to-amber-50 text-[#1E40AF] font-bold text-xs'
        }`}
      >
        {hasPhoto ? (
          <img
            src={resolved}
            alt={name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{name.slice(0, 1) || 'ت'}</span>
        )}
      </div>
      <span className="text-xs font-bold text-slate-800 hover:text-[#1E40AF] truncate max-w-[140px]">
        {name}
      </span>
    </button>
  );
}

export function ClubsPage({ initialClubSlug }: { initialClubSlug?: string }) {
  const { searchParams, navigate, settings } = useApp();
  const [clubs, setClubs] = useState<ClubWithWorks[]>([]);
  const [loading, setLoading] = useState(true);
  const selectedKey = initialClubSlug || searchParams.get('club') || '';

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch('/api/public/clubs')
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: ClubWithWorks[] }) => {
        if (active) setClubs(data.items || []);
      })
      .catch(() => {
        if (active) setClubs([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [settings.clubs_list_json, settings.clubs_enabled]);

  const activeClub = selectedKey
    ? clubs.find(
        (c) =>
          c.slug === selectedKey ||
          c.id === selectedKey ||
          decodeURIComponent(c.slug || '') === selectedKey
      ) || null
    : null;

  const styleMode = (settings.clubs_style as ClubsStyle) || 'cards';
  const showSupervisor = settings.clubs_show_supervisor !== '0';
  const showMembers = settings.clubs_show_members !== '0';
  const showGoals = settings.clubs_show_goals !== '0';
  const showWorksCount = settings.clubs_show_works_count !== '0';
  const showStudentName = settings.privacy_show_student_name !== '0';

  if (loading) {
    return (
      <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-44 bg-white border border-slate-200 rounded-2xl animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-64 bg-white border border-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (activeClub) {
    const cover = normalizeImageUrl(activeClub.cover_url);
    const hasCover = Boolean(cover && isSafeUrl(cover));

    return (
      <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <button
          type="button"
          onClick={() => navigate('/clubs')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة إلى دليل الأندية المدرسية</span>
        </button>

        {/* Club Profile Banner */}
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
          <div className="relative h-48 sm:h-60 bg-slate-900">
            {hasCover && (
              <img
                src={cover}
                alt={activeClub.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-75"
              />
            )}
            <div
              style={!hasCover ? { backgroundColor: activeClub.accent_color || '#1E40AF' } : undefined}
              className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent flex items-end p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 w-full text-white">
                <div className="flex flex-wrap items-center gap-4">
                  <div
                    style={{ backgroundColor: activeClub.accent_color || '#1E40AF' }}
                    className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg shrink-0"
                  >
                    {renderClubEmblem(activeClub.emblem, 'w-7 h-7')}
                  </div>
                  <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold">{activeClub.name}</h1>
                    {activeClub.tagline && (
                      <p className="text-sm text-white/85 mt-1">{activeClub.tagline}</p>
                    )}
                  </div>
                </div>
                {activeClub.founded_at && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-xs border border-white/20 text-xs font-semibold">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>تاريخ التأسيس: {activeClub.founded_at}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className={`${showMembers || showSupervisor ? 'lg:col-span-6' : 'lg:col-span-12'} space-y-5`}>
              {showGoals && activeClub.goals && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Target className="w-4 h-4 text-[#1E40AF]" />
                    <span>أهداف النادي ورسالته</span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {activeClub.goals}
                  </p>
                </div>
              )}

              {activeClub.components && (
                <div className="rounded-xl bg-blue-50/60 border border-blue-100 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#1E40AF]">
                    <Layers className="w-4 h-4" />
                    <span>مكونات النادي وورشاته</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {activeClub.components}
                  </p>
                </div>
              )}
            </div>

            <div className={`${(showGoals && activeClub.goals) || activeClub.components ? 'lg:col-span-6' : 'lg:col-span-12'} space-y-4`}>
              {showSupervisor && activeClub.supervisor && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 flex items-center gap-3">
                  <UserCheck className="w-5 h-5 text-[#1E40AF] shrink-0" />
                  <div>
                    <div className="text-[11px] text-slate-500">الإشراف والتأطير التربوي</div>
                    <div className="text-sm font-bold text-slate-900">{activeClub.supervisor}</div>
                  </div>
                </div>
              )}

              {showMembers && showStudentName && activeClub.members.length > 0 && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <Users className="w-4 h-4 text-emerald-700" />
                    <span>التلاميذ الأعضاء في النادي ({activeClub.members.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {activeClub.members.map((member, mIdx) => {
                      const memberName = typeof member === 'string' ? member : member.name;
                      const memberAvatar = typeof member === 'string' ? '' : member.avatar_url;
                      return (
                        <ClubMemberCard
                          key={`${memberName}-${mIdx}`}
                          name={memberName}
                          avatarUrl={memberAvatar}
                          onClick={() => navigate(`/student?name=${encodeURIComponent(memberName)}`)}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Club Works */}
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              إنتاجات ومشاريع {activeClub.name} ({activeClub.works.length})
            </h2>
          </div>

          {activeClub.works.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500">
              لم تُنشر إنتاجات مصنفة لهذا النادي حتى الآن.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeClub.works.map((w) => (
                <WorkCard key={w.id} item={w} />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {settings.clubs_title || 'الأندية التربوية والمواهب المدرسية'}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1">
            بطاقات تعريفية شاملة للأندية المدرسية، أهدافها، المؤطرين، التلاميذ الأعضاء، وجميع إنتاجاتهم في مكان واحد.
          </p>
        </div>
        <span className="text-xs font-mono text-slate-500 tabular-nums">
          عدد الأندية النشطة: <strong className="text-slate-900">{clubs.length}</strong>
        </span>
      </div>

      {clubs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500">
          لا توجد أندية مفعّلة حالياً في إعدادات المنصة.
        </div>
      ) : (
        <ClubsSection
          title="اختر نادياً لاستكشاف ملفه وأعماله"
          clubs={clubs}
          styleMode={styleMode}
          showSupervisor={showSupervisor}
          showMembers={showMembers}
          showGoals={showGoals}
          showWorksCount={showWorksCount}
          showStandaloneLink={false}
        />
      )}
    </div>
  );
}
