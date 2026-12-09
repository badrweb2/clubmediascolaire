import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Crown,
  ExternalLink,
  Eye,
  FileText,
  Heart,
  Medal,
  MessageSquare,
  Star,
  Trophy,
  Vote,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { getWorkDetailPath, isSafeUrl, normalizeImageUrl } from '../lib/mediaUtils.ts';
import { isSettingEnabled } from '../lib/settingsDefaults.ts';
import { resolveBackgroundStyle, resolveCardRadiusClass } from '../lib/themePresets.ts';
import { CertificatePrintModal, CompetitionMinutesModal } from './CompetitionPrintModals.tsx';
import type {
  CompetitionCardStyle,
  CompetitionPublicView,
  CompetitionsStyle,
} from '../types.ts';

function getCompetitionVoterId(): string {
  try {
    const existing = window.localStorage.getItem('alhassan_comp_voter_id');
    if (existing) return existing;
    const next =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `cv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem('alhassan_comp_voter_id', next);
    return next;
  } catch {
    return `cv-${Date.now()}`;
  }
}

function getLocalVotedMap(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem('alhassan_comp_votes_v1');
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function saveLocalVote(compId: string, workId: number) {
  try {
    const map = getLocalVotedMap();
    map[compId] = workId;
    window.localStorage.setItem('alhassan_comp_votes_v1', JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function formatArabicDateTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('ar-MA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}

interface CompetitionCountdownParts {
  label: string;
  expired: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getCompetitionCountdownParts(
  comp: CompetitionPublicView,
  effectiveStatus: 'upcoming' | 'active' | 'ended',
  nowMs: number
): CompetitionCountdownParts | null {
  if (effectiveStatus === 'ended') {
    return { label: 'انتهت فترة التصويت', expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const targetIso =
    effectiveStatus === 'upcoming' && comp.start_date_iso
      ? comp.start_date_iso
      : comp.end_date_iso;
  if (!targetIso) return null;
  const targetMs = new Date(targetIso).getTime();
  if (!Number.isFinite(targetMs)) return null;
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return {
      label: effectiveStatus === 'upcoming' ? 'انطلق التصويت الآن!' : 'انتهت فترة التصويت',
      expired: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return {
    label: effectiveStatus === 'upcoming' ? 'العد التنازلي لانطلاق التصويت' : 'العد التنازلي لانتهاء التصويت',
    expired: false,
    days,
    hours,
    minutes,
    seconds,
  };
}

interface CompetitionsSectionProps {
  title?: string;
  styleMode?: CompetitionsStyle | CompetitionCardStyle;
  allowVoting?: boolean;
  showResults?: boolean;
  showCountdown?: boolean;
  selectedCompetitionId?: string;
  standaloneMode?: boolean;
}

export function CompetitionsSection({
  title = 'المسابقات التفاعلية والتصويت الطلابي',
  styleMode = 'podium',
  allowVoting = true,
  showResults = true,
  showCountdown = true,
  selectedCompetitionId,
  standaloneMode = false,
}: CompetitionsSectionProps) {
  const { navigate, settings } = useApp();
  const [competitions, setCompetitions] = useState<CompetitionPublicView[]>([]);
  const [loading, setLoading] = useState(true);
  const [localVotes, setLocalVotes] = useState<Record<string, number>>(() => getLocalVotedMap());
  const [votingKey, setVotingKey] = useState<string | null>(null);
  const [feedbackByComp, setFeedbackByComp] = useState<Record<string, string>>({});
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [minutesComp, setMinutesComp] = useState<CompetitionPublicView | null>(null);
  const [certModal, setCertModal] = useState<{
    comp: CompetitionPublicView;
    workId?: number | null;
  } | null>(null);

  const cardBgStyle = resolveBackgroundStyle(settings.bg_cards, { isCard: true });
  const radiusClass = resolveCardRadiusClass(settings.card_radius);
  const showStudentName = isSettingEnabled(settings.privacy_show_student_name);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    const voterId = getCompetitionVoterId();
    setLoading(true);
    fetch(`/api/public/competitions?voterId=${encodeURIComponent(voterId)}`)
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: CompetitionPublicView[] }) => {
        if (active) setCompetitions(data.items || []);
      })
      .catch(() => {
        if (active) setCompetitions([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [settings.competitions_json, settings.competitions_enabled]);

  const handleVote = async (compId: string, workId: number) => {
    const key = `${compId}:${workId}`;
    if (votingKey) return;
    setVotingKey(key);
    setFeedbackByComp((prev) => ({ ...prev, [compId]: '' }));

    try {
      const voterId = getCompetitionVoterId();
      const res = await fetch(`/api/public/competitions/${encodeURIComponent(compId)}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ work_id: workId, voter_id: voterId }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        if (res.status === 409) {
          saveLocalVote(compId, workId);
          setLocalVotes((prev) => ({ ...prev, [compId]: prev[compId] || workId }));
        }
        setFeedbackByComp((prev) => ({
          ...prev,
          [compId]: data.error || 'تم تسجيل تصويت مسبق في هذه المسابقة.',
        }));
        return;
      }

      saveLocalVote(compId, workId);
      setLocalVotes((prev) => ({ ...prev, [compId]: workId }));
      setCompetitions((prev) =>
        prev.map((comp) => {
          if (comp.id !== compId) return comp;
          const updatedNominees = comp.nominees
            .map((n) => (n.work.id === workId ? { ...n, votes: n.votes + 1 } : n))
            .sort((a, b) => b.votes - a.votes || a.work.id - b.work.id);
          return {
            ...comp,
            total_votes: comp.total_votes + 1,
            user_voted_work_id: workId,
            nominees: updatedNominees,
          };
        })
      );
      setFeedbackByComp((prev) => ({
        ...prev,
        [compId]: 'تم احتساب صوتك التشجيعي بنجاح! شكراً لمشاركتك.',
      }));
    } catch {
      setFeedbackByComp((prev) => ({
        ...prev,
        [compId]: 'تعذر تسجيل الصوت حالياً، يرجى المحاولة بعد قليل.',
      }));
    } finally {
      setVotingKey(null);
    }
  };

  if (loading) {
    if (!standaloneMode) return null;
    return (
      <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    );
  }

  if (competitions.length === 0) {
    if (!standaloneMode) return null;
    return (
      <div className="max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4">
        <Trophy className="w-12 h-12 mx-auto text-amber-500" />
        <h1 className="font-display text-2xl font-bold text-slate-900">
          لا توجد مسابقات مفعّلة حالياً
        </h1>
        <p className="text-sm text-slate-600">
          يمكنك العودة إلى الصفحة الرئيسية وتصفح إبداعات التلاميذ المنشورة.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E40AF] text-white text-sm font-semibold hover:bg-[#1E3A8A] cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة إلى الرئيسية</span>
        </button>
      </div>
    );
  }

  const matchedCompetitions = selectedCompetitionId
    ? competitions.filter((c) => c.id === selectedCompetitionId)
    : competitions;
  const visibleCompetitions = matchedCompetitions.length > 0 ? matchedCompetitions : competitions;

  return (
    <div
      className={
        standaloneMode
          ? 'max-w-[1560px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8'
          : 'space-y-8'
      }
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-amber-700">تنافس إيجابي وتشجيع</div>
            {standaloneMode ? (
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">{title}</h1>
            ) : (
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">{title}</h2>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {standaloneMode && selectedCompetitionId && competitions.length > 1 && (
            <button
              type="button"
              onClick={() => navigate('/competition')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <span>عرض جميع المسابقات ({competitions.length})</span>
            </button>
          )}
          {standaloneMode ? (
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة إلى الرئيسية</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/competition')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50/70 text-xs sm:text-sm font-semibold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>فتح في صفحة مستقلة</span>
            </button>
          )}
        </div>
      </div>

      <div className="space-y-8">
        {visibleCompetitions.map((comp) => {
          const effectiveStatus = comp.effective_status || comp.status;
          const resolvedStyle =
            !comp.card_style || comp.card_style === 'inherit' ? styleMode : comp.card_style;
          const hasCustomBg = Boolean(comp.card_bg && comp.card_bg.trim());
          const compCardStyle = hasCustomBg
            ? resolveBackgroundStyle(comp.card_bg, { isCard: true })
            : cardBgStyle;
          const userVotedWorkId = comp.user_voted_work_id ?? localVotes[comp.id] ?? null;
          const canVoteNow =
            allowVoting && effectiveStatus === 'active' && userVotedWorkId === null;
          const shouldShowCountdown = showCountdown && comp.show_countdown !== false;
          const countdownParts = shouldShowCountdown
            ? getCompetitionCountdownParts(comp, effectiveStatus, nowMs)
            : null;

          const wrapperClass =
            resolvedStyle === 'royal-gold' && !hasCustomBg
              ? `bg-gradient-to-br from-amber-50/90 via-white to-amber-50/60 border-2 border-amber-300 ${radiusClass} p-6 sm:p-8 space-y-6 shadow-md`
              : resolvedStyle === 'glass-modern' && !hasCustomBg
                ? `bg-white/85 backdrop-blur-md border border-blue-200/80 ${radiusClass} p-6 sm:p-8 space-y-6 shadow-lg`
                : `bg-white border border-slate-200 ${radiusClass} p-6 sm:p-8 space-y-6 shadow-xs`;

          return (
            <div key={comp.id} style={compCardStyle} className={wrapperClass}>
              <div
                className={`flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-slate-200/70 pb-4 ${
                  hasCustomBg ? 'bg-white/85 backdrop-blur-xs rounded-2xl p-4 sm:p-5 border border-white/60' : ''
                }`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full ${
                        effectiveStatus === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : effectiveStatus === 'upcoming'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {comp.badge_label ||
                        (effectiveStatus === 'active'
                          ? 'تصويت مفتوح'
                          : effectiveStatus === 'upcoming'
                            ? 'قريباً'
                            : 'مكتملة')}
                    </span>
                    {!standaloneMode && (
                      <button
                        type="button"
                        onClick={() => navigate(`/competition?id=${encodeURIComponent(comp.id)}`)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E40AF] bg-blue-50/80 border border-blue-200 px-2.5 py-1 rounded-full hover:bg-blue-100 cursor-pointer"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>صفحة المسابقة</span>
                      </button>
                    )}
                  </div>
                  <h3 className="font-display text-lg sm:text-2xl font-bold text-slate-900">
                    {comp.title}
                  </h3>
                  {comp.description && (
                    <p className="text-sm text-slate-600 max-w-3xl">{comp.description}</p>
                  )}
                  {(comp.start_date_iso || comp.end_date_iso) && (
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-500">
                      {comp.start_date_iso && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>البدء: {formatArabicDateTime(comp.start_date_iso)}</span>
                        </span>
                      )}
                      {comp.end_date_iso && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>الإغلاق: {formatArabicDateTime(comp.end_date_iso)}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  {countdownParts && (
                    <div className="space-y-1.5">
                      {countdownParts.expired ? (
                        <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{countdownParts.label}</span>
                        </div>
                      ) : (
                        <>
                          <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-amber-600" />
                            <span>{countdownParts.label}</span>
                          </div>
                          <div className="grid grid-cols-4 gap-1.5 sm:gap-2" dir="ltr">
                            {[
                              { value: countdownParts.days, label: 'يوم' },
                              { value: countdownParts.hours, label: 'ساعة' },
                              { value: countdownParts.minutes, label: 'دقيقة' },
                              { value: countdownParts.seconds, label: 'ثانية' },
                            ].map((u) => (
                              <div
                                key={u.label}
                                data-preserve-color="true"
                                className={`rounded-xl px-2.5 py-2 sm:px-3 sm:py-2 text-center border min-w-[54px] sm:min-w-[62px] ${
                                  resolvedStyle === 'royal-gold'
                                    ? 'bg-amber-900 text-white border-amber-700'
                                    : 'bg-slate-900 text-white border-slate-700'
                                }`}
                              >
                                <div className="text-base sm:text-xl font-extrabold tabular-nums leading-none">
                                  {String(u.value).padStart(2, '0')}
                                </div>
                                <div className="mt-1 text-[10px] sm:text-[11px] font-medium text-amber-200">
                                  {u.label}
                                </div>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {showResults && (
                  <div className="text-right md:text-left shrink-0 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5">
                    <div className="text-[11px] text-slate-500">مجموع الأصوات</div>
                    <div className="font-display text-xl font-extrabold text-[#1E40AF] tabular-nums">
                      {comp.total_votes}
                    </div>
                  </div>
                )}

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMinutesComp(comp)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 text-xs font-bold text-[#1E40AF] hover:bg-blue-100 transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>محضر النتائج</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCertModal({ comp, workId: comp.nominees[0]?.work.id ?? null })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 text-xs font-bold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5 text-amber-700" />
                      <span>طباعة شهادة التفوق</span>
                    </button>
                  </div>
                </div>
              </div>

              {feedbackByComp[comp.id] && (
                <div className="flex items-center gap-2 rounded-xl bg-blue-50 border border-blue-200 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#1E40AF]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{feedbackByComp[comp.id]}</span>
                </div>
              )}

              {comp.nominees.length === 0 ? (
                <p className="text-sm text-slate-600 bg-white/80 rounded-xl text-center py-6">
                  لم يتم ترشيح أعمال لهذه المسابقة بعد.
                </p>
              ) : (
                <div
                  className={
                    resolvedStyle === 'compact'
                      ? 'space-y-3'
                      : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5'
                  }
                >
                  {comp.nominees.map((nom, idx) => {
                    const thumb = normalizeImageUrl(nom.work.thumbnail_url);
                    const hasThumb = Boolean(thumb && isSafeUrl(thumb));
                    const workDetailPath = getWorkDetailPath(nom.work);
                    const pct =
                      comp.total_votes > 0
                        ? Math.round((nom.votes / comp.total_votes) * 100)
                        : 0;
                    const isPicked = userVotedWorkId === nom.work.id;
                    const showPodiumBadge =
                      resolvedStyle === 'podium' || resolvedStyle === 'royal-gold';
                    const isTopRank = showPodiumBadge && idx === 0 && nom.votes > 0;

                    if (resolvedStyle === 'compact') {
                      return (
                        <div
                          key={nom.work.id}
                          className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                            isPicked
                              ? 'border-blue-400 bg-blue-50/90'
                              : 'border-slate-200 bg-white/95'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <span className="w-7 h-7 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <button
                                type="button"
                                onClick={() => navigate(workDetailPath)}
                                className="font-bold text-sm text-slate-900 hover:text-[#1E40AF] hover:underline truncate block text-right cursor-pointer"
                              >
                                {nom.work.title}
                              </button>
                              {showStudentName && nom.work.student_name && (
                                <span className="text-xs text-slate-500">{nom.work.student_name}</span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            {showResults && (
                              <span className="text-xs font-mono font-bold text-slate-700 tabular-nums">
                                {nom.votes} صوت ({pct}%)
                              </span>
                            )}
                            {allowVoting && effectiveStatus === 'active' && (
                              <button
                                type="button"
                                disabled={!canVoteNow || votingKey === `${comp.id}:${nom.work.id}`}
                                onClick={() => handleVote(comp.id, nom.work.id)}
                                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                                  isPicked
                                    ? 'bg-emerald-600 text-white'
                                    : canVoteNow
                                      ? 'bg-[#1E40AF] text-white hover:bg-[#1E3A8A] cursor-pointer'
                                      : 'bg-slate-200 text-slate-500 cursor-default'
                                }`}
                              >
                                <Vote className="w-3.5 h-3.5" />
                                <span>{isPicked ? 'تم تصويتك' : canVoteNow ? 'صوّت' : 'مقفل'}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={nom.work.id}
                        className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition-all ${
                          isTopRank
                            ? 'border-amber-300 bg-amber-50/95 shadow-sm'
                            : isPicked
                              ? 'border-blue-400 bg-blue-50/95'
                              : resolvedStyle === 'glass-modern'
                                ? 'border-slate-200/80 bg-white/90 backdrop-blur-xs shadow-xs'
                                : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div>
                          <div
                            onClick={() => navigate(workDetailPath)}
                            className="relative aspect-[16/10] bg-slate-100 overflow-hidden cursor-pointer"
                          >
                            {hasThumb ? (
                              <img
                                src={thumb}
                                alt={nom.work.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-400">
                                <Medal className="w-10 h-10" />
                              </div>
                            )}
                            {showPodiumBadge && (
                              <span
                                className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-xs ${
                                  idx === 0
                                    ? 'bg-amber-400 text-slate-950'
                                    : idx === 1
                                      ? 'bg-slate-200 text-slate-900'
                                      : idx === 2
                                        ? 'bg-orange-200 text-orange-950'
                                        : 'bg-slate-900/75 text-white'
                                }`}
                              >
                                {idx === 0 && <Crown className="w-3 h-3" />}
                                <span>المركز #{idx + 1}</span>
                              </span>
                            )}
                          </div>

                          <div className="p-4 space-y-2">
                            <button
                              type="button"
                              onClick={() => navigate(workDetailPath)}
                              className="font-bold text-sm sm:text-base text-slate-900 hover:text-[#1E40AF] hover:underline text-right line-clamp-2 cursor-pointer"
                            >
                              {nom.work.title}
                            </button>
                            {showStudentName && nom.work.student_name && (
                              <p className="text-xs text-slate-500">{nom.work.student_name}</p>
                            )}

                            <div className="flex items-center gap-3 text-[11px] text-slate-500 tabular-nums">
                              <span className="inline-flex items-center gap-1">
                                <Eye className="w-3.5 h-3.5" />
                                {nom.work.views_count}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Heart className="w-3.5 h-3.5 text-rose-500" />
                                {nom.work.likes_count}
                              </span>
                            </div>

                            {showResults && (
                              <div className="pt-1 space-y-1">
                                <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                                  <span className="text-slate-700">{nom.votes} صوت</span>
                                  <span className="text-[#1E40AF]">{pct}%</span>
                                </div>
                                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                                  <div
                                    style={{ width: `${pct}%` }}
                                    className={`h-full rounded-full transition-all duration-500 ${
                                      isTopRank || resolvedStyle === 'royal-gold'
                                        ? 'bg-amber-500'
                                        : 'bg-[#1E40AF]'
                                    }`}
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="px-4 pb-4 pt-2 flex items-center gap-2">
                          {allowVoting && effectiveStatus === 'active' && (
                            <button
                              type="button"
                              disabled={!canVoteNow || votingKey === `${comp.id}:${nom.work.id}`}
                              onClick={() => handleVote(comp.id, nom.work.id)}
                              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                                isPicked
                                  ? 'bg-emerald-600 text-white'
                                  : canVoteNow
                                    ? 'bg-[#1E40AF] text-white hover:bg-[#1E3A8A] cursor-pointer'
                                    : 'bg-slate-100 text-slate-500 cursor-default'
                              }`}
                            >
                              <Vote className="w-4 h-4" />
                              <span>
                                {votingKey === `${comp.id}:${nom.work.id}`
                                  ? 'جاري التسجيل...'
                                  : isPicked
                                    ? 'صوتك مسجل هنا'
                                    : canVoteNow
                                      ? 'تصويت لهذا العمل'
                                      : 'تم التصويت مسبقاً'}
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => navigate(workDetailPath)}
                            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            مشاهدة
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {comp.nominees.length > 0 && (
                <div className="pt-4 border-t border-slate-200/80 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Crown className="w-4 h-4 text-amber-600" />
                      <h4 className="font-display text-sm sm:text-base font-bold text-slate-900">
                        الثلاثة الأوائل — لوحة التميز والتفوق
                      </h4>
                    </div>
                    <span className="text-[11px] text-slate-500">
                      تصنيف تلقائي حسب الأصوات والتفاعل
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {comp.nominees.slice(0, 3).map((topNom, rIdx) => {
                      const rankMeta =
                        rIdx === 0
                          ? {
                              label: 'المركز الأول',
                              cardClass: 'border-amber-300 bg-gradient-to-br from-amber-50 to-white',
                              badgeClass: 'bg-amber-400 text-slate-950',
                            }
                          : rIdx === 1
                            ? {
                                label: 'المركز الثاني',
                                cardClass: 'border-slate-300 bg-gradient-to-br from-slate-50 to-white',
                                badgeClass: 'bg-slate-200 text-slate-900',
                              }
                            : {
                                label: 'المركز الثالث',
                                cardClass: 'border-orange-200 bg-gradient-to-br from-orange-50/70 to-white',
                                badgeClass: 'bg-orange-200 text-orange-950',
                              };
                      const topPath = getWorkDetailPath(topNom.work);
                      return (
                        <div
                          key={`top3-${comp.id}-${topNom.work.id}`}
                          className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 shadow-2xs ${rankMeta.cardClass}`}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${rankMeta.badgeClass}`}
                              >
                                <Medal className="w-3 h-3" />
                                <span>{rankMeta.label}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setCertModal({ comp, workId: topNom.work.id })}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 hover:text-amber-950 hover:underline cursor-pointer"
                              >
                                <Award className="w-3.5 h-3.5" />
                                <span>شهادة التفوق</span>
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => navigate(topPath)}
                              className="font-bold text-xs sm:text-sm text-slate-900 hover:text-[#1E40AF] hover:underline text-right line-clamp-1 block cursor-pointer"
                            >
                              {topNom.work.title}
                            </button>
                            {showStudentName && topNom.work.student_name && (
                              <p className="text-[11px] text-slate-600 truncate">
                                {topNom.work.student_name}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 text-[11px] font-semibold tabular-nums">
                            <span className="inline-flex items-center gap-1 text-amber-700">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                              <span>{topNom.votes} نجمة / صوت</span>
                            </span>
                            <span className="inline-flex items-center gap-1 text-slate-600">
                              <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                              <span>{topNom.work.comments_count ?? 0} تعليق</span>
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <CompetitionMinutesModal
        open={Boolean(minutesComp)}
        competition={minutesComp}
        settings={settings}
        onClose={() => setMinutesComp(null)}
      />
      <CertificatePrintModal
        open={Boolean(certModal)}
        competition={certModal?.comp ?? null}
        initialWorkId={certModal?.workId ?? null}
        settings={settings}
        onClose={() => setCertModal(null)}
      />
    </div>
  );
}
