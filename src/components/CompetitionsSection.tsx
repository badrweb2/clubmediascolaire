import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Crown,
  Eye,
  Heart,
  Medal,
  Trophy,
  Vote,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { isSafeUrl, normalizeImageUrl } from '../lib/mediaUtils.ts';
import { isSettingEnabled } from '../lib/settingsDefaults.ts';
import { resolveBackgroundStyle, resolveCardRadiusClass } from '../lib/themePresets.ts';
import type { CompetitionPublicView, CompetitionsStyle } from '../types.ts';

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

function formatCountdown(iso: string, nowMs: number): string {
  if (!iso) return '';
  const target = new Date(iso).getTime();
  if (!Number.isFinite(target)) return '';
  const diff = target - nowMs;
  if (diff <= 0) return 'انتهت فترة التصويت';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  return `متبقي: ${days} ي • ${hours} س • ${mins} د`;
}

interface CompetitionsSectionProps {
  title?: string;
  styleMode?: CompetitionsStyle;
  allowVoting?: boolean;
  showResults?: boolean;
  showCountdown?: boolean;
}

export function CompetitionsSection({
  title = 'المسابقات التفاعلية والتصويت الطلابي',
  styleMode = 'podium',
  allowVoting = true,
  showResults = true,
  showCountdown = true,
}: CompetitionsSectionProps) {
  const { navigate, settings } = useApp();
  const [competitions, setCompetitions] = useState<CompetitionPublicView[]>([]);
  const [loading, setLoading] = useState(true);
  const [localVotes, setLocalVotes] = useState<Record<string, number>>(() => getLocalVotedMap());
  const [votingKey, setVotingKey] = useState<string | null>(null);
  const [feedbackByComp, setFeedbackByComp] = useState<Record<string, string>>({});
  const [nowMs, setNowMs] = useState(() => Date.now());

  const cardBgStyle = resolveBackgroundStyle(settings.bg_cards, { isCard: true });
  const radiusClass = resolveCardRadiusClass(settings.card_radius);
  const showStudentName = isSettingEnabled(settings.privacy_show_student_name);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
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

  if (loading || competitions.length === 0) return null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-amber-700">تنافس إيجابي وتشجيع</div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">{title}</h2>
          </div>
        </div>
      </div>

      <div className="space-y-8">
        {competitions.map((comp) => {
          const userVotedWorkId = comp.user_voted_work_id ?? localVotes[comp.id] ?? null;
          const canVoteNow =
            allowVoting && comp.status === 'active' && userVotedWorkId === null;
          const countdownText = showCountdown ? formatCountdown(comp.end_date_iso, nowMs) : '';

          return (
            <div
              key={comp.id}
              style={cardBgStyle}
              className={`bg-white border border-slate-200 ${radiusClass} p-6 sm:p-8 space-y-6 shadow-xs`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full ${
                        comp.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : comp.status === 'upcoming'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {comp.badge_label ||
                        (comp.status === 'active'
                          ? 'تصويت مفتوح'
                          : comp.status === 'upcoming'
                            ? 'قريباً'
                            : 'مكتملة')}
                    </span>
                    {countdownText && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{countdownText}</span>
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                    {comp.title}
                  </h3>
                  {comp.description && (
                    <p className="text-sm text-slate-600 max-w-3xl">{comp.description}</p>
                  )}
                </div>

                {showResults && (
                  <div className="text-right md:text-left shrink-0 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5">
                    <div className="text-[11px] text-slate-500">مجموع الأصوات</div>
                    <div className="font-display text-xl font-extrabold text-[#1E40AF] tabular-nums">
                      {comp.total_votes}
                    </div>
                  </div>
                )}
              </div>

              {feedbackByComp[comp.id] && (
                <div className="flex items-center gap-2 rounded-xl bg-blue-50 border border-blue-200 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#1E40AF]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{feedbackByComp[comp.id]}</span>
                </div>
              )}

              {comp.nominees.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">
                  لم يتم ترشيح أعمال لهذه المسابقة بعد.
                </p>
              ) : (
                <div
                  className={
                    styleMode === 'compact'
                      ? 'space-y-3'
                      : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
                  }
                >
                  {comp.nominees.map((nom, idx) => {
                    const thumb = normalizeImageUrl(nom.work.thumbnail_url);
                    const hasThumb = Boolean(thumb && isSafeUrl(thumb));
                    const pct =
                      comp.total_votes > 0
                        ? Math.round((nom.votes / comp.total_votes) * 100)
                        : 0;
                    const isPicked = userVotedWorkId === nom.work.id;
                    const isTopRank = styleMode === 'podium' && idx === 0 && nom.votes > 0;

                    if (styleMode === 'compact') {
                      return (
                        <div
                          key={nom.work.id}
                          className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                            isPicked
                              ? 'border-blue-400 bg-blue-50/40'
                              : 'border-slate-200 bg-slate-50/50'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <span className="w-7 h-7 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <button
                                type="button"
                                onClick={() => navigate(`/work/${nom.work.id}`)}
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
                            {allowVoting && comp.status === 'active' && (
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
                            ? 'border-amber-300 bg-amber-50/30 shadow-sm'
                            : isPicked
                              ? 'border-blue-400 bg-blue-50/30'
                              : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div>
                          <div
                            onClick={() => navigate(`/work/${nom.work.id}`)}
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
                            {styleMode === 'podium' && (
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
                              onClick={() => navigate(`/work/${nom.work.id}`)}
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
                                      isTopRank ? 'bg-amber-500' : 'bg-[#1E40AF]'
                                    }`}
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="px-4 pb-4 pt-2 flex items-center gap-2">
                          {allowVoting && comp.status === 'active' && (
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
                            onClick={() => navigate(`/work/${nom.work.id}`)}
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
            </div>
          );
        })}
      </div>
    </div>
  );
}
