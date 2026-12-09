import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpLeft,
  Award,
  Eye,
  Flame,
  FlaskConical,
  FolderKanban,
  GraduationCap,
  Heart,
  Medal,
  Mic,
  Search,
  Sparkles,
  Star,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  HonorRollEntry,
  HonorRollStyle,
  StudentPortfolioResponse,
  WorkItem,
} from '../../types.ts';
import {
  computeStudentBadges,
  computeStudentBadgeStats,
  isSettingEnabled,
  parseClubsListJson,
  parseStudentBadgesJson,
} from '../../lib/settingsDefaults.ts';
import { isSafeUrl, normalizeImageUrl } from '../../lib/mediaUtils.ts';
import { resolveBackgroundStyle, resolveCardRadiusClass } from '../../lib/themePresets.ts';
import { useApp } from '../../context/AppContext.tsx';
import { WorkCard } from '../../components/WorkCard.tsx';

function renderStudentBadgeIcon(icon: string, className = 'w-3.5 h-3.5') {
  switch (icon) {
    case 'mic':
      return <Mic className={className} />;
    case 'flask':
      return <FlaskConical className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'medal':
      return <Medal className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

export function HonorRollSection({
  title,
  entries,
  styleMode = 'podium',
  showStats = true,
  showAllLink = true,
}: {
  title: string;
  entries: HonorRollEntry[];
  styleMode?: HonorRollStyle;
  showStats?: boolean;
  showAllLink?: boolean;
}) {
  const { navigate, settings } = useApp();
  const showStudentName = isSettingEnabled(settings.privacy_show_student_name);
  const showGrade = isSettingEnabled(settings.privacy_show_grade_section);
  const badgesEnabled = isSettingEnabled(settings.student_badges_enabled);
  const badgeRules = useMemo(
    () => parseStudentBadgesJson(settings.student_badges_config_json),
    [settings.student_badges_config_json]
  );
  const cardBgStyle = resolveBackgroundStyle(settings.bg_cards, { isCard: true });
  const radiusClass = resolveCardRadiusClass(settings.card_radius);

  if (!showStudentName || entries.length === 0) return null;

  const openStudent = (name: string) => {
    navigate(`/student?name=${encodeURIComponent(name)}`);
  };

  return (
    <section aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
            <Trophy className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              تثمين التلاميذ والأندية الأكثر نشاطاً وإبداعاً في الموسم الدراسي {settings.academic_year}
            </p>
          </div>
        </div>
        {showAllLink && (
          <button
            type="button"
            onClick={() => navigate('/students')}
            className="text-sm font-medium text-[#1E40AF] hover:underline inline-flex items-center gap-1"
          >
            <span>لوحة الشرف الكاملة</span>
            <ArrowUpLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {styleMode === 'table' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-bold">الرتبة</th>
                  <th className="py-3 px-4 font-bold">التلميذ / الفريق المبدع</th>
                  {showGrade && <th className="py-3 px-4 font-bold">المستوى الدراسي</th>}
                  <th className="py-3 px-4 font-bold">الإنتاجات</th>
                  {showStats && <th className="py-3 px-4 font-bold">التشجيعات</th>}
                  {showStats && <th className="py-3 px-4 font-bold">المشاهدات</th>}
                  <th className="py-3 px-4 font-bold">الملف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((entry, idx) => (
                  <tr key={entry.student_name} className="hover:bg-blue-50/40 transition-colors">
                    <td className="py-3 px-4 font-bold">
                      <span
                        className={`inline-flex w-7 h-7 rounded-full items-center justify-center text-xs ${
                          idx === 0
                            ? 'bg-amber-400 text-amber-950'
                            : idx === 1
                              ? 'bg-slate-300 text-slate-900'
                              : idx === 2
                                ? 'bg-orange-200 text-orange-900'
                                : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{entry.student_name}</td>
                    {showGrade && (
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {[entry.grade_level, entry.class_section].filter(Boolean).join(' · ') || '—'}
                      </td>
                    )}
                    <td className="py-3 px-4 font-bold text-[#1E40AF] tabular-nums">{entry.works_count}</td>
                    {showStats && (
                      <td className="py-3 px-4 text-rose-600 font-semibold tabular-nums">{entry.total_likes}</td>
                    )}
                    {showStats && (
                      <td className="py-3 px-4 text-slate-600 tabular-nums">{entry.total_views}</td>
                    )}
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => openStudent(entry.student_name)}
                        className="text-xs font-semibold text-[#1E40AF] hover:underline inline-flex items-center gap-1"
                      >
                        <span>عرض الملف</span>
                        <ArrowUpLeft className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {styleMode !== 'table' && (
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 ${
            styleMode === 'podium' ? 'items-stretch' : ''
          }`}
        >
          {entries.map((entry, idx) => {
            const avatarSrc = normalizeImageUrl(entry.student_avatar_url || '');
            const hasAvatarSrc = Boolean(avatarSrc && isSafeUrl(avatarSrc));
            const thumb = normalizeImageUrl(entry.latest_thumbnail);
            const hasThumb = Boolean(thumb && isSafeUrl(thumb));
            const cardVisual = hasAvatarSrc ? avatarSrc : hasThumb ? thumb : '';
            const isTopThree = styleMode === 'podium' && idx < 3;
            const rankColors =
              idx === 0
                ? 'from-amber-400/20 via-amber-50 to-white border-amber-300'
                : idx === 1
                  ? 'from-slate-200/50 via-slate-50 to-white border-slate-300'
                  : idx === 2
                    ? 'from-orange-200/40 via-orange-50 to-white border-orange-200'
                    : 'from-white to-white border-slate-200';

            return (
              <button
                key={entry.student_name}
                type="button"
                onClick={() => openStudent(entry.student_name)}
                style={idx >= 3 ? cardBgStyle : undefined}
                className={`text-right ${radiusClass} border p-5 transition-all hover:-translate-y-1 hover:shadow-md bg-gradient-to-b ${rankColors} flex flex-col justify-between gap-4`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {cardVisual ? (
                      <img
                        src={cardVisual}
                        alt={entry.student_name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0 bg-white"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 text-[#1E40AF] flex items-center justify-center shrink-0">
                        <GraduationCap className="w-6 h-6" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                        {entry.student_name}
                      </h3>
                      {showGrade && (entry.grade_level || entry.class_section) && (
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {[entry.grade_level, entry.class_section].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-extrabold ${
                      isTopThree
                        ? idx === 0
                          ? 'bg-amber-400 text-amber-950'
                          : idx === 1
                            ? 'bg-slate-700 text-white'
                            : 'bg-orange-500 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {idx < 3 ? <Medal className="w-4 h-4" /> : idx + 1}
                  </span>
                </div>

                {entry.categories.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {entry.categories.slice(0, 3).map((cat) => (
                      <span
                        key={cat}
                        className="text-[11px] bg-slate-100/90 text-slate-700 px-2.5 py-0.5 rounded-full"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                )}

                {badgesEnabled && entry.badge_stats && (() => {
                  const earned = computeStudentBadges(badgeRules, entry.badge_stats).filter((b) => b.earned);
                  if (earned.length === 0) return null;
                  return (
                    <div className="flex flex-wrap gap-1.5">
                      {earned.slice(0, 4).map((badge) => (
                        <span
                          key={badge.id}
                          style={{ backgroundColor: badge.accent_color || '#1E40AF' }}
                          title={badge.description}
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-white px-2 py-0.5 rounded-full shadow-2xs"
                        >
                          {renderStudentBadgeIcon(badge.icon, 'w-2.5 h-2.5')}
                          <span>{badge.label}</span>
                        </span>
                      ))}
                      {earned.length > 4 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          +{earned.length - 4}
                        </span>
                      )}
                    </div>
                  );
                })()}

                <div className="pt-3 border-t border-slate-200/70 flex items-center justify-between text-xs text-slate-600 tabular-nums">
                  <span className="font-bold text-[#1E40AF] inline-flex items-center gap-1">
                    <FolderKanban className="w-3.5 h-3.5" />
                    {entry.works_count} إنتاج منشور
                  </span>
                  {showStats && (
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 text-rose-600 font-semibold">
                        <Heart className="w-3.5 h-3.5" />
                        {entry.total_likes}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" />
                        {entry.total_views}
                      </span>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function StudentProfilePage() {
  const { searchParams, navigate, settings } = useApp();
  const studentNameParam = (searchParams.get('name') || '').trim();
  const preferredWorkId = Number(searchParams.get('workId') || 0);

  const [data, setData] = useState<StudentPortfolioResponse & { allStudents?: HonorRollEntry[] }>({
    honorRoll: [],
    allStudents: [],
    student: null,
    works: [],
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [heroAvatarFailed, setHeroAvatarFailed] = useState(false);

  useEffect(() => {
    setHeroAvatarFailed(false);
    let active = true;
    setLoading(true);
    const url = studentNameParam
      ? `/api/public/students?name=${encodeURIComponent(studentNameParam)}`
      : '/api/public/students';
    fetch(url)
      .then((r) => r.json())
      .then((res: StudentPortfolioResponse & { allStudents?: HonorRollEntry[] }) => {
        if (active) setData(res);
      })
      .catch(() => {
        // ignore
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [studentNameParam, preferredWorkId]);

  const showStudentName = isSettingEnabled(settings.privacy_show_student_name);
  const showGrade = isSettingEnabled(settings.privacy_show_grade_section);

  const filteredStudents = useMemo(() => {
    const list = data.allStudents || data.honorRoll || [];
    const q = searchTerm.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (s) =>
        s.student_name.toLowerCase().includes(q) ||
        s.grade_level.toLowerCase().includes(q) ||
        s.categories.some((c) => c.toLowerCase().includes(q))
    );
  }, [data.allStudents, data.honorRoll, searchTerm]);

  if (!showStudentName || data.privacy_hidden) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 text-center">
        <div className="bg-white border border-slate-200 rounded-3xl p-8">
          <UserCheck className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h1 className="text-xl font-bold text-slate-900">عرض أسماء التلاميذ مخفي حسب إعدادات الخصوصية</h1>
          <p className="mt-2 text-sm text-slate-600">
            يمكن لإدارة المؤسسة إعادة تفعيل عرض أسماء التلاميذ من إعدادات الخصوصية في لوحة المشرف.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-5 px-5 py-2.5 rounded-xl bg-[#1E40AF] text-white text-sm font-semibold"
          >
            العودة إلى الرئيسية
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {studentNameParam ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate('/students')}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#1E40AF]"
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة إلى لوحة الشرف</span>
            </button>
          </div>

          {loading ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center text-sm text-slate-500">
              جاري تحميل ملف التلميذ المبدع...
            </div>
          ) : data.student ? (
            <>
              {(() => {
                const worksList = data.works || [];
                const preferredWork =
                  preferredWorkId > 0 ? worksList.find((w) => w.id === preferredWorkId) : undefined;
                const rawAvatar =
                  preferredWork?.student_avatar_url ||
                  data.student?.student_avatar_url ||
                  worksList.find((w) => w.student_avatar_url)?.student_avatar_url ||
                  '';
                const normalizedAvatar = rawAvatar ? normalizeImageUrl(rawAvatar) : '';
                const hasAvatar = Boolean(normalizedAvatar && isSafeUrl(normalizedAvatar)) && !heroAvatarFailed;
                const badgesEnabled = isSettingEnabled(settings.student_badges_enabled);
                const badgeRules = parseStudentBadgesJson(settings.student_badges_config_json);
                const badgeStats =
                  data.student?.badge_stats ||
                  computeStudentBadgeStats({
                    works: worksList,
                    clubs: parseClubsListJson(settings.clubs_list_json),
                    studentName: data.student?.student_name || '',
                  });
                const computedBadges = badgesEnabled ? computeStudentBadges(badgeRules, badgeStats) : [];
                const earnedBadges = computedBadges.filter((b) => b.earned);

                return (
                  <>
                    <div
                      data-preserve-color="true"
                      className="rounded-3xl bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#1D4ED8] text-white p-6 sm:p-8 shadow-lg"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="flex items-start gap-4 sm:gap-5">
                          <div
                            className={`w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden shrink-0 flex items-center justify-center border-2 shadow-md ${
                              hasAvatar
                                ? 'border-white/40 bg-white'
                                : 'border-white/30 bg-white/15 p-2 text-center backdrop-blur-xs'
                            }`}
                          >
                            {hasAvatar ? (
                              <img
                                key={normalizedAvatar}
                                src={normalizedAvatar}
                                alt={data.student.student_name}
                                referrerPolicy="no-referrer"
                                onError={() => setHeroAvatarFailed(true)}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-xs sm:text-sm font-bold leading-snug text-white line-clamp-3 break-words">
                                {data.student.student_name}
                              </span>
                            )}
                          </div>
                          <div>
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/30 mb-2">
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>ملف التلميذ المبدع — الموسم {settings.academic_year}</span>
                            </span>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                                {data.student.student_name}
                              </h1>
                              {badgesEnabled && earnedBadges.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {earnedBadges.map((badge) => (
                                    <span
                                      key={badge.id}
                                      style={{ backgroundColor: badge.accent_color || '#F59E0B' }}
                                      title={badge.description}
                                      className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white shadow-sm ring-1 ring-white/30"
                                    >
                                      {renderStudentBadgeIcon(badge.icon, 'w-3 h-3')}
                                      <span>{badge.label}</span>
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                            {showGrade && (data.student.grade_level || data.student.class_section) && (
                              <p className="mt-1.5 text-sm text-blue-100">
                                {[data.student.grade_level, data.student.class_section].filter(Boolean).join(' · ')}
                              </p>
                            )}
                            {data.student.categories.length > 0 && (
                              <div className="mt-3 flex flex-wrap gap-1.5">
                                {data.student.categories.map((cat) => (
                                  <span
                                    key={cat}
                                    className="text-xs px-2.5 py-0.5 rounded-full bg-white/15 text-blue-50 border border-white/15"
                                  >
                                    {cat}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-3 shrink-0">
                          <div className="rounded-2xl bg-white/15 border border-white/20 px-4 py-3 text-center">
                            <div className="text-xl sm:text-2xl font-extrabold tabular-nums">
                              {data.student.works_count}
                            </div>
                            <div className="text-xs text-blue-100 mt-0.5">إنتاج منشور</div>
                          </div>
                          <div className="rounded-2xl bg-white/15 border border-white/20 px-4 py-3 text-center">
                            <div className="text-xl sm:text-2xl font-extrabold tabular-nums">
                              {data.student.total_likes}
                            </div>
                            <div className="text-xs text-blue-100 mt-0.5">تشجيع</div>
                          </div>
                          <div className="rounded-2xl bg-white/15 border border-white/20 px-4 py-3 text-center">
                            <div className="text-xl sm:text-2xl font-extrabold tabular-nums">
                              {data.student.total_views}
                            </div>
                            <div className="text-xs text-blue-100 mt-0.5">مشاهدة</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {badgesEnabled && computedBadges.length > 0 && (
                      <section className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <span className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                              <Award className="w-4 h-4" />
                            </span>
                            <div>
                              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                                أوسمة وشارات الإنجاز ({earnedBadges.length} / {computedBadges.length})
                              </h2>
                              <p className="text-xs text-slate-500">
                                تُمنح الأوسمة تلقائياً بناءً على نشاط التلميذ في الإذاعة والأندية والمسابقات وإنتاجاته المنشورة
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          {computedBadges.map((badge) => (
                            <div
                              key={badge.id}
                              className={`rounded-2xl border p-3.5 flex items-start gap-3 transition-all ${
                                badge.earned
                                  ? 'bg-gradient-to-br from-white to-blue-50/40 border-slate-200 shadow-xs'
                                  : 'bg-slate-50/70 border-slate-200/70 opacity-65'
                              }`}
                            >
                              <div
                                style={badge.earned ? { backgroundColor: badge.accent_color } : undefined}
                                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                  badge.earned ? 'text-white shadow-xs' : 'bg-slate-200 text-slate-500'
                                }`}
                              >
                                {renderStudentBadgeIcon(badge.icon, 'w-5 h-5')}
                              </div>
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center justify-between gap-1">
                                  <h3 className="text-xs font-bold text-slate-900 truncate">{badge.label}</h3>
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                      badge.earned
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-slate-200 text-slate-600'
                                    }`}
                                  >
                                    {badge.earned ? 'مكتسب' : `${badge.current_value}/${badge.threshold}`}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">
                                  {badge.description}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}
                  </>
                );
              })()}

              <div>
                <h2 className="text-xl font-bold text-slate-900 mb-5">
                  جميع الإنتاجات المنشورة ({(data.works || []).length})
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {(data.works || []).map((work: WorkItem) => (
                    <WorkCard key={work.id} item={work} />
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center">
              <p className="text-base font-bold text-slate-900">لم يتم العثور على أعمال منشورة لهذا الاسم</p>
              <button
                type="button"
                onClick={() => navigate('/students')}
                className="mt-4 px-5 py-2.5 rounded-xl bg-[#1E40AF] text-white text-sm font-semibold"
              >
                استعراض لوحة الشرف
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full mb-2">
                <Trophy className="w-3.5 h-3.5" />
                <span>الموسم الدراسي {settings.academic_year}</span>
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {settings.honor_roll_title || 'لوحة الشرف — أنشط التلاميذ المبدعين'}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                انقر على اسم أي تلميذ أو فريق للاطلاع على ملفه الإبداعي الكامل وجميع أعماله المنشورة.
              </p>
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ابحث عن تلميذ أو قسم..."
                className="w-full pr-10 pl-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/25 focus:border-[#1E40AF]"
              />
            </div>
          </div>

          {loading ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
              جاري تحميل لوحة الشرف...
            </div>
          ) : (
            <HonorRollSection
              title="قائمة المبدعين في المنصة"
              entries={filteredStudents}
              styleMode={(settings.honor_roll_style as HonorRollStyle) || 'podium'}
              showStats={isSettingEnabled(settings.honor_roll_show_stats)}
              showAllLink={false}
            />
          )}
        </>
      )}
    </div>
  );
}
